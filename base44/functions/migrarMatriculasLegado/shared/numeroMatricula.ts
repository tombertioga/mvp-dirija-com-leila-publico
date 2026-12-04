/**
 * Numeração de matrículas: sequencial único por ano, formato DCL-AAAA-NNNNNN.
 * Gerada apenas no backend (gerarMatricula) — o número nunca deriva do CPF.
 */
export const PREFIXO_MATRICULA = 'DCL';

export function formatarNumeroMatricula(ano: number, sequencia: number): string {
  return `${PREFIXO_MATRICULA}-${ano}-${String(sequencia).padStart(6, '0')}`;
}

/** Extrai a sequência de um número no formato oficial; null se fora do formato. */
export function sequenciaDoNumero(valor: any): number | null {
  const correspondencia = /^DCL-(\d{4})-(\d{6})$/.exec(String(valor || '').trim());
  if (!correspondencia) return null;
  const sequencia = Number.parseInt(correspondencia[2], 10);
  return Number.isFinite(sequencia) ? sequencia : null;
}

/** Próxima sequência do ano pedido a partir da maior já usada nele (best-effort; sem atomicidade no Base44). */
export function proximaSequencia(numeros: any[], ano: number): number {
  let maior = 0;
  for (const valor of numeros) {
    const correspondencia = /^DCL-(\d{4})-(\d{6})$/.exec(String(valor || '').trim());
    if (!correspondencia || Number.parseInt(correspondencia[1], 10) !== ano) continue;
    const sequencia = Number.parseInt(correspondencia[2], 10);
    if (Number.isFinite(sequencia) && sequencia > maior) maior = sequencia;
  }
  return maior + 1;
}