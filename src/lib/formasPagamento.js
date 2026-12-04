import { base44 } from "@/api/base44Client";

/**
 * Códigos aceitos pelos registros financeiros (RecebimentoAluno.formaPagamento).
 * O cadastro do Atlas (FormaPagamento) só pode usar estes códigos.
 */
export const FORMAS_PADRAO = [
  { value: "pix", label: "Pix" },
  { value: "dinheiro", label: "Dinheiro" },
  { value: "debito", label: "Débito" },
  { value: "credito", label: "Crédito" },
  { value: "transferencia", label: "Transferência" },
  { value: "outro", label: "Outro" },
];

/**
 * Opções para os seletores, a partir do cadastro de formas de pagamento.
 * Usa apenas formas ativas e sem códigos duplicados; sem cadastro, cai na lista padrão.
 * @param {any[]} [registros]
 */
export function formaPagamentoOptions(registros = []) {
  const codigosValidos = new Set(FORMAS_PADRAO.map((f) => f.value));
  const ativos = (registros || [])
    .filter((f) => f && f.status !== "inativo" && codigosValidos.has(f.codigo))
    .sort((a, b) => (Number(a.ordem) || 0) - (Number(b.ordem) || 0));
  if (!ativos.length) return FORMAS_PADRAO;
  const vistos = new Set();
  return ativos
    .filter((f) => (vistos.has(f.codigo) ? false : vistos.add(f.codigo)))
    .map((f) => ({ value: f.codigo, label: f.nome || f.codigo }));
}

/**
 * Nome exibido de uma forma já gravada, inclusive de formas inativas no cadastro.
 * @param {string} codigo
 * @param {any[]} [registros]
 */
export function formaPagamentoLabel(codigo, registros = []) {
  const registro = (registros || []).find((f) => f && f.codigo === codigo);
  if (registro?.nome) return registro.nome;
  return FORMAS_PADRAO.find((f) => f.value === codigo)?.label || codigo || "—";
}

/** Carrega as opções do cadastro; em caso de falha, mantém a lista padrão. */
export async function carregarFormasPagamento() {
  try {
    const registros = await base44.entities.FormaPagamento.list("ordem");
    return formaPagamentoOptions(Array.isArray(registros) ? registros : []);
  } catch {
    return FORMAS_PADRAO;
  }
}