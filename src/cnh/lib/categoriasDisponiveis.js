/**
 * categoriasDisponiveis.js — Camada de categorias visíveis/selecionáveis.
 *
 * A plataforma "Minha Primeira CNH" atende exclusivamente:
 *   A    — Motocicletas
 *   B    — Automóveis
 *   A/B  — Motocicletas + Automóveis
 *
 * Categorias ACC e ACC/B permanecem no banco (compatibilidade) mas
 * não aparecem em nenhuma interface de seleção, onboarding ou filtro público.
 *
 * NOTA: CategoriaCNH usa "A/B" como codigo; EtapaCNH usa "A_B" no enum.
 * usarCodigoNormalizado() normaliza ambos para "A_B" nas comparações.
 */

export const CATEGORIAS_DISPONIVEIS = ["A", "B", "A/B"];

export const CATEGORIA_LABELS = {
  A: "Categoria A",
  B: "Categoria B",
  "A/B": "Categoria A/B",
};

export const CATEGORIA_DESCRICOES = {
  A: "Habilitação para motocicletas.",
  B: "Habilitação para carros.",
  "A/B": "Habilitação para motocicletas e carros.",
};

export const CATEGORIA_EMOJIS = {
  A: "🏍️",
  B: "🚗",
  "A/B": "🏍️🚗",
};

/**
 * Normaliza o código de categoria para comparação.
 * "A/B" (CategoriaCNH) e "A_B" (EtapaCNH enum) → "A_B"
 */
export function normalizarCodigo(codigo) {
  if (!codigo) return "";
  return codigo.replace("/", "_");
}

/**
 * Filtra uma lista de CategoriaCNH para mostrar apenas as categorias disponíveis.
 * Não apaga nem modifica os registros originais do banco.
 */
export function filtrarCategoriasVisiveis(categorias) {
  if (!Array.isArray(categorias)) return [];
  return categorias.filter((c) => CATEGORIAS_DISPONIVEIS.includes(c.codigo));
}

/**
 * Verifica se um código de categoria está no escopo da plataforma.
 */
export function isCategoriaDisponivel(codigo) {
  return CATEGORIAS_DISPONIVEIS.includes(codigo);
}

/**
 * Verifica se a categoria é A/B (duas formações práticas).
 */
export function isCategoriaDupla(codigo) {
  return normalizarCodigo(codigo) === "A_B";
}