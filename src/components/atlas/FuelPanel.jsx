import { useState } from "react";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { AtlasStat, AtlasCard, Pill } from "./atlasPrimitives";
import { Button, Input, Textarea } from "@/components/ds/index";
import { Plus, X, Loader2, Fuel, TrendingUp, TrendingDown, Gauge, DollarSign, Trash2, Pencil, AlertCircle } from "lucide-react";
import MobileSelect from "@/components/ui/mobile-select";

const FUEL_TYPES = ["Gasolina", "Etanol", "Flex", "Diesel"];

function fmtBRL(v) {
  if (!v && v !== 0) return "—";
  return Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function fmtKm(v) {
  if (!v && v !== 0) return "—";
  return Number(v).toLocaleString("pt-BR") + " km";
}
function fmtDate(d) {
  if (!d) return "—";
  return new Date(d + "T00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}
function fmtNum(v, dec = 1) {
  if (!v && v !== 0) return "—";
  return Number(v).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

/**
 * Calcula consumo (km/L) para cada abastecimento baseado na diferença
 * de hodômetro em relação ao abastecimento anterior.
 * O primeiro abastecimento não tem consumo (é a base).
 */
function computeConsumption(records) {
  // ordena por hodômetro crescente para calcular diferenças
  const sorted = [...records].sort((a, b) => (a.odometer || 0) - (b.odometer || 0));
  return sorted.map((rec, i) => {
    if (i === 0) return { ...rec, kmDriven: null, consumption: null, costPerKm: null };
    const prev = sorted[i - 1];
    const kmDriven = (rec.odometer || 0) - (prev.odometer || 0);
    const consumption = kmDriven > 0 && rec.liters > 0 ? kmDriven / rec.liters : null;
    const costPerKm = kmDriven > 0 && rec.totalValue > 0 ? rec.totalValue / kmDriven : null;
    return { ...rec, kmDriven, consumption, costPerKm };
  });
}

function buildInsights(recordsWithConsumption) {
  const withCons = recordsWithConsumption.filter((r) => r.consumption !== null);
  const totalLiters = recordsWithConsumption.reduce((s, r) => s + (r.liters || 0), 0);
  const totalSpent = recordsWithConsumption.reduce((s, r) => s + (r.totalValue || 0), 0);
  const avgConsumption = withCons.length > 0 ? withCons.reduce((s, r) => s + r.consumption, 0) / withCons.length : null;
  const totalKm = withCons.length > 0 ? withCons.reduce((s, r) => s + r.kmDriven, 0) : 0;
  const avgPricePerLiter = totalLiters > 0 ? totalSpent / totalLiters : null;
  const costPerKm = totalKm > 0 ? totalSpent / totalKm : null;

  // tendência: compara média dos últimos 3 vs 3 anteriores
  let trend = null;
  if (withCons.length >= 6) {
    const recent = withCons.slice(-3);
    const older = withCons.slice(-6, -3);
    const recentAvg = recent.reduce((s, r) => s + r.consumption, 0) / recent.length;
    const olderAvg = older.reduce((s, r) => s + r.consumption, 0) / older.length;
    trend = recentAvg > olderAvg ? "up" : recentAvg < olderAvg ? "down" : "stable";
  }

  return { avgConsumption, totalSpent, totalLiters, avgPricePerLiter, costPerKm, totalKm, trend, fillCount: recordsWithConsumption.length };
}

export default function FuelPanel({ veiculos }) {
  const { items, loading, create, update, remove } = useEntityCollection("Abastecimento", { sort: "-date" });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectedVeiculoId, setSelectedVeiculoId] = useState(veiculos[0]?.id || "");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [form, setForm] = useState({
    veiculoId: "",
    fuelType: "Gasolina",
    liters: "",
    pricePerLiter: "",
    totalValue: "",
    date: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`,
    odometer: "",
    notes: "",
  });

  const veiculo = veiculos.find((v) => v.id === selectedVeiculoId) || veiculos[0];
  const veiculoId = veiculo?.id;

  const veiculoFuel = items.filter((f) => f.veiculoId === veiculoId);
  const recordsWithConsumption = computeConsumption(veiculoFuel);
  const insights = buildInsights(recordsWithConsumption);

  // último hodômetro registrado para pré-preencher
  const lastOdometer = veiculoFuel.length > 0
    ? Math.max(...veiculoFuel.map((f) => f.odometer || 0))
    : veiculo?.odometer || 0;

  // Ao editar, a referência é o maior hodômetro dos OUTROS registros.
  const referenceOdometer = editing
    ? Math.max(0, ...veiculoFuel.filter((f) => f.id !== editing.id).map((f) => f.odometer || 0))
    : lastOdometer;

  const openNew = () => {
    setEditing(null);
    setFormError("");
    setForm({
      veiculoId: veiculoId || "",
      fuelType: veiculo?.fuelType && FUEL_TYPES.includes(veiculo.fuelType) ? veiculo.fuelType : "Gasolina",
      liters: "",
      pricePerLiter: "",
      totalValue: "",
      date: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`,
      odometer: lastOdometer ? String(lastOdometer) : "",
      notes: "",
    });
    setOpen(true);
  };

  const openEdit = (rec) => {
    setFormError("");
    setEditing(rec);
    setForm({
      veiculoId: rec.veiculoId || veiculoId || "",
      fuelType: rec.fuelType || "Gasolina",
      liters: rec.liters ?? "",
      pricePerLiter: rec.pricePerLiter ?? "",
      totalValue: rec.totalValue ?? "",
      date: rec.date || "",
      odometer: rec.odometer ?? "",
      notes: rec.notes || "",
    });
    setOpen(true);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const liters = Number(form.liters);
    const odometer = Number(form.odometer);
    const pricePerLiter = form.pricePerLiter === "" ? null : Number(form.pricePerLiter);
    const totalValue = form.totalValue === "" ? null : Number(form.totalValue);

    if (!Number.isFinite(liters) || liters <= 0) {
      setFormError("Informe uma quantidade de litros maior que zero.");
      return;
    }
    if (!Number.isFinite(odometer) || odometer < 0) {
      setFormError("Informe um hodômetro válido, igual ou maior que zero.");
      return;
    }
    if (odometer < referenceOdometer) {
      setFormError(`O hodômetro não pode ser menor que o último registro (${referenceOdometer} km).`);
      return;
    }
    if (pricePerLiter !== null && (!Number.isFinite(pricePerLiter) || pricePerLiter <= 0)) {
      setFormError("Se informado, o preço por litro deve ser maior que zero.");
      return;
    }
    if (totalValue !== null && (!Number.isFinite(totalValue) || totalValue <= 0)) {
      setFormError("Se informado, o valor total deve ser maior que zero.");
      return;
    }
    if (totalValue === null && pricePerLiter === null) {
      setFormError("Informe o valor total ou o preço por litro para registrar o custo.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const payload = {
        ...form,
        veiculoId: veiculoId,
        liters: Number(form.liters),
        pricePerLiter: form.pricePerLiter ? Number(form.pricePerLiter) : undefined,
        totalValue: form.totalValue ? Number(form.totalValue) : (form.pricePerLiter ? Number(form.liters) * Number(form.pricePerLiter) : undefined),
        odometer: Number(form.odometer),
      };
      if (editing) await update(editing.id, payload);
      else await create(payload);
      setOpen(false);
      setEditing(null);
    } catch {
      setFormError("Não foi possível salvar o abastecimento. Confira sua conexão e permissões antes de tentar novamente.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (record) => {
    if (!window.confirm("Excluir este abastecimento? Esta ação não pode ser desfeita.")) return;
    setDeleteError("");
    try {
      await remove(record.id);
    } catch {
      setDeleteError("Não foi possível excluir o abastecimento. Atualize o painel e confira se o registro continua presente antes de tentar novamente.");
    }
  };

  // recalcula totalValue quando litros ou preço mudam
  const onLiterChange = (key, val) => {
    setForm((s) => {
      const next = { ...s, [key]: val };
      if (key === "liters" || key === "pricePerLiter") {
        const l = Number(key === "liters" ? val : s.liters);
        const p = Number(key === "pricePerLiter" ? val : s.pricePerLiter);
        if (l && p) next.totalValue = (l * p).toFixed(2);
      }
      return next;
    });
  };

  if (!veiculos.length) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-overline font-medium uppercase tracking-[0.18em] text-petrol-700/70">Combustível</p>
          <h1 className="mt-1 font-heading text-h3 font-semibold text-petrol-700">Controle de Abastecimentos</h1>
          <p className="mt-2 max-w-2xl text-body-sm text-muted-foreground">
            Registre cada abastecimento. O sistema calcula consumo (km/L), custo por quilômetro e gera insights automáticos.
          </p>
        </div>
        <Button onClick={openNew} size="sm" disabled={!veiculoId}>
          <Plus className="h-4 w-4" /> Novo abastecimento
        </Button>
      </div>

      {veiculos.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {veiculos.map((v) => (
            <button
              key={v.id}
              onClick={() => setSelectedVeiculoId(v.id)}
              className={`rounded-full px-4 py-2 text-caption font-medium transition-colors ${
                selectedVeiculoId === v.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface text-muted-foreground hover:bg-primary/10 hover:text-petrol-700"
              }`}
            >
              {v.model} · {v.plate}
            </button>
          ))}
        </div>
      )}

      {deleteError && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-body-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {deleteError}
        </div>
      )}

      {/* Insights */}
      {veiculoFuel.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <AtlasStat
              label="Consumo médio"
              value={insights.avgConsumption ? `${fmtNum(insights.avgConsumption)} km/L` : "—"}
              hint={insights.trend === "up" ? "Melhorando ↗" : insights.trend === "down" ? "Piorando ↘" : insights.trend === "stable" ? "Estável →" : "Sem histórico suficiente"}
              icon={insights.trend === "down" ? TrendingDown : TrendingUp}
              tone={insights.trend === "up" ? "success" : insights.trend === "down" ? "neutral" : "petrol"}
            />
            <AtlasStat
              label="Total gasto"
              value={fmtBRL(insights.totalSpent)}
              hint={`${insights.fillCount} abastecimento(s)`}
              icon={DollarSign}
              tone="petrol"
            />
            <AtlasStat
              label="Custo por km"
              value={insights.costPerKm ? fmtBRL(insights.costPerKm) : "—"}
              hint={`${fmtKm(insights.totalKm)} rodados`}
              icon={Gauge}
              tone="petrol"
            />
            <AtlasStat
              label="Preço médio/L"
              value={insights.avgPricePerLiter ? fmtBRL(insights.avgPricePerLiter) : "—"}
              hint={`${fmtNum(insights.totalLiters)} L total`}
              icon={Fuel}
              tone="neutral"
            />
          </div>

          {/* Histórico */}
          <AtlasCard title="Histórico de abastecimentos">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-body-sm">
                <thead>
                  <tr className="border-b border-border text-caption uppercase tracking-wide text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Data</th>
                    <th className="pb-3 pr-4 font-medium">Combustível</th>
                    <th className="pb-3 pr-4 text-right font-medium">Litros</th>
                    <th className="pb-3 pr-4 text-right font-medium">Preço/L</th>
                    <th className="pb-3 pr-4 text-right font-medium">Total</th>
                    <th className="pb-3 pr-4 text-right font-medium">Hodômetro</th>
                    <th className="pb-3 pr-4 text-right font-medium">km rodados</th>
                    <th className="pb-3 pr-4 text-right font-medium">Consumo</th>
                    <th className="pb-3 font-medium"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {recordsWithConsumption
                    .slice()
                    .reverse()
                    .map((rec) => (
                      <tr key={rec.id} className="py-2">
                        <td className="py-3 pr-4 text-muted-foreground">{fmtDate(rec.date)}</td>
                        <td className="py-3 pr-4"><Pill tone="petrol">{rec.fuelType || "—"}</Pill></td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">{fmtNum(rec.liters)} L</td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">{fmtBRL(rec.pricePerLiter)}</td>
                        <td className="py-3 pr-4 text-right font-medium text-petrol-700">{fmtBRL(rec.totalValue)}</td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">{fmtKm(rec.odometer)}</td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">{rec.kmDriven !== null ? fmtKm(rec.kmDriven) : "—"}</td>
                        <td className="py-3 pr-4 text-right">
                          {rec.consumption !== null ? (
                            <span className={rec.consumption >= (insights.avgConsumption || 0) ? "font-medium text-success-700" : "font-medium text-warning"}>
                              {fmtNum(rec.consumption)} km/L
                            </span>
                          ) : (
                            <span className="text-muted-foreground">Base</span>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => openEdit(rec)}
                              aria-label="Editar abastecimento"
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface hover:text-petrol-700 focus-ring"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(rec)}
                              aria-label="Excluir"
                              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-ring"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </AtlasCard>
        </>
      )}

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-petrol-950/40 backdrop-blur-sm" />
          <div
            className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-soft"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-h5 font-semibold text-petrol-700">
                {editing ? "Editar abastecimento" : "Novo abastecimento"}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Combustível</label>
                  <MobileSelect
                    value={form.fuelType}
                    onChange={(e) => setForm((s) => ({ ...s, fuelType: e.target.value }))}
                    className="flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring"
                  >
                    {FUEL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </MobileSelect>
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Data *</label>
                  <Input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((s) => ({ ...s, date: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Litros *</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.liters}
                    onChange={(e) => onLiterChange("liters", e.target.value)}
                    placeholder="35.5"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Preço por litro (R$)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.pricePerLiter}
                    onChange={(e) => onLiterChange("pricePerLiter", e.target.value)}
                    placeholder="5.79"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Valor total (R$)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.totalValue}
                    onChange={(e) => setForm((s) => ({ ...s, totalValue: e.target.value }))}
                    placeholder="Auto-calculado"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Hodômetro (km) *</label>
                  <Input
                    type="number"
                    value={form.odometer}
                    onChange={(e) => setForm((s) => ({ ...s, odometer: e.target.value }))}
                    placeholder={lastOdometer ? `Último: ${lastOdometer}` : "0"}
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Observações</label>
                  <Textarea
                    value={form.notes}
                    onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))}
                    placeholder="Posto, trajeto, etc."
                    className="min-h-[60px]"
                  />
                </div>
              </div>
              {formError && (
                <p role="alert" className="flex items-start gap-1.5 text-body-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
                </p>
              )}
              <div className="flex items-center gap-3 pt-2">
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}{" "}
                  {editing ? "Salvar alterações" : "Salvar"}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}