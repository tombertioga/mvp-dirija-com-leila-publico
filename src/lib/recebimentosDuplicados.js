/**
 * Consolidação de recebimentos de alunos para os totais do dashboard financeiro.
 *
 * Dois recebimentos idênticos (mesmo aluno, data, valor, forma de pagamento,
 * veículo, status e mesmo vínculo de aula/referência) representam o MESMO
 * pagamento e não podem ser somados duas vezes no fluxo de caixa.
 *
 * Os registros originais NÃO são alterados nem removidos: apenas o cálculo dos
 * totais usa um representante por pagamento, preservando o histórico para
 * revisão manual do operador.
 *
 * A regra espelha o módulo compartilhado do backend
 * (base44/shared/recebimentoDuplicidade.ts), mantido no mesmo formato porque o
 * código do frontend não pode importar arquivos de base44/.
 */

function texto(valor) {
  return String(valor ?? "").trim().toLocaleLowerCase("pt-BR");
}

function normalizarRecebimento(registro) {
  return {
    alunoId: String(registro?.alunoId ?? "").trim(),
    matriculaId: String(registro?.matriculaId ?? "").trim(),
    data: String(registro?.data ?? "").trim(),
    valor: Number(registro?.valor),
    formaPagamento: texto(registro?.formaPagamento || "pix"),
    veiculoId: String(registro?.veiculoId ?? "").trim(),
    status: texto(registro?.status || "pago"),
    aulaId: String(registro?.aulaId ?? "").trim(),
    referencia: texto(registro?.referencia),
  };
}

/**
 * Mantém compatibilidade com dados legados: se apenas um registro tiver
 * matriculaId, mas ambos apontarem para a mesma aula, podem representar o
 * mesmo pagamento. Quando ambos possuem matrículas diferentes, não deduplica.
 */
function mesmoRecebimento(a, b) {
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

export function chaveRecebimento(registro) {
  const rec = normalizarRecebimento(registro);
  return JSON.stringify([
    rec.alunoId, rec.data, rec.valor, rec.formaPagamento, rec.veiculoId,
    rec.status, rec.aulaId, rec.aulaId ? null : rec.matriculaId,
    rec.aulaId ? null : rec.referencia,
  ]);
}

function maisAntigo(a, b) {
  const comparacaoData = String(a?.created_date || "").localeCompare(String(b?.created_date || ""));
  if (comparacaoData !== 0) return comparacaoData < 0;
  return String(a?.id || "").localeCompare(String(b?.id || "")) < 0;
}

export function dedupeRecebimentos(registros = []) {
  const ordenados = [...(registros || [])].sort((a,b) => maisAntigo(a,b) ? -1 : maisAntigo(b,a) ? 1 : 0);
  const unicos = [];
  for (const registro of ordenados) {
    if (!unicos.some((existente) => mesmoRecebimento(existente, registro))) unicos.push(registro);
  }
  return unicos;
}

/** Soma os valores de uma lista de recebimentos já consolidada. */
export function somarRecebimentos(registros = []) {
  return dedupeRecebimentos(registros).reduce((total, registro) => total + (Number(registro?.valor) || 0), 0);
}