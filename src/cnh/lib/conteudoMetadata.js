export const TIPO_LABELS = {
  GUIA: "Guia",
  DUVIDA: "Dúvida",
  PROBLEMA: "Problema",
  DOCUMENTO: "Documento",
  PROCEDIMENTO: "Procedimento",
  CUSTO: "Custo",
  PRAZO: "Prazo",
  APLICATIVO: "Aplicativo",
  SERVICO_OFICIAL: "Serviço Oficial",
  ALERTA: "Alerta",
};

export const CATEGORIA_LABELS = {
  TODAS: "Todas as categorias",
  A: "Categoria A",
  B: "Categoria B",
  A_B: "Categoria A/B",
  ACC: "ACC",
  ACC_B: "ACC/B",
};

export function formatarData(dataStr) {
  if (!dataStr) return null;
  const parts = dataStr.split("-");
  if (parts.length !== 3) return dataStr;
  const [ano, mes, dia] = parts;
  return `${dia}/${mes}/${ano}`;
}

export function normalizarTexto(texto) {
  if (!texto) return "";
  return texto
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}