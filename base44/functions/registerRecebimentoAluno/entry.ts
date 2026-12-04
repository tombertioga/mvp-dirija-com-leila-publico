import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import {
  FORMAS_PAGAMENTO,
  STATUS_RECEBIMENTO,
  MENSAGEM_DUPLICATA,
  encontrarDuplicata,
  mesmoRecebimento,
  vencedorDeterministico,
} from './shared/recebimentoDuplicidade.ts';
import { listarTodos } from './shared/textoData.ts';

/**
 * REGISTRO DE RECEBIMENTO DE ALUNO (entidade RecebimentoAluno)
 *
 * Caminho oficial de gravação: o formulário do Atlas chama esta função em vez
 * de criar/editar a entidade diretamente. Assim a validação de duplicidade
 * vale também para chamadas diretas à função, com payload montado à mão.
 *
 * Modos:
 * - Criação: sem `id`.
 * - Edição: com `id` (a validação ignora o próprio registro).
 *
 * Duplicidade = mesmo aluno + data + valor + formaPagamento + veiculoId +
 * status, e mesmo vínculo de aula (aulaId) ou, sem aula, a mesma referência.
 * Pagamentos legítimos distintos (valor, forma, veículo, aula ou referência
 * diferentes) seguem permitidos.
 *
 * MITIGAÇÃO DE CONCORRÊNCIA (NÃO ATÔMICA):
 * O Base44 não oferece transações ACID nem restrições de unicidade. A estratégia
 * é pré-checagem + reconferência pós-criação, com ordenação determinística
 * (created_date, id) para que todas as requisições concordem sobre o vencedor.
 *
 * GARANTIAS:
 * - Nenhuma entidade é criada quando já existe duplicata (409 antes do create).
 * - Nenhum registro PRÉ-EXISTENTE é apagado: a única exclusão possível é do
 *   registro que esta própria chamada acabou de criar, quando ele perde a
 *   corrida para um registro já gravado. Registros concorrentes de terceiros
 *   permanecem intactos (cada requisição reconcilia a si mesma).
 * - Uma chamada nunca responde 200 para um registro que ela mesma removeu.
 * - Duplicatas residuais (somente falha de infraestrutura entre create e
 *   reconferência) não são somadas duas vezes no dashboard financeiro.
 */
