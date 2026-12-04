/**
 * Regras canônicas de consolidação de recebimentos de alunos.
 *
 * Um recebimento é duplicado quando representa o mesmo aluno, matrícula,
 * data, valor, forma, veículo, status e vínculo de aula/referência.
 * O mesmo pagamento pode aparecer em uma consulta por matrícula e outra por
 * aluno; a consolidação deve preservar apenas um representante.
 */
export const FORMAS_PAGAMENTO = ['pix', 'dinheiro', 'debito', 'credito', 'transferencia', 'outro'];
export const STATUS_RECEBIMENTO = ['pago', 'pendente'];
export const MENSAGEM_DUPLICATA =
  'Possível pagamento duplicado: já existe um recebimento com os mesmos dados financeiros e vínculo. Confira o registro existente antes de salvar.';

const texto = (valor: unknown): string => String(valor ?? '').trim().toLocaleLowerCase('pt-BR');

export function normalizarRecebimento(registro: any) {
  const rec = registro || {};
  return {
    alunoId: String(rec.alunoId ?? '').trim(),
    matriculaId: String(rec.matriculaId ?? '').trim(),
    data: String(rec.data ?? '').trim(),
    valor: Number(rec.valor),
    formaPagamento: texto(rec.formaPagamento || 'pix'),
    veiculoId: String(rec.veiculoId ?? '').trim(),
    status: texto(rec.status || 'pago'),
    aulaId: String(rec.aulaId ?? '').trim(),
    referencia: texto(rec.referencia),
  };
}

export function mesmoRecebimento(a: any, b: any): boolean {
  const x = normalizarRecebimento(a);
  const y = normalizarRecebimento(b);
  const nucleoIgual =
    x.alunoId === y.alunoId &&
    x.data === y.data &&
    x.valor === y.valor &&
    x.formaPagamento === y.formaPagamento &&
    x.veiculoId === y.veiculoId &&
    x.status === y.status;
  if (!nucleoIgual) return false;

  if (x.aulaId && y.aulaId) {
    if (x.aulaId !== y.aulaId) return false;
    return !x.matriculaId || !y.matriculaId || x.matriculaId === y.matriculaId;
  }
  if (!x.aulaId && !y.aulaId) {
    return x.matriculaId === y.matriculaId && x.referencia === y.referencia;
  }
  return false;
}

export function encontrarDuplicata(candidato: any, existentes: any[], idIgnorado?: string | null) {
  return (existentes || []).find(
    (registro) => registro?.id !== idIgnorado && mesmoRecebimento(registro, candidato),
  ) || null;
}

/**
 * Colapsa duplicatas lógicas em todas as páginas/consultas e mantém o
 * representante determinístico mais antigo (created_date, id).
 */
export function deduplicarRecebimentos<T extends Record<string, any>>(registros: T[] = []): T[] {
  const ordenados = [...(registros || [])].sort((a, b) => {
    const data = String(a?.created_date || '').localeCompare(String(b?.created_date || ''));
    return data || String(a?.id || '').localeCompare(String(b?.id || ''));
  });
  const unicos: T[] = [];
  for (const registro of ordenados) {
    if (!unicos.some((existente) => mesmoRecebimento(existente, registro))) unicos.push(registro);
  }
  return unicos;
}

export function vencedorDeterministico(registros: any[]) {
  return [...(registros || [])].sort((a, b) => {
    const comparacaoData = String(a?.created_date || '').localeCompare(String(b?.created_date || ''));
    if (comparacaoData !== 0) return comparacaoData;
    return String(a?.id || '').localeCompare(String(b?.id || ''));
  })[0];
}
