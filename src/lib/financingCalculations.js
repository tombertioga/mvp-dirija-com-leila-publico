/**
 * Cálculos puros do painel de financiamento.
 * Extraídos de FinancingPanel.jsx para permitir testes automatizados.
 *
 * Regra de totais sob duplicidade:
 * - paidCount e progress sempre usam parcelas únicas (nunca inflados).
 * - totalPaid, totalRemaining e totalSavings retornam null quando
 *   há duplicidade, pois o valor correto não pode ser determinado
 *   sem reconciliação manual. A interface deve exibir "Requer reconciliação".
 */

export function addMonthsClamped(dateStr, months) {
  if (typeof dateStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !Number.isInteger(months)) {
    return null;
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const targetMonthIndex = month - 1 + months;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDay = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  return new Date(targetYear, normalizedMonth, Math.min(day, lastDay));
}

function isValidPaymentDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function calcFinancingTotals(vehiclePayments, totalInstallments, installmentValue) {
  const total = Number(totalInstallments);
  const value = Number(installmentValue);
  const validContract = Number.isInteger(total) && total > 0 && Number.isFinite(value) && value > 0;
  const validPaymentRecords = vehiclePayments.filter((p) => {
    const installment = Number(p.installmentNumber);
    const amount = Number(p.amountPaid);
    return (
      Number.isInteger(installment) &&
      installment >= 1 &&
      validContract &&
      installment <= total &&
      Number.isFinite(amount) &&
      amount > 0 &&
      isValidPaymentDate(p.paymentDate)
    );
  });
  const validPaymentNumbers = validPaymentRecords.map((p) => Number(p.installmentNumber));
  const uniqueValidNumbers = [...new Set(validPaymentNumbers)];
  const hasDuplicates = uniqueValidNumbers.length < validPaymentNumbers.length;
  const hasInvalidPayments = validPaymentRecords.length !== vehiclePayments.length;

  // Só pagamentos válidos e dentro do contrato contam para o progresso.
  const validPaidNumbers = uniqueValidNumbers;
  const paidCount = validPaidNumbers.length;
  const remaining = validContract ? total - paidCount : null;
  const rawTotalPaid = vehiclePayments.reduce((sum, p) => {
    const amount = Number(p.amountPaid);
    return sum + (Number.isFinite(amount) && amount > 0 ? amount : 0);
  }, 0);
  const totalFinanced = validContract ? total * value : null;
  const progress = validContract ? (paidCount / total) * 100 : 0;
  const isComplete = validContract && paidCount === total;
  const requiresReconciliation = hasDuplicates || hasInvalidPayments || !validContract;

  // Não exibir totais financeiros como confiáveis quando há registros inválidos
  // ou duplicados que exigem revisão manual.
  const totalPaid = requiresReconciliation ? null : rawTotalPaid;
  const totalRemaining = requiresReconciliation ? null : totalFinanced - rawTotalPaid;
  const totalSavings = requiresReconciliation
    ? null
    : vehiclePayments.reduce((sum, p) => {
        const paidAmount = Number(p.amountPaid);
        if (paidAmount > value) return sum - (paidAmount - value);
        return sum;
      }, 0);

  let nextInstallmentNumber = null;
  if (validContract && !isComplete) {
    const paidSet = new Set(validPaidNumbers);
    for (let n = 1; n <= total; n += 1) {
      if (!paidSet.has(n)) {
        nextInstallmentNumber = n;
        break;
      }
    }
  }

  return {
    paidCount,
    remaining,
    totalPaid,
    totalFinanced,
    totalRemaining,
    progress,
    isComplete,
    hasDuplicates,
    hasInvalidPayments,
    requiresReconciliation,
    nextInstallmentNumber,
    totalSavings,
  };
}

export function perPaymentDifference(installmentValue, amountPaid) {
  return installmentValue - (Number(amountPaid) || 0);
}