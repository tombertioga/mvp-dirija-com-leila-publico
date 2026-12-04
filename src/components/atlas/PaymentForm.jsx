import { useState } from "react";
import { Button, Input, Textarea } from "@/components/ds/index";
import { Plus, X, Loader2 } from "lucide-react";
import MobileSelect from "@/components/ui/mobile-select";

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

function fmtBRL(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function PaymentForm({ vehicle, paidInstallments = [], payment = null, onSave, onClose }) {
  const total = vehicle.finTotalInstallments;
  const installmentValue = vehicle.finInstallmentValue;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const [form, setForm] = useState({
    installmentNumber: payment ? String(payment.installmentNumber) : "",
    paymentDate: payment?.paymentDate || today,
    bank: payment?.bank || "",
    amountPaid: payment ? String(payment.amountPaid ?? "") : (installmentValue ? String(installmentValue) : ""),
    notes: payment?.notes || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const difference = (installmentValue || 0) - (Number(form.amountPaid) || 0);

  const onSubmit = async (e) => {
    e.preventDefault();
    const installmentNum = Number(form.installmentNumber);
    if (!installmentNum) {
      setError("Selecione qual parcela foi paga.");
      return;
    }
    if (paidInstallments.some((p) => Number(p) === installmentNum)) {
      setError(`A parcela ${installmentNum} já foi registrada para este veículo.`);
      return;
    }
    if (installmentNum > total) {
      setError(`A parcela ${installmentNum} excede o total de ${total} parcelas.`);
      return;
    }
    if (!form.paymentDate) {
      setError("Informe a data do pagamento.");
      return;
    }
    if (!form.amountPaid || Number(form.amountPaid) <= 0) {
      setError("Informe o valor pago.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave({
        veiculoId: vehicle.id,
        installmentNumber: installmentNum,
        paymentDate: form.paymentDate,
        bank: form.bank || undefined,
        amountPaid: Number(form.amountPaid),
        notes: form.notes || undefined,
      });
    } catch (err) {
      setError(err?.message || "Não foi possível salvar. Tente novamente.");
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
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-heading text-h5 font-semibold text-petrol-700">
              {payment ? "Editar pagamento" : "Registrar pagamento"}
            </h2>
            <p className="text-caption text-muted-foreground">
              {vehicle.model} · Placa {vehicle.plate}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface focus-ring"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">
                Qual parcela foi paga <span className="text-destructive">*</span>
              </label>
              <MobileSelect
                value={form.installmentNumber}
                onChange={(e) => setForm((s) => ({ ...s, installmentNumber: e.target.value }))}
                className={selectClass}
              >
                <option value="">Selecione…</option>
                {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
                  const isPaid = paidInstallments.some((p) => Number(p) === n);
                  return (
                    <option key={n} value={n} disabled={isPaid}>
                      Parcela {n} de {total}
                      {isPaid ? " (já registrada)" : ""}
                    </option>
                  );
                })}
              </MobileSelect>
            </div>

            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">
                Data do pagamento <span className="text-destructive">*</span>
              </label>
              <Input
                type="date"
                value={form.paymentDate}
                onChange={(e) => setForm((s) => ({ ...s, paymentDate: e.target.value }))}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Banco</label>
              <Input
                type="text"
                value={form.bank}
                maxLength={100}
                onChange={(e) => setForm((s) => ({ ...s, bank: e.target.value }))}
                placeholder="Itaú, Bradesco, Nubank…"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">
                Valor pago (R$) <span className="text-destructive">*</span>
              </label>
              <Input
                type="number"
                step="0.01"
                value={form.amountPaid}
                onChange={(e) => setForm((s) => ({ ...s, amountPaid: e.target.value }))}
                placeholder="1882.90"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Observações</label>
              <Textarea
                value={form.notes}
                maxLength={1000}
                onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))}
                placeholder="Comprovante, ajustes, etc."
                className="min-h-[60px]"
              />
            </div>
          </div>

          {difference !== 0 && (
            <div className="rounded-lg bg-warning/10 px-4 py-3 text-body-sm font-medium text-warning">
              {difference > 0
                ? `Valor abaixo da parcela prevista: ${fmtBRL(difference)}`
                : `Valor acima da parcela: ${fmtBRL(Math.abs(difference))}`}
            </div>
          )}

          {error && <p className="text-body-sm text-destructive">{error}</p>}

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{" "}
              {payment ? "Salvar alterações" : "Salvar pagamento"}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Cancelar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}