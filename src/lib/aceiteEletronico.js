/**
 * Auxiliares puros do aceite eletrônico de contratos: conferência de
 * identidade do contratante e cálculo de hash SHA-256. Sem dependências do
 * SDK, para permitir testes unitários isolados.
 */

const soDigitos = (v) => String(v || "").replace(/\D/g, "");

const normalizarNome = (v) =>
  String(v || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/**
 * Confere se o nome e o CPF digitados na tela de aceite correspondem ao
 * contratante identificado no snapshot do contrato.
 * @returns {{ ok: boolean, erros: string[] }}
 */
/** @param {{ aluno_nome?: string, aluno_cpf?: string }} contrato @param {{ nome?: string, cpf?: string }} [identificacao] */
export function conferirIdentidadeContratante(contrato, { nome, cpf } = {}) {
  const erros = [];
  const nomeContratante = normalizarNome(contrato?.aluno_nome);
  const nomeDigitado = normalizarNome(nome);
  if (!nomeDigitado) erros.push("Digite o nome completo do contratante.");
  else if (!nomeContratante || nomeDigitado !== nomeContratante) {
    erros.push("O nome digitado não corresponde ao contratante do contrato.");
  }

  const cpfContratante = soDigitos(contrato?.aluno_cpf);
  const cpfDigitado = soDigitos(cpf);
  if (!cpfDigitado) erros.push("Digite o CPF do contratante.");
  else if (!cpfContratante || cpfDigitado !== cpfContratante) {
    erros.push("O CPF digitado não corresponde ao contratante do contrato.");
  }
  return { ok: erros.length === 0, erros };
}

/** Hash SHA-256 (hex) de um Blob — integridade do PDF final do aceite. */
export async function calcularSha256Blob(blob) {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}