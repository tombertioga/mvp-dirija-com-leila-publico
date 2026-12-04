import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  filter: vi.fn(),
}));

vi.mock("@/api/base44Client", () => ({
  base44: {
    entities: {
      FonteOficial: {
        get: mocks.get,
        filter: mocks.filter,
      },
    },
  },
}));

import { resolverFonteOficial } from "./cnhApi";

describe("resolverFonteOficial", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retorna a fonte quando a referência já é um ID válido", async () => {
    const fonte = { id: "fonte-1", nome: "Detran-SP", ativo: true };
    mocks.get.mockResolvedValue(fonte);

    await expect(resolverFonteOficial("fonte-1")).resolves.toEqual(fonte);
    expect(mocks.filter).not.toHaveBeenCalled();
  });

  it("recupera referências legadas pelo nome quando get por ID falha", async () => {
    const fonte = { id: "fonte-2", nome: "Detran-SP", ativo: true };
    mocks.get.mockRejectedValue(new Error("not found"));
    mocks.filter.mockResolvedValue([fonte]);

    await expect(resolverFonteOficial("Detran-SP")).resolves.toEqual(fonte);
    expect(mocks.filter).toHaveBeenCalledWith({ nome: "Detran-SP" }, "nome", 10);
  });

  it("resolve o nome legado alternativo da fonte CNH Paulista", async () => {
    const fonte = { id: "fonte-3", nome: "CNH Paulista - Detran-SP", ativo: true };
    mocks.get.mockRejectedValue(new Error("not found"));
    mocks.filter.mockResolvedValueOnce([]).mockResolvedValueOnce([fonte]);

    await expect(resolverFonteOficial("Detran-SP — CNH Paulista")).resolves.toEqual(fonte);
    expect(mocks.filter).toHaveBeenNthCalledWith(2, { nome: "CNH Paulista - Detran-SP" }, "nome", 10);
  });

  it("retorna null para referência vazia ou sem fonte correspondente", async () => {
    await expect(resolverFonteOficial("   ")).resolves.toBeNull();
    mocks.get.mockRejectedValue(new Error("not found"));
    mocks.filter.mockResolvedValue([]);
    await expect(resolverFonteOficial("fonte inexistente")).resolves.toBeNull();
  });
});
