import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

/**
 * Venda adicional de aulas — atualização server-side da matrícula.
 *
 * A chave de operação é gravada no mesmo update que altera quantidade e valor.
 * Isso torna uma repetição com a mesma chave idempotente após a gravação.
 * O Base44 não oferece transação/compare-and-swap; concorrência entre duas
 * chaves diferentes ainda exige reconciliação operacional e não é declarada
 * como atomicamente protegida.
 */
const texto = (v: any): string => typeof v === 'string' ? v.trim() : '';

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    let user: any;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem registrar vendas adicionais' }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return Response.json({ error: 'O corpo da requisição deve ser um objeto JSON válido' }, { status: 400 });
    }

    const matriculaId = texto(body.matriculaId);
    const operacaoId = texto(body.operacaoId);
    const quantidade = Number(body.quantidadeAulas);
    const valor = Number(body.valorAdicional);

    if (!matriculaId) return Response.json({ error: 'matriculaId é obrigatório' }, { status: 400 });
    if (!operacaoId || operacaoId.length > 100) {
      return Response.json({ error: 'Identificador da operação inválido' }, { status: 400 });
    }
    if (!Number.isSafeInteger(quantidade) || quantidade <= 0 || quantidade > 1000) {
      return Response.json({ error: 'A quantidade adicional deve ser um inteiro entre 1 e 1.000' }, { status: 400 });
    }
    if (!Number.isFinite(valor) || valor < 0 || valor > 1000000) {
      return Response.json({ error: 'O valor adicional deve estar entre R$ 0,00 e R$ 1.000.000,00' }, { status: 400 });
    }

    const matricula = await base44.asServiceRole.entities.Matricula.get(matriculaId).catch(
      (e: any) => e?.status === 404 ? null : Promise.reject(e),
    );
    if (!matricula) return Response.json({ error: 'Matrícula não encontrada' }, { status: 404 });
    if (matricula.status !== 'ATIVA') {
      return Response.json({ error: 'Somente matrículas ativas podem receber venda de aulas adicionais' }, { status: 409 });
    }

    const historico = Array.isArray(matricula.historicoVendasAdicionais)
      ? matricula.historicoVendasAdicionais
      : [];
    const existente = historico.find((item: any) => item?.operacaoId === operacaoId);
    if (existente) {
      if (
        Number(existente.quantidadeAulas) !== quantidade ||
        Math.round(Number(existente.valorAdicional) * 100) !== Math.round(valor * 100)
      ) {
        return Response.json({ error: 'Este identificador de operação já foi utilizado com quantidade ou valor diferentes. Gere uma nova operação para registrar outra venda.' }, { status: 409 });
      }
      return Response.json({
        ok: true,
        repetida: true,
        matricula,
        venda: existente,
      });
    }

    const quantidadeAtual = Number(matricula.quantidadeAulas) || 0;
    const valorAtual = Number(matricula.valorContratado) || 0;
    if (!Number.isSafeInteger(quantidadeAtual) || quantidadeAtual < 0 ||
        !Number.isFinite(valorAtual) || valorAtual < 0) {
      return Response.json({ error: 'Os dados atuais da matrícula são inválidos. Revise a matrícula antes de continuar.' }, { status: 409 });
    }

    const venda = {
      operacaoId,
      quantidadeAulas: quantidade,
      valorAdicional: Math.round(valor * 100) / 100,
      registradaEm: new Date().toISOString(),
      registradaPor: texto(user.full_name) || texto(user.email) || 'Administrador',
    };
    const atualizada = await base44.asServiceRole.entities.Matricula.update(matriculaId, {
      quantidadeAulas: quantidadeAtual + quantidade,
      valorContratado: Math.round((valorAtual + valor) * 100) / 100,
      historicoVendasAdicionais: [...historico, venda].slice(-500),
    });

    return Response.json({ ok: true, repetida: false, matricula: atualizada, venda });
  } catch {
    return Response.json({ error: 'Erro interno ao registrar a venda adicional' }, { status: 500 });
  }
}
