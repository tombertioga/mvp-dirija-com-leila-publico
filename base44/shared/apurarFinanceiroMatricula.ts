import { deduplicarRecebimentos } from './recebimentoDuplicidade.ts';
import { listarTodos, texto } from './textoData.ts';

const arredondar = (valor: number) => Math.round(valor * 100) / 100;

/**
 * Apuração financeira canônica de uma matrícula.
 * Recebimentos legados só entram quando a Aula comprova alunoId e matriculaId.
 * Registros sem evidência de vínculo nunca são atribuídos por aproximação.
 */
export async function apurarFinanceiroMatricula(base44: any, matriculaId: string) {
  const matricula = await base44.asServiceRole.entities.Matricula.get(matriculaId).catch(
    (erro: any) => erro?.status === 404 ? null : Promise.reject(erro),
  );
  if (!matricula) return null;

  const recebimentosVinculados = await listarTodos(
    (opcoes) => base44.asServiceRole.entities.RecebimentoAluno.filter(
      { matriculaId },
      { ...opcoes, sort: 'created_date' },
    ),
  );

  const alunoId = texto(matricula.alunoId);
  const recebimentosDoAluno = alunoId
    ? await listarTodos(
        (opcoes) => base44.asServiceRole.entities.RecebimentoAluno.filter(
          { alunoId },
          { ...opcoes, sort: 'created_date' },
        ),
      )
    : [];

  const legados = recebimentosDoAluno.filter((r: any) =>
    !texto(r?.matriculaId) && texto(r?.aulaId) &&
    ['pago', 'pendente'].includes(texto(r?.status)),
  );

  const legadosValidados = (await Promise.all(legados.map(async (recebimento: any) => {
    const aula = await base44.asServiceRole.entities.Aula.get(texto(recebimento.aulaId)).catch(() => null);
    return aula &&
      texto(aula.alunoId) === alunoId &&
      texto(aula.matriculaId) === matriculaId
      ? recebimento
      : null;
  }))).filter(Boolean);

  const vinculadosDoAluno = recebimentosVinculados.filter((r: any) =>
    texto(r?.alunoId) === alunoId,
  );
  const registros = deduplicarRecebimentos([
    ...vinculadosDoAluno,
    ...legadosValidados,
  ]).filter((r: any) => ['pago', 'pendente'].includes(texto(r?.status)));

  const pagos = registros.filter((r: any) => texto(r.status) === 'pago');
  const pendentes = registros.filter((r: any) => texto(r.status) === 'pendente');
  const valorPago = arredondar(pagos.reduce((s: number, r: any) => s + (Number(r.valor) || 0), 0));
  const totalPendente = arredondar(pendentes.reduce((s: number, r: any) => s + (Number(r.valor) || 0), 0));
  const valorContratado = arredondar(Math.max(0, Number(matricula.valorContratado) || 0));
  const saldo = arredondar(Math.max(0, valorContratado - valorPago));
  const porDataMaisRecente = (a: any, b: any) =>
    String(b.data || b.created_date || '').localeCompare(String(a.data || a.created_date || '')) ||
    String(b.id || '').localeCompare(String(a.id || ''));
  const maisRecente = [...pagos].sort(porDataMaisRecente)[0];
  const registrosOrdenados = [...registros].sort(porDataMaisRecente);

  return {
    matriculaId,
    alunoId,
    valorContratado,
    valorPago,
    totalPendente,
    saldo,
    ultimaFormaPagamento: texto(maisRecente?.formaPagamento),
    ultimoRecebimento: maisRecente ? {
      id: texto(maisRecente.id),
      data: texto(maisRecente.data),
      valor: arredondar(Number(maisRecente.valor) || 0),
      formaPagamento: texto(maisRecente.formaPagamento),
    } : null,
    recebimentos: registrosOrdenados.map((r: any) => ({
      id: texto(r.id),
      data: texto(r.data),
      valor: arredondar(Number(r.valor) || 0),
      formaPagamento: texto(r.formaPagamento),
      status: texto(r.status),
      aulaId: texto(r.aulaId),
      origem: texto(r.matriculaId) ? 'matricula' : 'legado_validado',
    })),
    calculadoEm: new Date().toISOString(),
  };
}
