import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { criarPatchEdicaoContrato, criarPatchPdfOriginal } from './shared/contratoPendente.ts';
import { listarTodos, texto } from './shared/textoData.ts';

const LIMITE_PDF_BYTES = 10 * 1024 * 1024;

async function verificarPdfPrivado(base44: any, fileUri: string, hashInformado: string): Promise<string | null> {
  try {
    if (!fileUri || fileUri.length > 2048 || !/^[a-f0-9]{64}$/i.test(hashInformado)) {
      return 'Referência do arquivo ou hash SHA-256 inválido.';
    }
    const { signed_url } = await base44.asServiceRole.integrations.Core.CreateFileSignedUrl({
      file_uri: fileUri,
      expires_in: 300,
    });
    if (typeof signed_url !== 'string' || !signed_url) return 'Não foi possível validar o arquivo privado.';
    const resposta = await fetch(signed_url);
    if (!resposta.ok) return 'O PDF enviado não pôde ser recuperado do armazenamento privado.';
    const tamanhoDeclarado = Number(resposta.headers.get('content-length'));
    if (Number.isFinite(tamanhoDeclarado) && tamanhoDeclarado > 10 * 1024 * 1024) return 'O PDF deve ter até 10 MB.';
    const leitor = resposta.body?.getReader();
    if (!leitor) return 'Não foi possível ler o conteúdo do PDF privado.';
    const partes: Uint8Array[] = [];
    let tamanhoTotal = 0;
    while (true) {
      const { done, value } = await leitor.read();
      if (done) break;
      tamanhoTotal += value.byteLength;
      if (tamanhoTotal > 10 * 1024 * 1024) {
        await leitor.cancel();
        return 'O PDF deve ter até 10 MB.';
      }
      partes.push(value);
    }
    if (tamanhoTotal === 0) return 'O PDF deve ter até 10 MB.';
    const bytes = new Uint8Array(tamanhoTotal);
    let deslocamento = 0;
    for (const parte of partes) {
      bytes.set(parte, deslocamento);
      deslocamento += parte.byteLength;
    }
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== '%PDF-') return 'O arquivo não possui cabeçalho PDF válido.';
    const finalPdf = new TextDecoder().decode(bytes.slice(Math.max(0, bytes.byteLength - 2048)));
    if (!/%%EOF[\x00\x09\x0a\x0c\x0d ]*$/.test(finalPdf)) return 'O arquivo PDF parece incompleto ou corrompido: marcador final %%EOF não encontrado.';
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hashReal = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    if (hashReal !== hashInformado.toLowerCase()) return 'O hash SHA-256 não corresponde ao arquivo armazenado.';
    return null;
  } catch {
    return 'Falha ao verificar o PDF no armazenamento privado.';
  }
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Apenas administradores podem editar contratos pendentes.' }, { status: 403 });

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ error: 'Corpo JSON inválido.' }, { status: 400 });
    }
    const contratoId = texto(body.contratoId);
    const acao = texto(body.acao);
    if (!contratoId || !acao) return Response.json({ error: 'contratoId e acao são obrigatórios.' }, { status: 400 });

    const service = base44.asServiceRole;
    const contrato = await service.entities.ContratoAluno.get(contratoId).catch((e: any) =>
      e?.status === 404 ? null : Promise.reject(e));
    if (!contrato) return Response.json({ error: 'Contrato não encontrado.' }, { status: 404 });

    const ator = texto(user.full_name) || texto(user.email) || 'Administrador';
    const dados = body.dados || {};
    let patch: Record<string, any>;
    try {
      if (acao === 'editar_complementos') {
        patch = criarPatchEdicaoContrato(contrato, dados, ator);
      } else if (acao === 'anexar_pdf_original') {
        if (typeof dados.file_uri !== 'string' || typeof dados.hash !== 'string') {
          return Response.json({ error: 'Arquivo e hash do PDF original são obrigatórios.' }, { status: 400 });
        }
        const erroArquivo = await verificarPdfPrivado(base44, dados.file_uri, dados.hash);
        if (erroArquivo) return Response.json({ error: erroArquivo }, { status: 400 });
        // Releitura imediatamente antes da gravação reduz a janela de concorrência.
        const atual = await service.entities.ContratoAluno.get(contratoId);
        // Impede reutilizar a mesma URI em outro contrato, inclusive quando
        // ela já foi registrada como PDF assinado. A consulta é paginada e
        // falha de forma fechada; sem CAS, duas requisições simultâneas ainda
        // podem ultrapassar esta verificação.
        const [originais, assinados] = await Promise.all([
          listarTodos((opcoes) => service.entities.ContratoAluno.filter(
            { pdf_url: dados.file_uri }, opcoes,
          )),
          listarTodos((opcoes) => service.entities.ContratoAluno.filter(
            { pdf_assinado_url: dados.file_uri }, opcoes,
          )),
        ]);
        const uriEmOutroContrato = [...originais, ...assinados].some(
          (registro: any) => registro.id !== contratoId,
        );
        if (uriEmOutroContrato) {
          return Response.json({ error: 'Este arquivo já está associado a outro contrato e não pode ser reutilizado.' }, { status: 409 });
        }
        patch = criarPatchPdfOriginal(atual, dados.file_uri, dados.hash, ator);
      } else {
        return Response.json({ error: 'Ação desconhecida.' }, { status: 400 });
      }
    } catch (e: any) {
      return Response.json({ error: e?.message || 'Operação não permitida.' }, { status: 409 });
    }

    const atualizado = await service.entities.ContratoAluno.update(contratoId, patch);
    return Response.json({ ok: true, contrato: atualizado || { ...contrato, ...patch } });
  } catch {
    return Response.json({ error: 'Erro interno ao atualizar o contrato pendente.' }, { status: 500 });
  }
}
