import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listarTodos } from './shared/textoData.ts';

/**
 * Registra um pagamento de financiamento com validação server-side.
 *
 * Validações:
 * - Autenticação e role admin (401/403)
 * - Campos obrigatórios (400)
 * - Veículo existe e possui financiamento ativo (404/400)
 * - installmentNumber é inteiro dentro do intervalo contratado (400)
 * - Sem duplicidade veiculoId + installmentNumber (409)
 *
 * MITIGAÇÃO DE CONCORRÊNCIA (NÃO ATÔMICA):
 * O Base44 NÃO oferece transações ACID, operações atômicas de
 * check-and-create, restrições de unicidade no banco, nem chaves
 * de idempotência nativas (confirmado via documentação oficial).
 * A implementação usa uma estratégia de duas camadas que REDUZ mas
 * NÃO ELIMINA a janela de race condition:
 *
 * 1. Verificação pré-criação (pre-check): consulta duplicatas antes
 *    de criar. Captura duplicatas não-concorrentes.
 * 2. Reconciliação pós-criação: após criar, consulta novamente todos
 *    os registros para a parcela. Ordena deterministamente por
 *    (created_date, id) em JavaScript — o banco não garante ordem
 *    secundária em empates de created_date. O vencedor (menor
 *    created_date, desempatado por id) sobrevive; os demais são
 *    duplicatas confirmadas e removidas. Antes de reconciliar,
 *    verifica se o registro atual ainda existe no resultado — se
 *    outra requisição já o removeu, retorna 409 em vez de 200.
 *
 * GARANTIAS:
 * - O vencedor é determinístico: todas as requisições concordam sobre
 *   qual registro sobrevive (critério: menor created_date, desempate por id).
 * - O vencedor nunca é removido pela reconciliação.
 * - Apenas duplicatas confirmadas (não-vencedoras) são removidas.
 * - Uma requisição nunca retorna 200 para um registro que foi removido.
 *
 * LIMITAÇÃO RESIDUAL:
 * - Não é atômica: existe uma janela entre create e reconcile onde uma
 *   terceira requisição pode criar outra duplicata. Essa duplicata é
 *   removida na reconciliação da própria requisição ou da próxima.
 * - Falhas de infraestrutura entre create e reconcile podem deixar uma
 *   duplicata temporária, removida na próxima requisição.
 * - Para operações financeiras críticas, recomenda-se revisão manual
 *   periódica do histórico de pagamentos.
 */