export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);

    // --- Autenticação ---
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem registrar recebimentos' }, { status: 403 });
    }

    let body;
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'O corpo da requisição deve conter JSON válido' }, { status: 400 });
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ error: 'O corpo da requisição deve ser um objeto JSON' }, { status: 400 });
    }

    const { id, alunoId, data, valor, formaPagamento, veiculoId, status, aulaId, matriculaId, referencia, observacoes, alunoNome } = body;

    // --- Validação dos campos ---
    const editando = typeof id === 'string' && id.trim().length > 0;
    if (id !== undefined && id !== null && !editando) {
      return Response.json({ error: 'id deve ser um texto válido quando informado' }, { status: 400 });
    }

    if (typeof alunoId !== 'string' || alunoId.trim().length === 0) {
      return Response.json({ error: 'alunoId é obrigatório' }, { status: 400 });
    }
    if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      return Response.json({ error: 'data deve estar no formato YYYY-MM-DD e ser uma data válida' }, { status: 400 });
    }
    const dataConvertida = new Date(`${data}T00:00:00.000Z`);
    if (Number.isNaN(dataConvertida.getTime()) || dataConvertida.toISOString().slice(0, 10) !== data) {
      return Response.json({ error: 'data deve estar no formato YYYY-MM-DD e ser uma data válida' }, { status: 400 });
    }
    if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) {
      return Response.json({ error: 'valor deve ser um número positivo' }, { status: 400 });
    }
    if (formaPagamento !== undefined && formaPagamento !== null && !FORMAS_PAGAMENTO.includes(formaPagamento)) {
      return Response.json({ error: `formaPagamento deve ser um de: ${FORMAS_PAGAMENTO.join(', ')}` }, { status: 400 });
    }
    if (status !== undefined && status !== null && !STATUS_RECEBIMENTO.includes(status)) {
      return Response.json({ error: `status deve ser um de: ${STATUS_RECEBIMENTO.join(', ')}` }, { status: 400 });
    }
    for (const [campo, texto] of [['veiculoId', veiculoId], ['aulaId', aulaId], ['matriculaId', matriculaId], ['alunoNome', alunoNome]]) {
      if (texto !== undefined && texto !== null && typeof texto !== 'string') {
        return Response.json({ error: `${campo} deve ser um texto` }, { status: 400 });
      }
    }
    if (typeof referencia === 'string' && referencia.length > 200) {
      return Response.json({ error: 'referencia deve ter no máximo 200 caracteres' }, { status: 400 });
    }
    if (referencia !== undefined && referencia !== null && typeof referencia !== 'string') {
      return Response.json({ error: 'referencia deve ser um texto' }, { status: 400 });
    }
    if (observacoes !== undefined && observacoes !== null && typeof observacoes !== 'string') {
      return Response.json({ error: 'observacoes deve ser um texto' }, { status: 400 });
    }
    if (typeof observacoes === 'string' && observacoes.length > 1000) {
      return Response.json({ error: 'observacoes deve ter no máximo 1000 caracteres' }, { status: 400 });
    }

    // A matrícula, quando informada, precisa existir e pertencer ao aluno.
    if (typeof matriculaId === 'string' && matriculaId.trim()) {
      const matricula = await base44.asServiceRole.entities.Matricula.get(matriculaId.trim()).catch(() => null);
      if (!matricula) {
        return Response.json({ error: 'Matrícula não encontrada' }, { status: 400 });
      }
      if (String(matricula.alunoId || '') !== alunoId.trim()) {
        return Response.json({ error: 'A matrícula informada não pertence a este aluno' }, { status: 400 });
      }
    }

    // Campos opcionais vazios não são gravados (evita "" ocupando o lugar de "sem veículo").
    const registro: any = {
      alunoId: alunoId.trim(),
      data,
      valor,
    };
    // Em edição parcial, não substitui forma/status existentes por defaults.
    // Na criação, mantém os padrões históricos do formulário.
    if (typeof formaPagamento === 'string') registro.formaPagamento = formaPagamento;
    else if (!editando) registro.formaPagamento = 'pix';
    if (typeof status === 'string') registro.status = status;
    else if (!editando) registro.status = 'pago';
    if (typeof veiculoId === 'string' && veiculoId.trim()) registro.veiculoId = veiculoId.trim();
    if (typeof aulaId === 'string' && aulaId.trim()) registro.aulaId = aulaId.trim();
    if (typeof matriculaId === 'string' && matriculaId.trim()) registro.matriculaId = matriculaId.trim();
    if (typeof referencia === 'string' && referencia.trim()) registro.referencia = referencia.trim();
    if (typeof observacoes === 'string' && observacoes.trim()) registro.observacoes = observacoes.trim();
    if (typeof alunoNome === 'string' && alunoNome.trim()) registro.alunoNome = alunoNome.trim();

    // Confere os vínculos financeiros no servidor; IDs enviados pelo cliente não são confiáveis.
    const validarVinculos = async (dados: any): Promise<Response | null> => {
      const aluno = await base44.asServiceRole.entities.Aluno.get(dados.alunoId).catch(() => null);
      if (!aluno) return Response.json({ error: 'Aluno não encontrado' }, { status: 404 });

      let aula: any = null;
      if (dados.aulaId) {
        aula = await base44.asServiceRole.entities.Aula.get(dados.aulaId).catch(() => null);
        if (!aula) return Response.json({ error: 'Aula vinculada não encontrada' }, { status: 400 });
        if (String(aula.alunoId || '') !== dados.alunoId) {
          return Response.json({ error: 'A aula informada não pertence a este aluno' }, { status: 400 });
        }

        // A aula é a fonte confiável do vínculo quando o formulário envia apenas
        // aulaId. Sem inferir a matrícula, o recebimento ficaria fora do total
        // pago usado pelo contrato e pelo saldo financeiro.
        const matriculaDaAula = String(aula.matriculaId || '').trim();
        if (!dados.matriculaId && matriculaDaAula) {
          dados.matriculaId = matriculaDaAula;
        } else if (dados.matriculaId && matriculaDaAula && matriculaDaAula !== String(dados.matriculaId)) {
          return Response.json({ error: 'A aula informada não pertence à matrícula selecionada' }, { status: 400 });
        }
      }

      if (dados.matriculaId) {
        const matricula = await base44.asServiceRole.entities.Matricula.get(dados.matriculaId).catch(() => null);
        if (!matricula) return Response.json({ error: 'Matrícula não encontrada' }, { status: 400 });
        if (String(matricula.alunoId || '') !== dados.alunoId) {
          return Response.json({ error: 'A matrícula informada não pertence a este aluno' }, { status: 400 });
        }
      }
      return null;
    };

    // Conjunto de recebimentos candidatos: mesmo aluno no mesmo dia.
    const listarCandidatos = async (aluno: string, dia: string) => {
      return await listarTodos(
        (opcoes) => base44.asServiceRole.entities.RecebimentoAluno.filter(
          { alunoId: aluno, data: dia },
          { ...opcoes, sort: 'created_date' },
        ),
      );
    };

    // --- Edição do próprio registro ---
    if (editando) {
      let existente = null;
      try {
        existente = await base44.asServiceRole.entities.RecebimentoAluno.get(id);
      } catch {
        existente = null;
      }
      if (!existente) {
        return Response.json({ error: 'Recebimento não encontrado' }, { status: 404 });
      }

      // A edição preserva vínculos e observações opcionais quando o formulário não os envia.
      const registroEditado = { ...existente, ...registro };
      const erroVinculo = await validarVinculos(registroEditado);
      if (erroVinculo) return erroVinculo;

      const irmaos = await listarCandidatos(registroEditado.alunoId, registroEditado.data);
      if (encontrarDuplicata(registroEditado, irmaos, id)) {
        return Response.json({ error: MENSAGEM_DUPLICATA }, { status: 409 });
      }
      const atualizado = await base44.asServiceRole.entities.RecebimentoAluno.update(id, registroEditado);
      return Response.json({ ok: true, recebimento: atualizado });
    }

    const erroVinculo = await validarVinculos(registro);
    if (erroVinculo) return erroVinculo;

    // --- Camada 1: verificação pré-criação ---
    const existentes = await listarCandidatos(registro.alunoId, registro.data);
    if (encontrarDuplicata(registro, existentes, null)) {
      return Response.json({ error: MENSAGEM_DUPLICATA }, { status: 409 });
    }

    const criado = await base44.asServiceRole.entities.RecebimentoAluno.create(registro);

    // --- Camada 2: reconferência pós-criação (mitigação de race condition) ---
    const depois = await listarCandidatos(registro.alunoId, registro.data);
    const concorrentes = depois.filter((r) => r.id !== criado.id && mesmoRecebimento(r, registro));

    // Leitura possivelmente defasada: confirma a persistência do registro criado
    // antes de responder sucesso — nunca retornar 200 para algo não persistido.
    if (!depois.some((r) => r.id === criado.id)) {
      let persistido = null;
      try {
        persistido = await base44.asServiceRole.entities.RecebimentoAluno.get(criado.id);
      } catch {
        persistido = null;
      }
      if (!persistido) {
        return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
      }
    }

    if (concorrentes.length > 0 && vencedorDeterministico([criado, ...concorrentes]).id !== criado.id) {
      // Perdeu a corrida: remove APENAS o registro criado por esta chamada.
      // Nenhum registro pré-existente é apagado.
      try {
        await base44.asServiceRole.entities.RecebimentoAluno.delete(criado.id);
      } catch {
        // Best-effort: o registro concorrente também reconcilia a própria duplicata.
      }
      return Response.json({ error: MENSAGEM_DUPLICATA }, { status: 409 });
    }

    return Response.json({ ok: true, recebimento: criado });
  } catch {
    // Erro interno inesperado — não expor detalhes internos na resposta.
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}