import { describe, expect, it } from "vitest";
import {
  CATEGORIAS_DISPONIVEIS,
  CATEGORIA_LABELS,
  CATEGORIA_DESCRICOES,
  CATEGORIA_EMOJIS,
  normalizarCodigo,
  filtrarCategoriasVisiveis,
  isCategoriaDisponivel,
  isCategoriaDupla,
} from "./categoriasDisponiveis";

describe("categoriasDisponiveis", () => {
  it("expõe somente as categorias A, B e A/B", () => {
    expect(CATEGORIAS_DISPONIVEIS).toEqual(["A", "B", "A/B"]);
    expect(Object.keys(CATEGORIA_LABELS)).toEqual(["A", "B", "A/B"]);
    expect(Object.keys(CATEGORIA_DESCRICOES)).toEqual(["A", "B", "A/B"]);
    expect(Object.keys(CATEGORIA_EMOJIS)).toEqual(["A", "B", "A/B"]);
  });

  it("normaliza A/B para A_B e preserva códigos simples", () => {
    expect(normalizarCodigo("A/B")).toBe("A_B");
    expect(normalizarCodigo("A_B")).toBe("A_B");
    expect(normalizarCodigo("A")).toBe("A");
  });

  it("retorna string vazia para código ausente", () => {
    expect(normalizarCodigo("")).toBe("");
    expect(normalizarCodigo(null)).toBe("");
    expect(normalizarCodigo(undefined)).toBe("");
  });

  it("filtra categorias fora do escopo sem modificar a lista original", () => {
    const categorias = [
      { codigo: "A" }, { codigo: "B" }, { codigo: "A/B" },
      { codigo: "ACC" }, { codigo: "ACC/B" },
    ];
    const resultado = filtrarCategoriasVisiveis(categorias);
    expect(resultado.map((item) => item.codigo)).toEqual(["A", "B", "A/B"]);
    expect(categorias).toHaveLength(5);
  });

  it("retorna lista vazia quando a entrada não é um array", () => {
    expect(filtrarCategoriasVisiveis(null)).toEqual([]);
    expect(filtrarCategoriasVisiveis({})).toEqual([]);
  });

  it("identifica apenas categorias disponíveis", () => {
    expect(isCategoriaDisponivel("A")).toBe(true);
    expect(isCategoriaDisponivel("B")).toBe(true);
    expect(isCategoriaDisponivel("A/B")).toBe(true);
    expect(isCategoriaDisponivel("ACC")).toBe(false);
    expect(isCategoriaDisponivel("A_B")).toBe(false);
  });

  it("identifica categoria dupla com as duas representações aceitas", () => {
    expect(isCategoriaDupla("A/B")).toBe(true);
    expect(isCategoriaDupla("A_B")).toBe(true);
    expect(isCategoriaDupla("A")).toBe(false);
    expect(isCategoriaDupla("B")).toBe(false);
    expect(isCategoriaDupla("ACC/B")).toBe(false);
  });
});