export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);

    // --- Autenticação ---
    // auth.me() pode lançar exceção quando não há contexto de autenticação.
    // Capturamos especificamente para retornar 401, não 500.
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem registrar pagamentos' }, { status: 403 });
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
    const { veiculoId, installmentNumber, paymentDate, bank, amountPaid, notes } = body;

    // --- Validação de campos obrigatórios ---
    if (typeof veiculoId !== 'string' || veiculoId.trim().length === 0) {
      return Response.json({ error: 'veiculoId é obrigatório' }, { status: 400 });
    }
    // A parcela deve chegar como número JSON inteiro; não coagir strings, booleanos ou arrays.
    const installmentNum = installmentNumber;
    if (typeof installmentNum !== 'number' || !Number.isInteger(installmentNum) || installmentNum < 1) {
      return Response.json({ error: 'installmentNumber deve ser um inteiro maior que zero' }, { status: 400 });
    }
    if (!paymentDate || typeof paymentDate !== 'string') {
      return Response.json({ error: 'paymentDate é obrigatório' }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) {
      return Response.json({ error: 'paymentDate deve estar no formato YYYY-MM-DD e ser uma data válida' }, { status: 400 });
    }
    const parsedPaymentDate = new Date(`${paymentDate}T00:00:00.000Z`);
    if (
      Number.isNaN(parsedPaymentDate.getTime()) ||
      parsedPaymentDate.toISOString().slice(0, 10) !== paymentDate
    ) {
      return Response.json({ error: 'paymentDate deve estar no formato YYYY-MM-DD e ser uma data válida' }, { status: 400 });
    }
    // O contrato da função exige número JSON, não coerção de string/booleano.
    // Evita que valores como true ou "500" sejam aceitos como dinheiro.
    if (typeof amountPaid !== 'number' || !Number.isFinite(amountPaid) || amountPaid <= 0) {
      return Response.json({ error: 'amountPaid deve ser um número positivo' }, { status: 400 });
    }
    const amount = amountPaid;
    if (bank !== undefined && bank !== null && typeof bank !== 'string') {
      return Response.json({ error: 'bank deve ser um texto' }, { status: 400 });
    }
    if (typeof bank === 'string' && bank.length > 100) {
      return Response.json({ error: 'bank deve ter no máximo 100 caracteres' }, { status: 400 });
    }
    if (notes !== undefined && notes !== null && typeof notes !== 'string') {
      return Response.json({ error: 'notes deve ser um texto' }, { status: 400 });
    }
    if (typeof notes === 'string' && notes.length > 1000) {
      return Response.json({ error: 'notes deve ter no máximo 1000 caracteres' }, { status: 400 });
    }

    // --- Confirma que o veículo existe e possui financiamento válido ---
    let vehicle;
    try {
      vehicle = await base44.asServiceRole.entities.Veiculo.get(veiculoId);
    } catch {
      return Response.json({ error: 'Veículo não encontrado' }, { status: 404 });
    }
    if (!vehicle) {
      return Response.json({ error: 'Veículo não encontrado' }, { status: 404 });
    }
    const totalInstallments = Number(vehicle.finTotalInstallments);
    if (!Number.isFinite(totalInstallments) || !Number.isInteger(totalInstallments) || totalInstallments < 1) {
      return Response.json({ error: 'Este veículo não possui financiamento ativo' }, { status: 400 });
    }
    if (installmentNum > totalInstallments) {
      return Response.json({
        error: `A parcela ${installmentNum} excede o total de ${totalInstallments} parcelas`,
      }, { status: 400 });
    }

    // --- Camada 1: Verificação pré-criação de duplicidade ---
    const existingRecords = await listarTodos((opcoes) =>
      base44.asServiceRole.entities.PagamentoFinanciamento.filter(
        { veiculoId, installmentNumber: installmentNum },
        opcoes,
      ),
    );
    if (existingRecords.length > 0) {
      return Response.json({
        error: `A parcela ${installmentNum} já foi registrada para este veículo`,
      }, { status: 409 });
    }

    // --- Cria o pagamento ---
    const payment = await base44.asServiceRole.entities.PagamentoFinanciamento.create({
      veiculoId,
      installmentNumber: installmentNum,
      paymentDate,
      bank: bank || undefined,
      amountPaid: amount,
      notes: notes || undefined,
    });

    // --- Camada 2: Reconciliação pós-criação (mitigação de race condition) ---
    // Consulta todos os registros para esta parcela. A ordenação do banco
    // (sort: 'created_date') não garante critério secundário em empates,
    // por isso reordenamos deterministamente em JavaScript por (created_date, id).
    const allRecords = await listarTodos((opcoes) =>
      base44.asServiceRole.entities.PagamentoFinanciamento.filter(
        { veiculoId, installmentNumber: installmentNum },
        { ...opcoes, sort: 'created_date' },
      ),
    );

    // Verifica se o registro atual ainda existe no resultado. Se outra
    // requisição concorrente já o removeu (reconciliação dela), o registro
    // atual é duplicata — retorna 409, nunca 200 para um registro excluído.
    const currentExists = allRecords.some((r) => r.id === payment.id);
    if (!currentExists && allRecords.length > 0) {
      return Response.json({
        error: `A parcela ${installmentNum} já foi registrada para este veículo`,
      }, { status: 409 });
    }

    // Se a consulta pós-criação retornou vazio (possível leitura stale),
    // verifica explicitamente se o registro recém-criado existe via get().
    // Se não existir, trata como erro de infraestrutura — não retorna 200
    // para um registro que pode não ter sido persistido.
    if (allRecords.length === 0) {
      try {
        const verified = await base44.asServiceRole.entities.PagamentoFinanciamento.get(payment.id);
        if (!verified) {
          return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
        }
      } catch {
        return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
      }
    }

    if (allRecords.length > 1) {
      // Ordenação determinística: (created_date, id). Garante que todas
      // as requisições concordem sobre o vencedor, mesmo com created_date iguais.
      const sorted = [...allRecords].sort((a, b) => {
        const dateCmp = String(a.created_date || '').localeCompare(String(b.created_date || ''));
        if (dateCmp !== 0) return dateCmp;
        return String(a.id || '').localeCompare(String(b.id || ''));
      });
      const winner = sorted[0];
      if (winner.id !== payment.id) {
        // O registro atual é duplicata (não é o vencedor) — remover e 409.
        try {
          await base44.asServiceRole.entities.PagamentoFinanciamento.delete(payment.id);
        } catch {
          // Best-effort: a duplicata pode já ter sido removida por outra requisição.
        }
        return Response.json({
          error: `A parcela ${installmentNum} já foi registrada para este veículo`,
        }, { status: 409 });
      }
      // O registro atual é o vencedor — remover as duplicatas concorrentes.
      const duplicates = sorted.slice(1);
      const deletionResults = await Promise.allSettled(
        duplicates.map((r) =>
          base44.asServiceRole.entities.PagamentoFinanciamento.delete(r.id)
        )
      );

      // Não informar sucesso quando a reconciliação falha parcialmente.
      if (deletionResults.some((result) => result.status === 'rejected')) {
        return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
      }

      // Confirma o estado persistido antes de responder sucesso.
      try {
        const remainingRecords = await listarTodos((opcoes) =>
          base44.asServiceRole.entities.PagamentoFinanciamento.filter(
            { veiculoId, installmentNumber: installmentNum },
            { ...opcoes, sort: 'created_date' },
          ),
        );
        if (
          remainingRecords.length !== 1 ||
          remainingRecords[0]?.id !== winner.id
        ) {
          return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
        }
      } catch {
        return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
      }
    }

    return Response.json({ ok: true, payment });
  } catch {
    // Erro interno inesperado — não expor detalhes internos na resposta.
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}