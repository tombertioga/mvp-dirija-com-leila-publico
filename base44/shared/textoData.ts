/** Utilidades de texto/data compartilhadas entre funções de backend. */

export function texto(valor: any): string {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : '';
}

/** Compatibilidade para respostas antigas em array ou páginas do SDK. */
export function listar(resultado: any): any[] {
  return Array.isArray(resultado) ? resultado : resultado?.items || [];
}

/**
 * Percorre todas as páginas do SDK Base44 usando cursor.
 * Falha de forma fechada se a resposta não trouxer metadados válidos,
 * se o cursor repetir ou se o servidor declarar mais dados sem fornecer
 * um próximo cursor. Nunca devolve silenciosamente uma lista parcial.
 */
export async function listarTodos(
  buscarPagina: (opcoes: { limit: number; cursor?: string }) => Promise<any>,
  opcoes: { limit?: number; maxPaginas?: number } = {},
): Promise<any[]> {
  const limit = Number.isSafeInteger(opcoes.limit) && (opcoes.limit as number) > 0
    ? Math.min(opcoes.limit as number, 5000)
    : 500;
  const maxPaginas = Number.isSafeInteger(opcoes.maxPaginas) && (opcoes.maxPaginas as number) > 0
    ? opcoes.maxPaginas as number
    : 10000;
  const itens: any[] = [];
  const cursores = new Set<string>();
  let cursor: string | undefined;

  for (let paginaNumero = 0; paginaNumero < maxPaginas; paginaNumero++) {
    const pagina = await buscarPagina({ limit, ...(cursor ? { cursor } : {}) });
    if (!pagina || Array.isArray(pagina) || !Array.isArray(pagina.items) || typeof pagina.has_more !== 'boolean') {
      throw new Error('Resposta de paginação Base44 inválida; não é seguro usar um histórico incompleto.');
    }
    if (pagina.items.length > limit) {
      throw new Error('A API Base44 retornou mais registros que o limite solicitado.');
    }
    itens.push(...pagina.items);
    if (!pagina.has_more) return itens;

    const proximo = pagina.next_cursor;
    if (typeof proximo !== 'string' || !proximo.trim() || cursores.has(proximo)) {
      throw new Error('Paginação Base44 incompleta: cursor ausente ou repetido.');
    }
    cursores.add(proximo);
    cursor = proximo;
  }

  throw new Error('Paginação Base44 excedeu o limite de segurança de páginas.');
}

/** Data local de São Paulo no formato AAAA-MM-DD (fuso do negócio). */
export function hojeSP(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}
