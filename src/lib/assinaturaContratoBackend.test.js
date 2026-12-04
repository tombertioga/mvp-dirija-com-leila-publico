import { describe, expect, it } from "vitest";
import { transicaoAssinatura } from "../../base44/functions/gerenciarAssinaturaContrato/shared/assinaturaContrato.ts";

const contrato = {
  id: "contrato-hml-001",
  aluno_nome: "Aluno Homologação 001",
  aluno_cpf: "000.000.000-00",
  status_contrato: "pendente",
  status_assinatura: "aguardando_assinatura",
  pdf_url: "private://contrato-original.pdf",
  historico_assinatura: [],
};

const dadosPdf = {
  file_uri: "private://contrato-assinado-hml.pdf",
  hash: "a".repeat(64),
};

describe("transicaoAssinatura — integridade do estado", () => {
  it("mantém contrato pendente quando o PDF assinado é apenas recebido", () => {
    const { patch } = transicaoAssinatura(contrato, "anexar_pdf", dadosPdf, "Admin Homologação", "2026-12-04T12:00:00.000Z");

    expect(patch.status_assinatura).toBe("assinado_recebido");
    expect(patch.status_contrato).toBe("pendente");
    expect(patch.data_assinatura).toBe("");
    expect(patch.modo_assinatura).toBe("assinatura_externa");
    expect(patch.recebido_assinatura_em).toBe("2026-12-04");
    expect(patch.historico_assinatura.at(-1).detalhe).toContain("conferido no servidor");
  });

  it("mantém aceite eletrônico assistido pendente até a confirmação final", () => {
    const { patch } = transicaoAssinatura(
      { ...contrato, status_assinatura: "gerado" },
      "aceite_eletronico",
      { ...dadosPdf, nome: "Aluno Homologação 001", cpf: "000.000.000-00" },
      "Admin Homologação",
      "2026-12-04T12:00:00.000Z",
    );

    expect(patch.status_assinatura).toBe("assinado_recebido");
    expect(patch.status_contrato).toBe("pendente");
    expect(patch.data_assinatura).toBe("");
    expect(patch.modo_assinatura).toBe("aceite_eletronico");
  });

  it("só marca o contrato como assinado depois da confirmação explícita", () => {
    const { patch } = transicaoAssinatura(
      { ...contrato, status_assinatura: "assinado_recebido", pdf_assinado_url: dadosPdf.file_uri },
      "validar",
      {},
      "Admin Homologação",
      "2026-12-04T12:30:00.000Z",
    );

    expect(patch.status_assinatura).toBe("assinatura_validada");
    expect(patch.status_contrato).toBe("assinado");
    expect(patch.data_assinatura).toBe("2026-12-04");
    expect(patch.validado_por).toBe("Admin Homologação");
  });

  it("não mantém data de assinatura quando a conferência reprova o PDF", () => {
    const { patch } = transicaoAssinatura(
      { ...contrato, status_assinatura: "assinado_recebido", pdf_assinado_url: dadosPdf.file_uri, data_assinatura: "2026-12-03" },
      "invalidar",
      {},
      "Admin Homologação",
      "2026-12-04T12:30:00.000Z",
    );

    expect(patch.status_assinatura).toBe("assinatura_invalida");
    expect(patch.status_contrato).toBe("pendente");
    expect(patch.data_assinatura).toBe("");
  });
});
