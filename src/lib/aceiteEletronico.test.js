import { describe, it, expect } from "vitest";
import { conferirIdentidadeContratante, calcularSha256Blob } from "./aceiteEletronico";

const CONTRATO = {
  aluno_nome: "Marina Souza",
  aluno_cpf: "123.456.789-09",
};

describe("conferirIdentidadeContratante", () => {
  it("aceita nome e CPF idênticos aos do snapshot", () => {
    const r = conferirIdentidadeContratante(CONTRATO, { nome: "Marina Souza", cpf: "123.456.789-09" });
    expect(r.ok).toBe(true);
    expect(r.erros).toHaveLength(0);
  });

  it("aceita CPF com pontuação diferente (somente dígitos)", () => {
    const r = conferirIdentidadeContratante(CONTRATO, { nome: "Marina Souza", cpf: "12345678909" });
    expect(r.ok).toBe(true);
  });

  it("recusa CPF que não corresponde ao contratante", () => {
    const r = conferirIdentidadeContratante(CONTRATO, { nome: "Marina Souza", cpf: "987.654.321-00" });
    expect(r.ok).toBe(false);
    expect(r.erros[0]).toMatch(/CPF digitado não corresponde/);
  });

  it("recusa nome diferente, ignorando maiúsculas e acentos", () => {
    const r = conferirIdentidadeContratante(CONTRATO, { nome: "marina souza silva", cpf: "12345678909" });
    expect(r.ok).toBe(false);
    expect(r.erros[0]).toMatch(/nome digitado não corresponde/);
  });

  it("exige preenchimento de nome e CPF", () => {
    const r = conferirIdentidadeContratante(CONTRATO, { nome: "", cpf: "" });
    expect(r.ok).toBe(false);
    expect(r.erros.some((e) => e.includes("nome"))).toBe(true);
    expect(r.erros.some((e) => e.includes("CPF"))).toBe(true);
  });

  it("recusa quando o próprio contrato não tem CPF registrado", () => {
    const r = conferirIdentidadeContratante({ aluno_nome: "Marina Souza", aluno_cpf: "" }, { nome: "Marina Souza", cpf: "12345678909" });
    expect(r.ok).toBe(false);
  });
});

describe("calcularSha256Blob", () => {
  it("devolve o hash SHA-256 em hexadecimal para o PDF final", async () => {
    const blob = new Blob(["conteúdo do pdf"], { type: "application/pdf" });
    const hash = await calcularSha256Blob(blob);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("hash muda quando o conteúdo muda", async () => {
    const h1 = await calcularSha256Blob(new Blob(["a"]));
    const h2 = await calcularSha256Blob(new Blob(["b"]));
    expect(h1).not.toBe(h2);
  });
});