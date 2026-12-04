import { useState } from "react";
import { Button, Input } from "@/components/ds/index";
import { Save, X, Loader2 } from "lucide-react";

const fmtBRL = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function FinancingTermsForm({ vehicle, onSave, onClose }) {
  const [form, setForm] = useState({
    finTotalInstallments: vehicle.finTotalInstallments ?? "",
    finInstallmentValue: vehicle.finInstallmentValue ?? "",
    finStartDate: vehicle.finStartDate ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const total = Number(form.finTotalInstallments) || 0;
  const installmentValue = Number(form.finInstallmentValue) || 0;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (total <= 0) {
      setError("Informe o número total de parcelas do contrato.");
      return;
    }
    if (installmentValue <= 0) {
      setError("Informe o valor de cada parcela.");
      return;
    }
    if (!form.finStartDate) {
      setError("Informe o vencimento da primeira parcela.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave({
        finTotalInstallments: total,
        finInstallmentValue: installmentValue,
        finStartDate: form.finStartDate,
      });
    } catch (err) {
      setError(err?.message || "Não foi possível salvar as condições do financiamento.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-petrol-950/40 backdrop-blur-sm" />
      <div
        className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-soft"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-h5 font-semibold text-petrol-700">Editar financiamento</h2>
            <p className="text-caption text-muted-foreground">
              {vehicle.model}
              {vehicle.plate ? ` · Placa ${vehicle.plate}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface focus-ring"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">
                Total de parcelas <span className="text-destructive">*</span>
              </label>
              <Input
                type="number"
                min="1"
                value={form.finTotalInstallments}
                onChange={(e) => setForm((s) => ({ ...s, finTotalInstallments: e.target.value }))}
                placeholder="48"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">
                Valor da parcela (R$) <span className="text-destructive">*</span>
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={form.finInstallmentValue}
                onChange={(e) => setForm((s) => ({ ...s, finInstallmentValue: e.target.value }))}
                placeholder="1882.90"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">
                Vencimento da 1ª parcela <span className="text-destructive">*</span>
              </label>
              <Input
                type="date"
                value={form.finStartDate}
                onChange={(e) => setForm((s) => ({ ...s, finStartDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="rounded-lg bg-surface px-4 py-3 text-body-sm">
            <span className="text-muted-foreground">Total financiado: </span>
            <strong className="text-petrol-700">{fmtBRL(total * installmentValue)}</strong>
          </div>

          <p className="text-caption text-muted-foreground">
            Alterar as condições não apaga os pagamentos já registrados; os totais são recalculados a partir deles.
          </p>

          {error && <p role="alert" className="text-body-sm text-destructive">{error}</p>}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:gap-3">
            <Button type="submit" size="sm" disabled={saving} className="w-full sm:w-auto">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar alterações
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onClose} className="w-full sm:w-auto">
              Cancelar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}