import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listarTodos } from './shared/textoData.ts';

/**
 * RELATÓRIO DE DUPLICATAS — PagamentoFinanciamento
 *
 * Identifica grupos de pagamentos com a mesma combinação
 * veiculoId + installmentNumber (count > 1), sem excluir nenhum registro.
 *
 * Uso: revisão manual de possíveis duplicatas técnicas geradas por race
 * condition no registerPayment. A decisão de corrigir é humana.
 *
 * NÃO exclui, NÃO altera, NÃO cria registros. Apenas consulta e reporta.
 *
 * Resposta:
 *   {
 *     totalRecords: number,
 *     duplicateGroups: number,
 *     totalDuplicateRecords: number,
 *     duplicates: [{
 *       veiculoId, installmentNumber, count,
 *       records: [{ id, created_date, paymentDate, amountPaid, bank, notes }]
 *     }]
 *   }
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
      return Response.json(
        { error: 'Apenas administradores podem executar esta consulta' },
        { status: 403 },
      );
    }

    // --- Busca todos os registros de pagamento (paginado) ---
    const allPayments = await listarTodos((opcoes) =>
      base44.asServiceRole.entities.PagamentoFinanciamento.filter(
        {},
        { ...opcoes, sort: 'created_date' },
      ),
      { maxPaginas: 1000 },
    );

    // --- Agrupa por veiculoId + installmentNumber ---
    const groups = new Map<string, { veiculoId: string; installmentNumber: unknown; records: any[] }>();
    for (const p of allPayments) {
      const key = JSON.stringify([p.veiculoId, p.installmentNumber]);
      if (!groups.has(key)) {
        groups.set(key, { veiculoId: p.veiculoId, installmentNumber: p.installmentNumber, records: [] });
      }
      groups.get(key)!.records.push(p);
    }

    // --- Filtra grupos com mais de 1 registro (duplicatas) ---
    const duplicates = [];
    for (const group of groups.values()) {
      const { veiculoId, installmentNumber, records } = group;
      if (records.length > 1) {
        duplicates.push({
          veiculoId,
          installmentNumber: Number(installmentNumber),
          count: records.length,
          records: records.map((r) => ({
            id: r.id,
            created_date: r.created_date,
            paymentDate: r.paymentDate,
            amountPaid: r.amountPaid,
            bank: r.bank,
            notes: r.notes,
          })),
        });
      }
    }

    return Response.json({
      totalRecords: allPayments.length,
      duplicateGroups: duplicates.length,
      totalDuplicateRecords: duplicates.reduce((sum, d) => sum + d.count, 0),
      duplicates,
    });
  } catch {
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}