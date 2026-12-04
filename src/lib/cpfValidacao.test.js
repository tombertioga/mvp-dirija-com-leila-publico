import { describe, expect, it } from "vitest";
import { cpfValido, formatarCpf, normalizarCpf } from "./cpfValidacao";

describe("normalizarCpf", () => {
  it("remove máscara e não-dígitos", () => {
    expect(normalizarCpf("529.982.247-25")).toBe("52998224725");
  });
});

describe("cpfValido", () => {
  it("aceita CPF válido com ou sem máscara", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224725")).toBe(true);
  });

  it("recusa dígito verificador errado, sequências repetidas e tamanhos inválidos", () => {
    expect(cpfValido("529.982.247-24")).toBe(false);
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cpfValido("")).toBe(false);
  });
});

describe("formatarCpf", () => {
  it("aplica a máscara padrão quando tem 11 dígitos", () => {
    expect(formatarCpf("52998224725")).toBe("529.982.247-25");
  });
});