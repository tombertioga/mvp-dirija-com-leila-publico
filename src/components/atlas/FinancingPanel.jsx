import { useState } from "react";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { base44 } from "@/api/base44Client";
import { Trash2, Plus, Pencil } from "lucide-react";
import PaymentForm from "./PaymentForm";
import FinancingTermsForm from "./FinancingTermsForm";
import { addMonthsClamped, calcFinancingTotals, perPaymentDifference } from "@/lib/financingCalculations";

function fmtDate(d) {
  if (typeof d === "string") d = new Date(d + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtBRL(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function FinancingPanel({ veiculos = [], onVehicleUpdated }) {
  const { items: payments, loading: paymentsLoading, error: paymentsError, remove: removePayment, reload: reloadPayments } = useEntityCollection(
    "PagamentoFinanciamento",
    { sort: "-paymentDate", limit: 500, cursorPagination: true }
  );
  const [formOpen, setFormOpen] = useState(false);
  const [activeVehicle, setActiveVehicle] = useState(null);
  const [editingPayment, setEditingPayment] = useState(null);
  const [termsOpen, setTermsOpen] = useState(false);
  const [termsVehicle, setTermsVehicle] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const withFin = veiculos.filter(
    (v) => v.finTotalInstallments && v.finInstallmentValue && v.finStartDate
  );

  if (withFin.length === 0) return null;

  // Sem todas as páginas de pagamentos, não apresentar totais parciais como confiáveis.
  if (paymentsLoading) {
    return (
      <div role="status" className="rounded-xl border border-border bg-card p-5 text-body-sm text-muted-foreground">
        Carregando histórico completo de pagamentos...
      </div>
    );
  }

  if (paymentsError) {
    return (
      <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-body-sm text-destructive">
        Não foi possível carregar todo o histórico de pagamentos. Os totais de financiamento foram ocultados para evitar informações incompletas. Tente recarregar a seção.
        <button
          type="button"
          onClick={() => reloadPayments()}
          className="ml-2 underline underline-offset-2"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const openForm = (v, payment = null) => {
    setActiveVehicle(v);
    setEditingPayment(payment);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingPayment(null);
  };

  const openTerms = (v) => {
    setTermsVehicle(v);
    setTermsOpen(true);
  };

  const handleSaveTerms = async (data) => {
    if (!termsVehicle) return;
    await base44.entities.Veiculo.update(termsVehicle.id, data);
    await onVehicleUpdated?.();
    setTermsOpen(false);
  };

  const handleSave = async (data) => {
    try {
      if (editingPayment) {
        await base44.entities.PagamentoFinanciamento.update(editingPayment.id, {
          installmentNumber: data.installmentNumber,
          paymentDate: data.paymentDate,
          bank: data.bank ?? "",
          amountPaid: data.amountPaid,
          notes: data.notes ?? "",
        });
      } else {
        await base44.functions.invoke("registerPayment", data);
      }
      await reloadPayments();
      closeForm();
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message;
      throw new Error(
        msg || (editingPayment ? "Não foi possível atualizar o pagamento." : "Não foi possível registrar o pagamento.")
      );
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Excluir este pagamento?")) return;
    setDeleteError("");
    try {
      await removePayment(id);
    } catch {
      setDeleteError("Não foi possível excluir o pagamento. O histórico pode não ter sido alterado; atualize a seção e confira o registro antes de tentar novamente.");
    }
  };

  return (
    <div className="space-y-4">
      {deleteError && (
        <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-body-sm text-destructive">
          {deleteError}
          <button type="button" onClick={() => reloadPayments()} className="ml-2 underline underline-offset-2">
            Recarregar histórico
          </button>
        </div>
      )}
      {withFin.map((v) => {
        const total = v.finTotalInstallments;
        const value = v.finInstallmentValue;
        const vehiclePayments = payments.filter((p) => p.veiculoId === v.id);
        const {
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
        } = calcFinancingTotals(vehiclePayments, total, value);
        const nextDate = nextInstallmentNumber
          ? addMonthsClamped(v.finStartDate, nextInstallmentNumber - 1)
          : null;

        return (
          <div key={v.id} className="rounded-2xl border border-border bg-card p-5 lg:p-6">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-overline font-medium uppercase tracking-[0.18em] text-petrol-700/70">
                  Financiamento
                </p>
                <h2 className="mt-1 font-heading text-h5 font-semibold text-petrol-700">{v.model}</h2>
                {v.plate && (
                  <p className="text-caption text-muted-foreground">Placa {v.plate}</p>
                )}
                <button
                  type="button"
                  onClick={() => openTerms(v)}
                  className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-caption font-medium text-petrol-700 transition-colors hover:bg-surface focus-ring"
                >
                  <Pencil className="h-3.5 w-3.5" /> Editar financiamento
                </button>
              </div>
              {requiresReconciliation ? (
                <span className="shrink-0 rounded-full bg-destructive/10 px-3 py-1 text-caption font-semibold text-destructive">
                  Requer revisão
                </span>
              ) : !isComplete ? (
                <span className="shrink-0 rounded-full bg-warning/10 px-3 py-1 text-caption font-semibold text-warning">
                  {remaining} parcela{remaining !== 1 ? "s" : ""} restante{remaining !== 1 ? "s" : ""}
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-success/10 px-3 py-1 text-caption font-semibold text-success">
                  Quitado
                </span>
              )}
            </div>

            {requiresReconciliation && (
              <div className="mt-4 rounded-lg bg-warning/10 px-4 py-3 text-body-sm text-warning">
                {hasDuplicates && hasInvalidPayments
                  ? "Pagamentos duplicados e registros inválidos detectados. Revise o histórico antes de confiar nos totais."
                  : hasDuplicates
                    ? "Pagamentos duplicados detectados. Revise o histórico antes de confiar nos totais."
                    : "Há pagamentos com parcela, data ou valor inválido. Revise os registros antes de confiar nos totais."}
              </div>
            )}

            {/* Progress bar */}
            <div className="mt-5">
              <div className="flex items-center justify-between text-caption text-muted-foreground">
                <span>
                  {paidCount} de {total} parcelas pagas
                </span>
                <span className="font-semibold text-petrol-700">{progress.toFixed(0)}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full rounded-full bg-petrol-700 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Stats */}
            <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div>
                <p className="text-caption text-muted-foreground">Valor da parcela</p>
                <p className="mt-1 font-heading text-body font-semibold text-petrol-700">
                  {fmtBRL(value)}
                </p>
              </div>
              <div>
                <p className="text-caption text-muted-foreground">
                  {isComplete ? "Último vencimento" : "Próximo vencimento"}
                </p>
                <p className="mt-1 font-heading text-body font-semibold text-petrol-700">
                  {isComplete || !nextDate ? "—" : fmtDate(nextDate)}
                </p>
              </div>
              <div>
                <p className="text-caption text-muted-foreground">Total pago</p>
                <p className={`mt-1 font-heading text-body font-semibold ${totalPaid === null ? "text-destructive" : "text-success"}`}>
                  {totalPaid === null ? "Requer reconciliação" : fmtBRL(totalPaid)}
                </p>
              </div>
              <div>
                <p className="text-caption text-muted-foreground">
                  {totalSavings === null ? "Diferença de pagamento" : totalSavings < 0 ? "Valor extra pago" : "Diferença de pagamento"}
                </p>
                <p
                  className={`mt-1 font-heading text-body font-semibold ${
                    totalSavings === null ? "text-destructive" : totalSavings < 0 ? "text-warning" : "text-muted-foreground"
                  }`}
                >
                  {totalSavings === null ? "Requer reconciliação" : totalSavings !== 0 ? fmtBRL(Math.abs(totalSavings)) : "—"}
                </p>
              </div>
            </div>

            {/* Payment history */}
            {vehiclePayments.length > 0 && (
              <div className="mt-5">
                <h3 className="mb-2 text-caption font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  Pagamentos registrados
                </h3>
                <ul className="divide-y divide-border">
                  {vehiclePayments.map((p) => {
                    const difference = perPaymentDifference(value, p.amountPaid);
                    return (
                      <li
                        key={p.id}
                        className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3"
                      >
                        <span className="min-w-[70px] text-body-sm font-medium text-petrol-700">
                          Parc. {p.installmentNumber}
                        </span>
                        <span className="min-w-[90px] text-body-sm text-muted-foreground">
                          {fmtDate(p.paymentDate)}
                        </span>
                        {p.bank && (
                          <span className="min-w-[60px] text-body-sm text-muted-foreground">
                            {p.bank}
                          </span>
                        )}
                        <span className="min-w-[80px] text-body-sm font-medium text-foreground">
                          {fmtBRL(p.amountPaid)}
                        </span>
                        {difference !== 0 && (
                          <span className="text-caption font-medium text-warning">
                            {difference > 0
                              ? `Diferença: ${fmtBRL(difference)}`
                              : `Excedente: ${fmtBRL(Math.abs(difference))}`}
                          </span>
                        )}
                        <div className="ml-auto flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openForm(v, p)}
                            aria-label="Editar pagamento"
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface hover:text-petrol-700 focus-ring"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p.id)}
                            aria-label="Excluir pagamento"
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-ring"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Register button */}
            {!isComplete && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => openForm(v)}
                  className="flex h-10 items-center gap-2 rounded-lg bg-petrol-700 px-4 text-body-sm font-medium text-white transition-colors hover:bg-petrol-800 focus-ring"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.75} />
                  Registrar pagamento
                </button>
              </div>
            )}

            {/* Footer */}
            <p className="mt-4 border-t border-border pt-3 text-caption text-muted-foreground">
              Total financiado: {totalFinanced === null ? "Requer revisão" : fmtBRL(totalFinanced)} · Restante:{" "}
              {totalRemaining === null ? "Requer reconciliação" : fmtBRL(totalRemaining)} · {total}{" "}
              parcelas · início em {fmtDate(v.finStartDate)}
            </p>
          </div>
        );
      })}

      {formOpen && activeVehicle && (
        <PaymentForm
          vehicle={activeVehicle}
          payment={editingPayment}
          paidInstallments={[...new Set(payments
            .filter((p) => p.veiculoId === activeVehicle.id && p.id !== editingPayment?.id)
            .map((p) => Number(p.installmentNumber)))]}
          onSave={handleSave}
          onClose={closeForm}
        />
      )}

      {termsOpen && termsVehicle && (
        <FinancingTermsForm
          vehicle={termsVehicle}
          onSave={handleSaveTerms}
          onClose={() => setTermsOpen(false)}
        />
      )}
    </div>
  );
}