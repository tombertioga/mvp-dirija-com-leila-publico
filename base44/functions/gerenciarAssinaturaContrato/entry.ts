import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { transicaoAssinatura } from './shared/assinaturaContrato.ts';
import { listarTodos, texto } from './shared/textoData.ts';

/**
 * Único ponto de gravação das transições de assinatura.
 * A releitura reduz inconsistências, mas não substitui CAS/transação atômica,
 * indisponíveis nesta camada do Base44.
 */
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
    if (user.role !== 'admin') return Response.json({ error: 'Apenas administradores podem gerenciar assinaturas.' }, { status: 403 });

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
    // Revalida os bytes no momento da aprovação, não apenas no recebimento.
    // Isso impede aceitar um objeto ausente, alterado ou incompatível com o hash registrado.
    if (acao === 'validar') {
      const uriAssinada = texto(contrato.pdf_assinado_url);
      const hashAssinado = texto(contrato.hash_pdf_assinado);
      if (!uriAssinada || !hashAssinado) {
        return Response.json({ error: 'Não é possível validar: PDF assinado ou hash registrado ausente.' }, { status: 409 });
      }
      const erroArquivoAssinado = await verificarPdfPrivado(base44, uriAssinada, hashAssinado);
      if (erroArquivoAssinado) {
        return Response.json({ error: 'Não é possível validar a assinatura porque a integridade do PDF não foi confirmada: ' + erroArquivoAssinado }, { status: 409 });
      }
    }
    if (['anexar_pdf', 'aceite_eletronico'].includes(acao)) {
      const dados = body.dados || {};
      if (typeof dados.file_uri !== 'string' || typeof dados.hash !== 'string') {
        return Response.json({ error: 'Arquivo e hash do PDF são obrigatórios.' }, { status: 400 });
      }
      const fileUri = dados.file_uri.trim();
      const erroArquivo = await verificarPdfPrivado(base44, fileUri, dados.hash);
      if (erroArquivo) return Response.json({ error: erroArquivo }, { status: 400 });
      if (fileUri === texto(contrato.pdf_url)) {
        return Response.json({ error: 'O PDF assinado deve ser um arquivo distinto do PDF original.' }, { status: 409 });
      }
      // Examina todos os contratos, inclusive URIs preservadas apenas no
      // histórico após substituições sucessivas. A leitura é paginada e
      // fail-closed; não elimina corrida entre requisições simultâneas.
      const contratos = await listarTodos((opcoes) => service.entities.ContratoAluno.filter({}, opcoes));
      const uriJaRegistrada = contratos.some((registro: any) => {
        const uriAtual = [registro.pdf_url, registro.pdf_assinado_url]
          .some((uri) => texto(uri) === fileUri);
        const eventos = Array.isArray(registro.historico_assinatura) ? registro.historico_assinatura : [];
        const uriHistorica = eventos.some((evento: any) => {
          const detalhe = typeof evento?.detalhe === 'string' ? evento.detalhe : '';
          const correspondencias = detalhe.matchAll(/URI: ([^;]+?)(?=; SHA-256:|$)/g);
          for (const correspondencia of correspondencias) {
            if (correspondencia[1].trim() === fileUri) return true;
          }
          return false;
        });
        return uriAtual || uriHistorica;
      });
      if (uriJaRegistrada) {
        return Response.json({ error: 'Este arquivo já está associado ou registrado no histórico de um contrato e não pode ser reutilizado.' }, { status: 409 });
      }
    }
    let transicao;
    try {
      transicao = transicaoAssinatura(contrato, acao, body.dados || {}, ator);
    } catch (e: any) {
      return Response.json({ error: e?.message || 'Transição não permitida.' }, { status: 409 });
    }
    if (transicao.idempotente) return Response.json({ ok: true, contrato, idempotente: true });

    // A atualização usa somente o patch construído no servidor. Nenhum status,
    // usuário ou histórico enviado pelo navegador é aceito.
    const atualizado = await service.entities.ContratoAluno.update(contratoId, transicao.patch);
    return Response.json({ ok: true, contrato: atualizado || { ...contrato, ...transicao.patch } });
  } catch {
    return Response.json({ error: 'Erro interno ao atualizar a assinatura.' }, { status: 500 });
  }
}
