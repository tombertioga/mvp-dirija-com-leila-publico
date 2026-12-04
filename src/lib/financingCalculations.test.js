import { describe, it, expect } from "vitest";
import { addMonthsClamped, calcFinancingTotals, perPaymentDifference } from "./financingCalculations";

const TOTAL = 48;
const VALUE = 1882.90;

describe("calcFinancingTotals — sem duplicidade", () => {
  it("parcela paga integralmente no vencimento", () => {
    const r = calcFinancingTotals(
      [{ installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-15" }],
      TOTAL,
      VALUE
    );
    expect(r.paidCount).toBe(1);
    expect(r.totalPaid).toBeCloseTo(VALUE);
    expect(r.totalSavings).toBe(0);
    expect(r.hasDuplicates).toBe(false);
    expect(r.isComplete).toBe(false);
    expect(r.progress).toBeCloseTo(100 / 48);
  });

  it("parcela paga integralmente antecipadamente", () => {
    const r = calcFinancingTotals(
      [{ installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-10" }],
      TOTAL,
      VALUE
    );
    expect(r.totalSavings).toBe(0);
    expect(r.paidCount).toBe(1);
  });

  it("pagamento parcial antecipado NÃO conta como economia", () => {
    const r = calcFinancingTotals(
      [{ installmentNumber: 1, amountPaid: 1500, paymentDate: "2025-01-10" }],
      TOTAL,
      VALUE
    );
    expect(r.totalSavings).toBe(0);
    expect(perPaymentDifference(VALUE, 1500)).toBeCloseTo(382.90);
  });

  it("pagamento parcial após o vencimento", () => {
    const r = calcFinancingTotals(
      [{ installmentNumber: 1, amountPaid: 1500, paymentDate: "2025-02-20" }],
      TOTAL,
      VALUE
    );
    expect(r.totalSavings).toBe(0);
    expect(r.totalPaid).toBe(1500);
  });

  it("pagamento superior ao valor previsto", () => {
    const r = calcFinancingTotals(
      [{ installmentNumber: 1, amountPaid: 2000, paymentDate: "2025-01-15" }],
      TOTAL,
      VALUE
    );
    expect(r.totalSavings).toBeCloseTo(-(2000 - VALUE));
    expect(perPaymentDifference(VALUE, 2000)).toBeCloseTo(-(2000 - VALUE));
  });

  it("múltiplos pagamentos sem duplicidade", () => {
    const r = calcFinancingTotals(
      [
        { installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-15" },
        { installmentNumber: 2, amountPaid: 1900, paymentDate: "2025-02-10" },
        { installmentNumber: 3, amountPaid: 1800, paymentDate: "2025-03-20" },
      ],
      TOTAL,
      VALUE
    );
    expect(r.paidCount).toBe(3);
    expect(r.hasDuplicates).toBe(false);
    expect(r.totalPaid).toBeCloseTo(VALUE + 1900 + 1800);
    expect(r.totalSavings).toBeCloseTo(-(1900 - VALUE));
  });

  it("financiamento quitado sem duplicidade", () => {
    const payments = Array.from({ length: TOTAL }, (_, i) => ({
      installmentNumber: i + 1,
      amountPaid: VALUE,
      paymentDate: "2025-01-15",
    }));
    const r = calcFinancingTotals(payments, TOTAL, VALUE);
    expect(r.isComplete).toBe(true);
    expect(r.paidCount).toBe(TOTAL);
    expect(r.progress).toBeCloseTo(100);
    expect(r.totalPaid).toBeCloseTo(TOTAL * VALUE);
    expect(r.totalRemaining).toBeCloseTo(0);
    expect(r.hasDuplicates).toBe(false);
  });
});

describe("calcFinancingTotals — com duplicidade", () => {
  it("duplicidade exata: mesma parcela, mesmo valor", () => {
    const r = calcFinancingTotals(
      [
        { installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-15" },
        { installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-15" },
      ],
      TOTAL,
      VALUE
    );
    expect(r.hasDuplicates).toBe(true);
    expect(r.paidCount).toBe(1);
    expect(r.totalPaid).toBeNull();
    expect(r.totalRemaining).toBeNull();
    expect(r.totalSavings).toBeNull();
  });

  it("duplicidade divergente: mesma parcela, valores diferentes", () => {
    const r = calcFinancingTotals(
      [
        { installmentNumber: 1, amountPaid: 1500, paymentDate: "2025-01-15" },
        { installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-20" },
      ],
      TOTAL,
      VALUE
    );
    expect(r.hasDuplicates).toBe(true);
    expect(r.paidCount).toBe(1);
    expect(r.totalPaid).toBeNull();
    expect(r.totalRemaining).toBeNull();
    expect(r.totalSavings).toBeNull();
  });

  it("duplicidade mista: parcela duplicada + parcelas únicas", () => {
    const r = calcFinancingTotals(
      [
        { installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-15" },
        { installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-16" },
        { installmentNumber: 2, amountPaid: VALUE, paymentDate: "2025-02-15" },
        { installmentNumber: 3, amountPaid: VALUE, paymentDate: "2025-03-15" },
      ],
      TOTAL,
      VALUE
    );
    expect(r.hasDuplicates).toBe(true);
    expect(r.paidCount).toBe(3);
    expect(r.totalPaid).toBeNull();
    expect(r.totalRemaining).toBeNull();
    expect(r.totalSavings).toBeNull();
  });

  it("progresso e paidCount permanecem confiáveis sob duplicidade", () => {
    const r = calcFinancingTotals(
      [
        { installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-15" },
        { installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-15" },
        { installmentNumber: 2, amountPaid: VALUE, paymentDate: "2025-02-15" },
      ],
      TOTAL,
      VALUE
    );
    expect(r.paidCount).toBe(2);
    expect(r.progress).toBeCloseTo((2 / TOTAL) * 100);
  });
});

describe("addMonthsClamped", () => {
  it("limita dia 31 ao último dia de fevereiro sem avançar para março", () => {
    expect(addMonthsClamped("2025-01-31", 1).toISOString().slice(0, 10)).toBe("2025-02-28");
  });

  it("preserva o dia original quando o mês de destino o comporta", () => {
    expect(addMonthsClamped("2025-01-31", 2).toISOString().slice(0, 10)).toBe("2025-03-31");
  });
});

describe("integridade e vencimento da próxima parcela", () => {
  it("não conta parcela fora do contrato como paga e exige reconciliação", () => {
    const r = calcFinancingTotals(
      [{ installmentNumber: 99, amountPaid: VALUE, paymentDate: "2025-01-15" }],
      TOTAL,
      VALUE
    );
    expect(r.paidCount).toBe(0);
    expect(r.nextInstallmentNumber).toBe(1);
    expect(r.hasInvalidPayments).toBe(true);
    expect(r.requiresReconciliation).toBe(true);
    expect(r.totalPaid).toBeNull();
    expect(r.totalRemaining).toBeNull();
  });

  it("usa a primeira parcela em aberto, não a contagem de pagamentos", () => {
    const r = calcFinancingTotals(
      [
        { installmentNumber: 1, amountPaid: VALUE, paymentDate: "2025-01-15" },
        { installmentNumber: 3, amountPaid: VALUE, paymentDate: "2025-03-15" },
      ],
      TOTAL,
      VALUE
    );
    expect(r.paidCount).toBe(2);
    expect(r.nextInstallmentNumber).toBe(2);
  });

  it("não conta registros com data ou valor inválido como parcelas pagas", () => {
    const r = calcFinancingTotals(
      [{ installmentNumber: 1, amountPaid: 0, paymentDate: "2025-02-30" }],
      TOTAL,
      VALUE
    );
    expect(r.paidCount).toBe(0);
    expect(r.nextInstallmentNumber).toBe(1);
    expect(r.hasInvalidPayments).toBe(true);
    expect(r.totalPaid).toBeNull();
  });
});

describe("perPaymentDifference", () => {
  it("retorna valor positivo quando pago menos que a parcela", () => {
    expect(perPaymentDifference(VALUE, 1500)).toBeCloseTo(382.90);
  });

  it("retorna zero quando pago exatamente o valor", () => {
    expect(perPaymentDifference(VALUE, VALUE)).toBe(0);
  });

  it("retorna valor negativo quando pago mais que a parcela", () => {
    expect(perPaymentDifference(VALUE, 2000)).toBeCloseTo(-(2000 - VALUE));
  });

  it("trata amountPaid indefinido ou nulo", () => {
    expect(perPaymentDifference(VALUE, undefined)).toBe(VALUE);
    expect(perPaymentDifference(VALUE, null)).toBe(VALUE);
  });
});