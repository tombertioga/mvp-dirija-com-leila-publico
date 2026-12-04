import { describe, it, expect } from "vitest";
import { criarPatchEdicaoContrato, criarPatchPdfOriginal } from "./base44/shared/contratoPendente";

const contrato = {
  id: "ct-1",
  status_contrato: "pendente",
  status_assinatura: "gerado",
  historico_assinatura: [],
};

describe("contrato pendente — edição protegida", () => {
  it("permite somente complementos e registra auditoria derivada do servidor", () => {
    const patch = criarPatchEdicaoContrato(contrato, {
      dias_aulas: "Segunda e quarta",
      observacoes: "Levar documento",
    }, "Admin autenticado", "2026-12-04T12:00:00.000Z");
    expect(patch).toMatchObject({
      dias_aulas: "Segunda e quarta",
      observacoes: "Levar documento",
      pdf_url: "",
      historico_assinatura: [{
        acao: "edicao_antes_envio",
        usuario: "Admin autenticado",
        data_hora: "2026-12-04T12:00:00.000Z",
      }],
    });
  });

  it("preserva a referência e o hash do PDF original invalidado no histórico", () => {
    const patch = criarPatchEdicaoContrato({
      ...contrato,
      pdf_url: "private://contratos/ct-1-antigo.pdf",
      hash_pdf_original: "b".repeat(64),
    }, { observacoes: "Ajuste de horário" }, "Admin");
    expect(patch.pdf_url).toBe("");
    expect(patch.hash_pdf_original).toBe("");
    expect(patch.historico_assinatura[0].detalhe).toContain("private://contratos/ct-1-antigo.pdf");
    expect(patch.historico_assinatura[0].detalhe).toContain("b".repeat(64));
  });

  it("rejeita edição depois do envio", () => {
    expect(() => criarPatchEdicaoContrato({
      ...contrato, status_assinatura: "aguardando_assinatura",
    }, { observacoes: "alteração" }, "Admin")).toThrow(/Somente contratos pendentes/);
  });

  it("rejeita contrato substituído", () => {
    expect(() => criarPatchEdicaoContrato({
      ...contrato, substituido_por_id: "ct-2",
    }, { observacoes: "alteração" }, "Admin")).toThrow(/Somente contratos pendentes/);
  });

  it("rejeita campos comerciais ou desconhecidos enviados pelo cliente", () => {
    expect(() => criarPatchEdicaoContrato(
      contrato, { valor_total: 1 }, "Admin",
    )).toThrow(/campos não permitidos/);
  });

  it("rejeita conteúdo que não seja texto ou ultrapasse o limite", () => {
    expect(() => criarPatchEdicaoContrato(
      contrato, { observacoes: { texto: "x" } }, "Admin",
    )).toThrow(/deve ser texto/);
    expect(() => criarPatchEdicaoContrato(
      contrato, { observacoes: "x".repeat(2001) }, "Admin",
    )).toThrow(/deve ser texto/);
  });
});

describe("contrato pendente — PDF original", () => {
  it("grava somente referência validada e auditoria do servidor", () => {
    const patch = criarPatchPdfOriginal(
      contrato, "private://contratos/ct-1.pdf", "a".repeat(64),
      "Admin autenticado", "2026-12-04T12:00:00.000Z",
    );
    expect(patch.pdf_url).toBe("private://contratos/ct-1.pdf");
    expect(patch.hash_pdf_original).toBe("a".repeat(64));
    expect(patch.historico_assinatura[0].detalhe).toContain("private://contratos/ct-1.pdf");
    expect(patch.historico_assinatura[0]).toMatchObject({
      acao: "pdf_original_anexado",
      usuario: "Admin autenticado",
      data_hora: "2026-12-04T12:00:00.000Z",
    });
  });

  it("rejeita hash inválido", () => {
    expect(() => criarPatchPdfOriginal(
      contrato, "private://contratos/ct-1.pdf", "hash", "Admin",
    )).toThrow(/Hash SHA-256/);
  });

  it("não permite substituir PDF original já anexado", () => {
    expect(() => criarPatchPdfOriginal(
      { ...contrato, pdf_url: "private://contratos/ct-1-original.pdf" },
      "private://contratos/ct-1-novo.pdf", "a".repeat(64), "Admin",
    )).toThrow(/já possui um PDF original anexado/);
  });

  it("não substitui o PDF de contrato já enviado", () => {
    expect(() => criarPatchPdfOriginal({
      ...contrato, status_assinatura: "aguardando_assinatura",
    }, "private://contratos/ct-1.pdf", "a".repeat(64), "Admin"))
      .toThrow(/Somente contratos pendentes/);
  });
});
