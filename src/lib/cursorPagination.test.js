import { describe, it, expect, vi } from "vitest";
import { fetchAllCursorPages } from "./cursorPagination";

describe("fetchAllCursorPages", () => {
  it("combina todas as páginas e passa o cursor seguinte", async () => {
    const fetchPage = vi.fn()
      .mockResolvedValueOnce({ items: [{ id: "1" }, { id: "2" }], has_more: true, next_cursor: "cursor-2" })
      .mockResolvedValueOnce({ items: [{ id: "3" }], has_more: false, next_cursor: null });

    await expect(fetchAllCursorPages(fetchPage)).resolves.toEqual([
      { id: "1" }, { id: "2" }, { id: "3" },
    ]);
    expect(fetchPage).toHaveBeenNthCalledWith(1, null);
    expect(fetchPage).toHaveBeenNthCalledWith(2, "cursor-2");
  });

  it("falha se a API indica mais registros sem cursor", async () => {
    const fetchPage = vi.fn().mockResolvedValue({
      items: [{ id: "1" }], has_more: true, next_cursor: null,
    });
    await expect(fetchAllCursorPages(fetchPage)).rejects.toThrow(/sem fornecer cursor/);
  });

  it("interrompe cursor repetido sem entrar em loop", async () => {
    const fetchPage = vi.fn()
      .mockResolvedValueOnce({ items: [{ id: "1" }], has_more: true, next_cursor: "repeat" })
      .mockResolvedValueOnce({ items: [{ id: "2" }], has_more: true, next_cursor: "repeat" });
    await expect(fetchAllCursorPages(fetchPage)).rejects.toThrow(/Cursor repetido/);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("falha se a estrutura de uma página estiver inválida", async () => {
    await expect(fetchAllCursorPages(async () => ({ data: [] }))).rejects.toThrow(/resposta de paginação inválida/i);
  });

  it("falha se exceder o limite de páginas", async () => {
    const fetchPage = vi.fn().mockResolvedValue({
      items: [], has_more: true, next_cursor: "next",
    });
    await expect(fetchAllCursorPages(fetchPage, { maxPages: 1 })).rejects.toThrow(/limite de páginas excedido/i);
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});
