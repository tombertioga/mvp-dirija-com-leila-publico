/**
 * Carrega todas as páginas de uma entidade Base44 usando cursores.
 * A função fetchPage recebe null na primeira chamada e o next_cursor depois.
 * Falha de forma explícita se a resposta estiver malformada ou o cursor repetir,
 * para não apresentar totais financeiros parciais como se fossem completos.
 */
export async function fetchAllCursorPages(fetchPage, { maxPages = 1000 } = {}) {
  if (typeof fetchPage !== "function") {
    throw new TypeError("fetchPage deve ser uma função.");
  }

  const allItems = [];
  const seenCursors = new Set();
  let cursor = null;

  for (let pageNumber = 0; pageNumber < maxPages; pageNumber += 1) {
    const page = await fetchPage(cursor);
    if (
      !page ||
      !Array.isArray(page.items) ||
      typeof page.has_more !== "boolean"
    ) {
      throw new Error("Resposta de paginação inválida; não é seguro calcular os totais.");
    }

    allItems.push(...page.items);
    if (!page.has_more) return allItems;

    if (typeof page.next_cursor !== "string" || page.next_cursor.length === 0) {
      throw new Error("A API indicou mais registros sem fornecer cursor; listagem incompleta.");
    }
    if (seenCursors.has(page.next_cursor)) {
      throw new Error("Cursor repetido; paginação interrompida para evitar loop.");
    }

    seenCursors.add(page.next_cursor);
    cursor = page.next_cursor;
  }

  throw new Error("Limite de páginas excedido; listagem incompleta.");
}
