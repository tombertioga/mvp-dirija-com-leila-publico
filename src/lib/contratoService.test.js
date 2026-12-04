import { beforeEach, describe, expect, it, vi } from "vitest";

const { invoke, uploadPrivateFile, createFileSignedUrl, gerarPdfContrato } = vi.hoisted(() => ({
  invoke: vi.fn(),
  uploadPrivateFile: vi.fn(),
  createFileSignedUrl: vi.fn(),
  gerarPdfContrato: vi.fn(),
}));
vi.mock("@/api/base44Client", () => ({
  base44: {
    functions: { invoke },
    integrations: { Core: { UploadPrivateFile: uploadPrivateFile, CreateFileSignedUrl: createFileSignedUrl } },
  },
}));

vi.mock("./contratoPdf", () => ({ gerarPdfContrato }));

import { salvarEdicaoContratoPendente, anexarPdfContrato } from "./contratoService";

const PENDENTE = {
  id: "contrato-1",
  status_contrato: "pendente",
  status_assinatura: "gerado",
  versao: 1,
  historico_assinatura: [],
};

beforeEach(() => {
  invoke.mockReset();
  uploadPrivateFile.mockReset();
  createFileSignedUrl.mockReset();
  gerarPdfContrato.mockReset();
  invoke.mockImplementation(async (name, payload) => {
    if (name !== "gerenciarContratoPendente") throw new Error("Endpoint inesperado");
    return { data: { ok: true, contrato: { ...PENDENTE, ...payload.dados, id: payload.contratoId } } };
  });
});

describe("anexarPdfContrato", () => {
  it("reutiliza o PDF original já anexado sem matrícula sem gerar ou enviar outro arquivo", async () => {
    const existente = { ...PENDENTE, pdf_url: "private://contrato-original.pdf" };
    await expect(anexarPdfContrato(existente)).resolves.toBe(existente);
    expect(invoke).not.toHaveBeenCalled();
    expect(uploadPrivateFile).not.toHaveBeenCalled();
    expect(gerarPdfContrato).not.toHaveBeenCalled();
  });

  it("sincroniza o snapshot pendente antes de reutilizar o PDF existente", async () => {
    const existente = { ...PENDENTE, matricula_id: "mat-1", pdf_url: "private://contrato-original.pdf" };
    const atualizado = { ...existente, data_emissao: "2026-12-04" };
    invoke.mockResolvedValueOnce({ data: { contrato: atualizado } });
    await expect(anexarPdfContrato(existente)).resolves.toBe(atualizado);
    expect(invoke).toHaveBeenCalledWith("gerarContratoAluno", { matriculaId: "mat-1" });
    expect(uploadPrivateFile).not.toHaveBeenCalled();
    expect(gerarPdfContrato).not.toHaveBeenCalled();
  });

  it("gera e anexa um novo PDF quando o backend invalida o arquivo de snapshot antigo", async () => {
    const existente = { ...PENDENTE, matricula_id: "mat-1", pdf_url: "private://antigo.pdf", hash_pdf_original: "hash-antigo" };
    const sincronizado = { ...existente, data_emissao: "2026-12-04", pdf_url: "", hash_pdf_original: "" };
    const atualizado = { ...sincronizado, pdf_url: "private://novo.pdf", hash_pdf_original: "hash-novo" };
    invoke.mockImplementation(async (name, payload) => {
      if (name === "gerarContratoAluno") return { data: { contrato: sincronizado } };
      if (name === "gerenciarContratoPendente" && payload.acao === "anexar_pdf_original") {
        return { data: { contrato: atualizado } };
      }
      throw new Error(`Endpoint inesperado: ${name}`);
    });
    gerarPdfContrato.mockResolvedValue({
      output: () => new Blob(["%PDF-1.7\\nconteudo de teste"], { type: "application/pdf" }),
    });
    uploadPrivateFile.mockResolvedValue({ file_uri: "private://novo.pdf" });

    const resultado = await anexarPdfContrato(existente);

    expect(resultado).toMatchObject({ pdf_url: "private://novo.pdf", hash_pdf_original: "hash-novo" });
    expect(gerarPdfContrato).toHaveBeenCalledWith(sincronizado);
    expect(uploadPrivateFile).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledTimes(2);
  });
});

describe("salvarEdicaoContratoPendente", () => {
  it("encaminha somente complementos ao endpoint administrativo do backend", async () => {
    const atualizado = await salvarEdicaoContratoPendente(PENDENTE, {
      valor_total: 500, valor_desconto: 100, valor_entrada: 200,
      forma_pagamento: "pix", condicao_pagamento: "integral",
      quantidade_aulas: 20, modalidade: "MOTO", plano_nome: "Pacote alterado",
      dias_aulas: "Segunda-feira", observacoes: "Cláusula específica",
    });
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenCalledWith("gerenciarContratoPendente", {
      contratoId: "contrato-1",
      acao: "editar_complementos",
      dados: { dias_aulas: "Segunda-feira", observacoes: "Cláusula específica" },
    });
    expect(atualizado.dias_aulas).toBe("Segunda-feira");
    expect(atualizado.observacoes).toBe("Cláusula específica");
  });

  it("bloqueia localmente edição de contrato enviado, assinado ou substituído", async () => {
    await expect(salvarEdicaoContratoPendente(
      { ...PENDENTE, status_assinatura: "assinado_recebido" }, { observacoes: "x" },
    )).rejects.toThrow(/já foi enviado, assinado ou substituído/i);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("propaga a rejeição do backend sem simular sucesso", async () => {
    invoke.mockRejectedValueOnce({
      response: { data: { error: "Somente contratos pendentes ainda não enviados podem ser alterados." } },
    });
    await expect(salvarEdicaoContratoPendente(PENDENTE, { observacoes: "x" }))
      .rejects.toThrow(/Somente contratos pendentes/);
  });

  it("falha quando o backend não confirma o contrato", async () => {
    invoke.mockResolvedValueOnce({ data: { ok: true } });
    await expect(salvarEdicaoContratoPendente(PENDENTE, { observacoes: "x" }))
      .rejects.toThrow(/não confirmou a edição/);
  });
});
