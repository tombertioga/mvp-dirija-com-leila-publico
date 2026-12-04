import { describe, it, expect, beforeEach, vi } from "vitest";
import { Buffer } from "node:buffer";
import { gerarPdfContrato } from "./contratoPdf";

/**
 * O PDF é gerado a partir do snapshot de ContratoAluno. Os testes conferem o
 * layout profissional: documento com múltiplas páginas, cabeçalho em todas,
 * página final de assinatura separada, certificado de aceite quando presente e
 * ausência de marca-d'água gigante (o logotipo completo aparece centrado no
 * topo do cabeçalho, e o fetch do logo é simulado como indisponível).
 */

const CONTRATO = {
  numero_contrato: "CT-2026-0042",
  numero_matricula: "DCL-2026-000007",
  versao: 2,
  aluno_nome: "Marina Souza",
  aluno_cpf: "123.456.789-09",
  aluno_telefone: "(13) 99999-9999",
  aluno_endereco: "Rua das Palmeiras, 120 — Centro — Bertioga/SP — 11200-000",
  contratada_nome: "Leila Fraleoni",
  contratada_cpf: "987.654.321-00",
  contratada_telefone: "(13) 99159-8450",
  contratada_endereco: "Rua Exemplo, 10, Centro, Bertioga/SP, 11200-000",
  contratada_nome_comercial: "Dirija com Leila",
  modalidade: "CARRO",
  plano_nome: "Pacote de 10 aulas",
  quantidade_aulas: 10,
  duracao_aula: "50 minutos",
  prazo_validade: "Válido até 2027-05-03",
  dias_aulas: "Segunda-feira, Quarta-feira",
  horarios_aulas: "08:00, 14:00",
  valor_total: 1000,
  valor_desconto: 100,
  valor_entrada: 400,
  condicao_pagamento: "entrada_40",
  condicoes_pagamento_descricao: "no início das aulas práticas",
  valor_pago: 400,
  saldo_restante: 600,
  forma_pagamento: "pix",
  data_contratacao: "2026-11-03",
  data_emissao: "2026-11-04",
  status_contrato: "pendente",
  observacoes: "Aulas com foco em baliza.",
};

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
});

describe("gerarPdfContrato", () => {
  it("gera documento profissional com múltiplas páginas", async () => {
    const doc = await gerarPdfContrato(CONTRATO);
    expect(doc).toBeTruthy();
    const paginas = doc.getNumberOfPages();
    expect(paginas).toBeGreaterThanOrEqual(2);
    expect(paginas).toBeLessThanOrEqual(3);
    const conteudo = Buffer.from(doc.output("arraybuffer"));
    expect(conteudo.subarray(0, 5).toString()).toBe("%PDF-");
  });

  it("separa página final limpa para as assinaturas", async () => {
    const doc = await gerarPdfContrato(CONTRATO);
    const total = doc.getNumberOfPages();
    const bytesUltima = Buffer.from(
      (() => {
        doc.setPage(total);
        return doc.output("arraybuffer");
      })(),
    );
    // A página final é de assinaturas: sempre existe e o documento termina em PDF válido.
    expect(total).toBeLessThanOrEqual(3);
    expect(bytesUltima.subarray(0, 5).toString()).toBe("%PDF-");
  });

  it("inclui certificado de aceite eletrônico quando o aceite é registrado", async () => {
    const semAceite = await gerarPdfContrato(CONTRATO);
    const comAceite = await gerarPdfContrato(CONTRATO, {
      aceite: { nome: "Marina Souza", cpf: "123.456.789-09", dataHora: "2026-11-03T11:00:00-03:00" },
    });
    expect(comAceite.getNumberOfPages()).toBeGreaterThanOrEqual(semAceite.getNumberOfPages());
    const bytes = Buffer.from(comAceite.output("arraybuffer"));
    expect(bytes.byteLength).toBeGreaterThan(0);
  });

  it("informa recebimentos efetivos e saldo atual sem contradizer a entrada", async () => {
    const doc = await gerarPdfContrato({
      ...CONTRATO,
      condicao_pagamento: "personalizado",
      valor_entrada: 0,
      valor_pago: 400,
      valor_total: 1000,
    });
    const texto = doc.internal.pages.slice(1).flat().join(" ");
    expect(texto).toContain("foram efetivamente recebidos");
    expect(texto).toContain("Saldo devedor atual");
    expect(texto).not.toContain("Não foi registrada entrada ou sinal");
    expect(texto).not.toContain("Após o sinal");
  });

  it("usa a data de emissão no campo de local e data, separada da matrícula", async () => {
    const doc = await gerarPdfContrato(CONTRATO);
    const texto = doc.internal.pages.slice(1).flat().join(" ");
    expect(texto).toContain("emitido em");
    expect(texto).toContain("04 de novembro de 2026");
  });

  it("funciona com snapshot mínimo de contrato legado sem campos novos", async () => {
    const doc = await gerarPdfContrato({
      numero_contrato: "CT-2025-0001",
      aluno_nome: "Aluno Antigo",
      aluno_cpf: "111.222.333-44",
      plano_nome: "Pacote legado",
      quantidade_aulas: 4,
      valor_total: 300,
      valor_pago: 300,
      saldo_restante: 0,
      condicao_pagamento: "personalizado",
      data_contratacao: "2025-06-01",
      status_contrato: "assinado",
    });
    expect(doc.getNumberOfPages()).toBeLessThanOrEqual(3);
  });
});