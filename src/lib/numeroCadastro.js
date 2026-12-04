/**
 * Número de cadastro do aluno: sequência numérica com 3 dígitos (001, 002, ...).
 * Serve como identificação estável do aluno em recibos, contratos e conversas.
 */
export function proximoNumeroCadastro(alunos = []) {
  const maior = alunos.reduce((max, aluno) => {
    const numero = Number.parseInt(String(aluno?.numeroCadastro || "").replace(/\D/g, ""), 10);
    return Number.isFinite(numero) && numero > max ? numero : max;
  }, 0);
  return String(maior + 1).padStart(3, "0");
}

export function formatarNumeroCadastro(valor) {
  const numero = String(valor || "").trim();
  return numero ? `#${numero}` : "";
}