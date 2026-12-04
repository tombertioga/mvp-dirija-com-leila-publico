import { useState } from "react";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { AtlasCard, AtlasSectionHeader, AtlasStat } from "../atlasPrimitives";
import { Button, Input } from "@/components/ds/index";
import PartnerQrCode from "../PartnerQrCode";
import {
  Plus, Loader2, AlertCircle, X, QrCode, Trash2,
  MessageCircle, Phone, TrendingUp, Users, Target,
  GraduationCap, Wrench, Camera, FileText, Briefcase,
} from "lucide-react";
import MobileSelect from "@/components/ui/mobile-select";

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

const CATEGORIES = [
  { value: "Autoescola", icon: GraduationCap },
  { value: "Mecânico", icon: Wrench },
  { value: "Fotógrafo", icon: Camera },
  { value: "Documentação", icon: FileText },
  { value: "Outro", icon: Briefcase },
];

const ICON_BY_CATEGORY = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.icon]));

function slugify(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .substring(0, 30);
}

function emptyPartner() {
  return {
    name: "",
    category: "Outro",
    description: "",
    whatsapp: "",
    phone: "",
    refCode: "",
    goalConversions: 10,
    rewardDescription: "Pacote de 2 aulas para indicar alguém",
  };
}

export default function Parceiros() {
  const { items: parceiros, loading, error, create, remove } = useEntityCollection("Parceiro", {
    sort: "-created_date",
  });
  const { items: alunos } = useEntityCollection("Aluno", { sort: "-created_date" });

  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyPartner());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [qrPartner, setQrPartner] = useState(null);

  const getConversions = (partnerId) => alunos.filter((a) => a.parceiroId === partnerId).length;

  const submitForm = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError("Preencha o nome do parceiro.");
      return;
    }
    const refCode = form.refCode.trim() || slugify(form.name);
    setSaving(true);
    setFormError("");
    try {
      await create({ ...form, refCode, totalVisits: 0, active: true });
      setFormOpen(false);
      setForm(emptyPartner());
    } catch {
      setFormError("Não foi possível cadastrar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Excluir este parceiro? O QR Code deixará de funcionar.")) {
      await remove(id);
    }
  };

  const stats = [
    { label: "Parceiros ativos", value: parceiros.length, icon: Users },
    { label: "Total de visitas", value: parceiros.reduce((s, p) => s + (p.totalVisits || 0), 0), icon: TrendingUp, tone: "petrol" },
    { label: "Conversões", value: parceiros.reduce((s, p) => s + getConversions(p.id), 0), icon: Target, tone: "success" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <AtlasSectionHeader
          eyebrow="Rede de apoio"
          title="Parceiros"
          description="Cadastre parceiros, gere QR Codes e acompanhe quantos visitantes viraram alunos."
        />
        <Button size="sm" onClick={() => { setFormError(""); setForm(emptyPartner()); setFormOpen(true); }}>
          <Plus className="h-4 w-4" /> Novo parceiro
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((s, i) => (
          <AtlasStat key={i} label={s.label} value={s.value} icon={s.icon} tone={s.tone} />
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> Carregando...
        </div>
      ) : error ? (
        <div className="flex items-center justify-center gap-2 py-16 text-destructive">
          <AlertCircle className="h-5 w-5" /> {error}
        </div>
      ) : parceiros.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-body-sm text-muted-foreground">Nenhum parceiro cadastrado ainda.</p>
          <Button onClick={() => { setFormError(""); setForm(emptyPartner()); setFormOpen(true); }} variant="subtle" size="sm" className="mt-4">
            <Plus className="h-4 w-4" /> Cadastrar o primeiro
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {parceiros.map((p) => {
            const Icon = ICON_BY_CATEGORY[p.category] || Briefcase;
            const visits = p.totalVisits || 0;
            const conversions = getConversions(p.id);
            const goal = p.goalConversions || 10;
            const progress = goal > 0 ? Math.min((conversions / goal) * 100, 100) : 0;
            const goalReached = conversions >= goal;
            const waLink = p.whatsapp
              ? `https://wa.me/55${p.whatsapp.replace(/\D/g, "")}`
              : "#";

            return (
              <AtlasCard key={p.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-petrol-700">
                      <Icon className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                    <div className="min-w-0">
                      <p className="font-heading text-body font-semibold text-petrol-700">{p.name}</p>
                      <p className="text-caption text-muted-foreground">{p.category}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    aria-label="Excluir parceiro"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-ring"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {p.description && (
                  <p className="mt-3 text-body-sm text-muted-foreground">{p.description}</p>
                )}

                {/* Metrics */}
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-surface px-3 py-2">
                    <p className="flex items-center gap-1 text-caption text-muted-foreground">
                      <TrendingUp className="h-3 w-3" /> Visitas
                    </p>
                    <p className="font-heading text-body font-semibold text-petrol-700">{visits}</p>
                  </div>
                  <div className="rounded-lg bg-surface px-3 py-2">
                    <p className="flex items-center gap-1 text-caption text-muted-foreground">
                      <Target className="h-3 w-3" /> Conversões
                    </p>
                    <p className="font-heading text-body font-semibold text-success">{conversions}</p>
                  </div>
                </div>

                {/* Goal progress */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-caption text-muted-foreground">
                    <span>Meta: {conversions}/{goal}</span>
                    {goalReached && (
                      <span className="font-semibold text-success">Recompensa liberada!</span>
                    )}
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface">
                    <div
                      className={`h-full rounded-full transition-all ${goalReached ? "bg-success" : "bg-petrol-700"}`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  {p.rewardDescription && (
                    <p className="mt-1.5 text-caption text-muted-foreground">
                      Recompensa: {p.rewardDescription}
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQrPartner(p)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-petrol-700 px-4 font-heading text-caption font-semibold text-white transition-colors hover:bg-petrol-800 focus-ring"
                  >
                    <QrCode className="h-4 w-4" strokeWidth={1.75} /> QR Code
                  </button>
                  {p.whatsapp && (
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-success/15 px-4 font-heading text-caption font-semibold text-success-700 transition-colors hover:bg-success/25"
                    >
                      <MessageCircle className="h-4 w-4" strokeWidth={1.75} /> WhatsApp
                    </a>
                  )}
                  {p.phone && (
                    <a
                      href={`tel:${p.phone}`}
                      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 font-heading text-caption font-semibold text-petrol-700 transition-colors hover:bg-surface"
                    >
                      <Phone className="h-4 w-4" strokeWidth={1.6} /> Ligar
                    </a>
                  )}
                </div>
              </AtlasCard>
            );
          })}
        </div>
      )}

      {/* Form modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setFormOpen(false)}>
          <div className="absolute inset-0 bg-petrol-950/40 backdrop-blur-sm" />
          <div
            className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-soft"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-h5 font-semibold text-petrol-700">Cadastrar parceiro</h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Fechar"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface focus-ring"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitForm} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">
                    Nome do parceiro *
                  </label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                    placeholder="Autoescola Central"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Categoria</label>
                  <MobileSelect
                    className={selectClass}
                    value={form.category}
                    onChange={(e) => setForm((s) => ({ ...s, category: e.target.value }))}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.value}</option>
                    ))}
                  </MobileSelect>
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">
                    Código de referência
                  </label>
                  <Input
                    value={form.refCode}
                    onChange={(e) => setForm((s) => ({ ...s, refCode: e.target.value }))}
                    placeholder="auto-gerado do nome"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">WhatsApp</label>
                  <Input
                    value={form.whatsapp}
                    onChange={(e) => setForm((s) => ({ ...s, whatsapp: e.target.value }))}
                    placeholder="5513999999999"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Telefone</label>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))}
                    placeholder="(13) 3333-4444"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Descrição</label>
                  <Input
                    value={form.description}
                    onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                    placeholder="Autoescola parceira para aulas teóricas"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Meta de conversões</label>
                  <Input
                    type="number"
                    value={form.goalConversions}
                    onChange={(e) => setForm((s) => ({ ...s, goalConversions: Number(e.target.value) }))}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Recompensa</label>
                  <Input
                    value={form.rewardDescription}
                    onChange={(e) => setForm((s) => ({ ...s, rewardDescription: e.target.value }))}
                    placeholder="Pacote de 2 aulas para indicar"
                  />
                </div>
              </div>
              {formError && (
                <p className="flex items-center gap-1.5 text-body-sm text-destructive">
                  <AlertCircle className="h-4 w-4" /> {formError}
                </p>
              )}
              <div className="flex items-center gap-3 pt-2">
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Cadastrar
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setFormOpen(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {qrPartner && <PartnerQrCode partner={qrPartner} onClose={() => setQrPartner(null)} />}
    </div>
  );
}
