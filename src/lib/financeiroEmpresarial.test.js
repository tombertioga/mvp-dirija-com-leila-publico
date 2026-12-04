import { describe, it, expect } from "vitest";
import { calcularFinanceiro, classificarCategoria, normalizarPremissas, PREMISSAS_PADRAO } from "./financeiroEmpresarial";

const MES = "2026-11";

const contrato = (over = {}) => ({
  id: "c1",
  matricula_id: "m1",
  aluno_id: "a1",
  valor_total: 1000,
  quantidade_aulas: 10,
  data_contratacao: "2026-11-02",
  status_contrato: "pendente",
  ...over,
});

const aula = (over = {}) => ({
  id: "au1",
  matriculaId: "m1",
  alunoId: "a1",
  date: "2026-11-05",
  status: "concluida",
  ...over,
});

describe("classificarCategoria", () => {
  it("separa custos variáveis, fixos, impostos e retirada", () => {
    expect(classificarCategoria("Combustível")).toBe("variavel");
    expect(classificarCategoria("Manutenção preventiva")).toBe("variavel");
    expect(classificarCategoria("Seguro moto")).toBe("variavel");
    expect(classificarCategoria("Financiamento carro")).toBe("fixa");
    expect(classificarCategoria("INSS")).toBe("fixa");
    expect(classificarCategoria("DAS MEI")).toBe("imposto");
    expect(classificarCategoria("Retirada Leila")).toBe("retirada");
    expect(classificarCategoria("")).toBe("outra");
  });
});

describe("normalizarPremissas", () => {
  it("aplica as premissas acordadas quando o registro está vazio", () => {
    const p = normalizarPremissas(null);
    expect(p.carroValor).toBe(62000);
    expect(p.carroParcela).toBe(1850);
    expect(p.carroParcelasPagas).toBe(3);
    expect(p.motoValor).toBe(21300);
    expect(p.motoParcela).toBe(901);
    expect(p.retiradaMes).toBe(4000);
    expect(p.metaAulasMes).toBe(150);
    expect(p.mesesReserva).toBe(3);
    expect(p).toEqual({ ...PREMISSAS_PADRAO });
  });

  it("não deixa campos vazios virarem NaN", () => {
    const p = normalizarPremissas({ carroValor: "", retiradaMes: "4000" });
    expect(p.carroValor).toBe(62000);
    expect(p.retiradaMes).toBe(4000);
  });
});

describe("calcularFinanceiro", () => {
  const base = {
    mes: MES,
    contratos: [contrato(), contrato({ id: "c2", matricula_id: "m2", aluno_id: "a2", valor_total: 600, quantidade_aulas: 5 })],
    aulas: [aula(), aula({ id: "au2", date: "2026-11-06" }), aula({ id: "au3", matriculaId: "m2", alunoId: "a2", date: "2026-11-07" })],
  };

  it("calcula ticket médio ponderado com descontos embutidos", () => {
    const r = calcularFinanceiro(base);
    // (1000 + 600) / (10 + 5) = 106,67
    expect(r.indicadores.ticketMedio).toBe(106.67);
    expect(r.contratos.valor).toBe(1600);
    expect(r.contratos.aulasContratadas).toBe(15);
  });

  it("reconhece receita pelo valor da aula de cada contrato", () => {
    const r = calcularFinanceiro(base);
    // 2 aulas a 100 + 1 aula a 120 = 320
    expect(r.aulas.realizadas).toBe(3);
    expect(r.receitaReconhecida).toBe(320);
  });

  it("separa receita reconhecida de dinheiro recebido", () => {
    const r = calcularFinanceiro({
      ...base,
      recebimentos: [{ id: "r1", status: "pago", valor: 500, data: "2026-11-04" }],
    });
    expect(r.receitaReconhecida).toBe(320);
    expect(r.dinheiroRecebido).toBe(500);
    expect(r.saldoPeriodo).toBe(500);
  });

  it("monta a DRE com custos variáveis, fixos, retirada e depreciação", () => {
    const r = calcularFinanceiro({
      ...base,
      lancamentos: [
        { id: "l1", type: "despesa", status: "pago", valor: 0, value: 400, category: "Combustível", date: "2026-11-03" },
        { id: "l2", type: "despesa", status: "pago", value: 1850, category: "Financiamento carro", date: "2026-11-04" },
        { id: "l3", type: "despesa", status: "pago", value: 4000, category: "Retirada Leila", date: "2026-11-05" },
      ],
    });
    expect(r.despesas.grupos.variavel.total).toBe(400);
    expect(r.despesas.grupos.fixa.total).toBe(1850);
    expect(r.despesas.retirada).toBe(4000);
    // 320 - 400 - 1850 - 4000
    expect(r.dre.find((linha) => linha.label.includes("Lucro líquido")).valor).toBe(-5930);
    // depreciação: carro 62.000*0,8/96 + moto 21.300*0,8/72
    expect(r.indicadores.depreciacaoMensal).toBe(753.34);
  });

  it("calcula fundo de renovação e reserva de emergência a partir das premissas", () => {
    const r = calcularFinanceiro(base);
    expect(r.indicadores.fundoRenovacao).toBe(941.66);
    expect(r.indicadores.reservaAlvo).toBe(24783);
    expect(r.indicadores.necessidadeMensalCaixa).toBe(9202.66);
  });

  it("não conta abastecimento, manutenção e financiamento duas vezes", () => {
    const r = calcularFinanceiro({
      ...base,
      abastecimentos: [{ id: "ab1", date: "2026-11-02", totalValue: 500 }],
      manutencoes: [{ id: "man1", date: "2026-11-03", valor: 300, statusPagamento: "pago", tipoManutencao: "Preventiva" }],
      pagamentos: [{ id: "pg1", paymentDate: "2026-11-04", amountPaid: 901 }],
    });
    expect(r.despesas.grupos.variavel.total).toBe(800);
    expect(r.despesas.grupos.fixa.total).toBe(901);
    expect(r.dinheiroPago).toBe(1701);
    expect(r.despesas.total).toBe(1701);
  });

  it("lista contas a pagar e a receber pendentes do mês", () => {
    const r = calcularFinanceiro({
      ...base,
      lancamentos: [{ id: "l4", type: "despesa", status: "pendente", value: 200, description: "Seguro", date: "2026-11-20" }],
      previsoes: [{ id: "p1", status: "pendente", valor: 350, dataVencimento: "2026-11-15", alunoNome: "Marina" }],
    });
    expect(r.contas.totalPagar).toBe(200);
    expect(r.contas.totalReceber).toBe(350);
    expect(r.contas.aPagar[0].descricao).toBe("Seguro");
  });

  it("compara metas e monta série de 6 meses", () => {
    const r = calcularFinanceiro(base);
    const receita = r.metas.find((m) => m.key === "receita");
    expect(receita.meta).toBe(16500);
    expect(receita.realizado).toBe(320);
    expect(receita.percentual).toBe(2);
    expect(r.serie).toHaveLength(6);
    expect(r.serie[5].mes).toBe(MES);
  });

  it("ignora contratos cancelados no ticket médio", () => {
    const r = calcularFinanceiro({
      ...base,
      contratos: [...base.contratos, contrato({ id: "c3", valor_total: 9000, quantidade_aulas: 1, status_contrato: "cancelado" })],
    });
    expect(r.indicadores.ticketMedio).toBe(106.67);
  });
});