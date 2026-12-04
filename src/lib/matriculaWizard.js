// Helpers do Fluxo de Matrícula Inteligente — normalização, rótulos e rascunho.

export { normalizarCpf, formatarCpf } from "./cpfValidacao";

/** Programa do cadastro do aluno -> enum de PacoteAulas. */
export const PROGRAMA_PACOTE = {
  "Primeira Habilitação": "PRIMEIRA_HABILITACAO",
  "Aperfeiçoamento": "APERFEICOAMENTO",
  "Exame Prático": "EXAME_PRATICO",
  "Medo de Dirigir": "MEDO_DE_DIRIGIR",
  Baliza: "BALIZA",
  Outro: "OUTRO",
};

/** Rótulos do tipo de aulas registrado na matrícula (fonte de verdade no cadastro do aluno). */
export const TIPO_VEICULO_LABEL = {
  CARRO_E_MOTO: "Carro e moto",
  CARRO: "Somente carro",
  MOTO: "Somente moto",
};

const CHAVE_RASCUNHO = "atlas:matricula:rascunho";

/** Salva o progresso do wizard para permitir salvar e retomar depois. */
export function salvarRascunho(dados) {
  try {
    localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(dados));
  } catch {
    /* armazenamento local indisponível: seguir sem rascunho */
  }
}

export function carregarRascunho() {
  try {
    const bruto = localStorage.getItem(CHAVE_RASCUNHO);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

export function limparRascunho() {
  try {
    localStorage.removeItem(CHAVE_RASCUNHO);
  } catch {
    /* nada a fazer */
  }
}