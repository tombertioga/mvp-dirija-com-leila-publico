/**
 * Testes unitários da numeração de matrículas (base44/shared/numeroMatricula.ts).
 * Vive na raiz do projeto (fora de base44/) para poder importar `vitest`,
 * seguindo o padrão de backendFunctions.test.js.
 */

import { describe, it, expect } from "vitest";
import { formatarNumeroMatricula, proximaSequencia, sequenciaDoNumero } from "./base44/shared/numeroMatricula";

describe("formatarNumeroMatricula", () => {
  it("gera número sequencial por ano no formato DCL-AAAA-NNNNNN", () => {
    expect(formatarNumeroMatricula(2026, 1)).toBe("DCL-2026-000001");
    expect(formatarNumeroMatricula(2026, 12345)).toBe("DCL-2026-012345");
  });
});

describe("proximaSequencia", () => {
  it("retoma a maior sequência do ano pedido", () => {
    expect(proximaSequencia(["DCL-2026-000001", "DCL-2026-000007", "DCL-2025-000010"], 2026)).toBe(8);
  });

  it("começa em 1 quando o ano ainda não tem matrículas", () => {
    expect(proximaSequencia(["DCL-2025-000010"], 2026)).toBe(1);
  });

  it("ignora números fora do formato oficial", () => {
    expect(proximaSequencia(["CT-2026-0001", "DCL-26-1", ""], 2026)).toBe(1);
  });
});

describe("sequenciaDoNumero", () => {
  it("extrai a sequência de um número válido", () => {
    expect(sequenciaDoNumero("DCL-2026-000042")).toBe(42);
  });

  it("rejeita números fora do formato", () => {
    expect(sequenciaDoNumero("CT-2026-0001")).toBeNull();
    expect(sequenciaDoNumero("")).toBeNull();
  });
});