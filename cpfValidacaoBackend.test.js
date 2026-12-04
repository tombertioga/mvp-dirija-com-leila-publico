/**
 * Testes unitários da validação de CPF usada no backend (base44/shared/cpfValidacao.ts).
 * Vive na raiz do projeto (fora de base44/) para poder importar `vitest`,
 * seguindo o padrão de backendFunctions.test.js.
 */

import { describe, it, expect } from "vitest";
import { cpfValido, formatarCpf, normalizarCpf } from "./base44/shared/cpfValidacao";

describe("normalizarCpf", () => {
  it("remove máscara e não-dígitos", () => {
    expect(normalizarCpf("529.982.247-25")).toBe("52998224725");
    expect(normalizarCpf("(13) 99999")).toBe("1399999");
  });
});

describe("cpfValido", () => {
  it("aceita CPF válido com ou sem máscara", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224725")).toBe(true);
  });

  it("recusa CPF com dígito verificador errado", () => {
    expect(cpfValido("529.982.247-24")).toBe(false);
  });

  it("recusa sequências repetidas e tamanhos inválidos", () => {
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cpfValido("1234567890")).toBe(false);
    expect(cpfValido("")).toBe(false);
  });
});

describe("formatarCpf", () => {
  it("aplica a máscara padrão quando tem 11 dígitos", () => {
    expect(formatarCpf("52998224725")).toBe("529.982.247-25");
  });

  it("mantém valores fora do padrão como estão", () => {
    expect(formatarCpf("123")).toBe("123");
  });
});