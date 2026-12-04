import { useEffect, useState } from "react";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { AtlasStat } from "./atlasPrimitives";
import { Button, Input, Textarea } from "@/components/ds/index";
import { Plus, Pencil, Trash2, Loader2, AlertCircle, X } from "lucide-react";
import MobileSelect from "@/components/ui/mobile-select";

function emptyForm(fields) {
  return Object.fromEntries(
    fields.map((f) => {
      if (f.type === "select") {
        const options = typeof f.options === "function" ? f.options({}) : f.options;
        const first = options?.[0];
        return [f.key, typeof first === "object" ? first.value : (first ?? "")];
      }
      return [f.key, ""];
    })
  );
}

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

/**
 * Componente genérico de CRUD para o Atlas.
 * fields: [{ key, label, type, options, required, placeholder, full }]
 * columns: [{ key, className, render(value, record) }]
 * stats(items): [{ label, value, hint, icon, tone }]
 * saveRecord(payload, editing): grava por uma função de backend em vez de
 * escrever a entidade diretamente (quando a validação precisa ser server-side).
 * @param {{ entityName: string, title: string, eyebrow?: string, description?: string, fields: any[], columns: any[], sort?: string, stats?: (items: any[]) => any[], addLabel?: string, onAfterSave?: (payload: any, editing: any, savedRecord?: any) => any, onAfterDelete?: (record: any) => any, onFieldChange?: (key: string, value: any, currentForm?: any) => any, validateBeforeSave?: (payload: any, editing: any) => Promise<string | null | undefined> | string | null | undefined, saveRecord?: (payload: any, editing: any) => Promise<any>, deleteRecord?: (record: any) => Promise<any>, rowActions?: any, readOnly?: boolean }} props
 */
export default function EntityCrud({
  entityName,
  title,
  eyebrow,
  description,
  fields,
  columns,
  sort,
  stats,
  addLabel = "Novo",
  onAfterSave,
  onAfterDelete,
  onFieldChange,
  validateBeforeSave,
  saveRecord,
  deleteRecord,
  rowActions,
  readOnly = false,
}) {
  const { items, loading, error, create, update, remove, reload } = useEntityCollection(entityName, { sort });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm(fields));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [operationNotice, setOperationNotice] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const openNew = () => {
    setEditing(null);
    setForm(emptyForm(fields));
    setFormError("");
    setOperationNotice("");
    setOpen(true);
  };

  const openEdit = (rec) => {
    setEditing(rec);
    setForm(Object.fromEntries(fields.map((f) => [f.key, rec[f.key] ?? ""])));
    setFormError("");
    setOpen(true);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    for (const f of fields) {
      if (f.required && !String(form[f.key] ?? "").trim()) {
        setFormError(`Preencha o campo "${f.label}".`);
        return;
      }
    }
    setSaving(true);
    setFormError("");
    setOperationNotice("");
    let primarySaved = false;
    try {
      const payload = { ...form };
      fields.forEach((f) => {
        if (f.type === "number" && payload[f.key] !== "") payload[f.key] = Number(payload[f.key]);
        if (editing && f.onlyNew) delete payload[f.key];
        if (!f.required && payload[f.key] === "") delete payload[f.key];
      });
      if (validateBeforeSave) {
        const validationMessage = await validateBeforeSave(payload, editing);
        if (validationMessage) {
          setFormError(validationMessage);
          return;
        }
      }
      let savedRecord;
      if (saveRecord) {
        savedRecord = await saveRecord(payload, editing);
        await reload();
      } else if (editing) {
        savedRecord = await update(editing.id, payload);
      } else {
        savedRecord = await create(payload);
      }
      primarySaved = true;
      if (onAfterSave) await onAfterSave(payload, editing, savedRecord);
      setOpen(false);
    } catch (err) {
      if (primarySaved) {
        setOperationNotice("O registro foi salvo, mas uma atualização complementar falhou. Não repita o cadastro; confira os dados e atualize a seção.");
        setOpen(false);
      } else if (saveRecord && typeof err?.message === "string" && err.message.trim()) {
        setFormError(err.message);
      } else {
        setFormError("Não foi possível salvar. Confira a conexão e as permissões antes de tentar novamente.");
      }
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (rec) => {
    const label = rec[columns[0]?.key] || "este registro";
    if (window.confirm(`Excluir "${label}"? Esta ação não pode ser desfeita.`)) {
      setDeleteError("");
      let primaryDeleted = false;
      try {
        if (deleteRecord) await deleteRecord(rec);
        else await remove(rec.id);
        primaryDeleted = true;
        if (onAfterDelete) await onAfterDelete(rec);
      } catch {
        setDeleteError(primaryDeleted
          ? `"${label}" foi excluído, mas uma atualização complementar falhou. Atualize a seção e confira o estado relacionado antes de agir novamente.`
          : `Não foi possível excluir "${label}". Verifique sua conexão e suas permissões e confira se o registro continua presente antes de tentar novamente.`);
      }
    }
  };

  const statCards = stats ? stats(items) : [];

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div className="flex min-w-0 flex-col items-stretch justify-between gap-4 xl:flex-row xl:items-end xl:gap-6">
        <div>
          {eyebrow && (
            <p className="text-overline font-medium uppercase tracking-[0.18em] text-petrol-700/70">{eyebrow}</p>
          )}
          <h1 className="mt-1 break-words font-heading text-2xl font-semibold text-petrol-700 sm:text-h3">{title}</h1>
          {description && (
            <p className="mt-2 max-w-2xl break-words text-body-sm leading-relaxed text-muted-foreground">{description}</p>
          )}
        </div>
        {!readOnly && (
          <Button onClick={openNew} size="sm" className="w-full shrink-0 whitespace-normal xl:w-auto">
            <Plus className="h-4 w-4" /> {addLabel}
          </Button>
        )}
      </div>

      {statCards.length > 0 && (
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 sm:gap-4">
          {statCards.map((s, i) => (
            <AtlasStat key={i} label={s.label} value={s.value} hint={s.hint} icon={s.icon} tone={s.tone} />
          ))}
        </div>
      )}

      {operationNotice && (
        <div role="alert" className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-body-sm text-foreground">
          {operationNotice}
        </div>
      )}

      {deleteError && (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-body-sm text-destructive">
          {deleteError}
          <button type="button" className="ml-3 underline" onClick={() => setDeleteError("")}>Fechar</button>
        </div>
      )}
      <div className="min-w-0 rounded-2xl border border-border bg-card p-3 sm:p-5 lg:p-6">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Carregando...
          </div>
        ) : error ? (
          <div className="flex items-center justify-center gap-2 py-16 text-destructive">
            <AlertCircle className="h-5 w-5" /> {error}
          </div>
        ) : items.length === 0 ? (
          <div className="atlas-crud-empty text-center">
            <p className="text-body-sm text-muted-foreground">Nenhum registro ainda.</p>
            {!readOnly && (
              <Button onClick={openNew} variant="subtle" size="sm" className="mt-4">
                <Plus className="h-4 w-4" /> Adicionar o primeiro
              </Button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((rec) => (
              <li key={rec.id} data-column-count={columns.length} className="atlas-crud-row grid min-w-0 gap-3 py-5 lg:items-start lg:gap-x-8 lg:gap-y-3">
                {columns.map((col) => (
                  <div key={col.key} className={`!min-w-0 max-w-full break-words ${col.className || "flex-1"}`}>
                    {col.render
                      ? col.render(rec[col.key], rec)
                      : <span className="text-body-sm text-petrol-700">{rec[col.key] || "—"}</span>}
                  </div>
                ))}
                {!readOnly && (
                  <div className="col-span-full flex w-full items-center justify-end gap-1 border-t border-border/70 pt-2 sm:col-span-full lg:col-span-1 lg:w-auto lg:border-0 lg:pt-0">
                    {rowActions?.(rec)}
                    <button
                      type="button"
                      onClick={() => openEdit(rec)}
                      aria-label="Editar"
                      className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface hover:text-petrol-700 focus-ring"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(rec)}
                      aria-label="Excluir"
                      className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-ring"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-2 sm:items-center sm:p-4">
          <div className="absolute inset-0 bg-petrol-950/40 backdrop-blur-sm" />
          <div
            className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-soft sm:max-h-[90vh] sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex min-w-0 items-start justify-between gap-3">
              <h2 className="min-w-0 break-words pr-2 font-heading text-h5 font-semibold leading-snug text-petrol-700">
                {editing ? "Editar" : "Adicionar"} — {title}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Fechar"
                className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface focus-ring"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {fields.filter((f) => !editing || !f.onlyNew).map((f) => (
                  <div key={f.key} className={f.full ? "sm:col-span-2" : ""}>
                    <label className="mb-1.5 block text-caption font-medium text-muted-foreground">
                      {f.label}
                      {f.required && <span className="text-destructive"> *</span>}
                    </label>
                    {f.type === "textarea" ? (
                      <Textarea
                        value={form[f.key]}
                        onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                        placeholder={f.placeholder}
                        className="min-h-[80px]"
                      />
                    ) : f.type === "select" ? (
                      <MobileSelect
                        value={form[f.key]}
                        onChange={(e) => {
                          const value = e.target.value;
                          setForm((s) => {
                            const next = { ...s, [f.key]: value };
                            const patch = onFieldChange?.(f.key, value, s) || {};
                            return { ...next, ...patch };
                          });
                        }}
                        className={selectClass}
                      >
                        {(typeof f.options === "function" ? f.options(form) : f.options).map((o) => {
                          const val = typeof o === "object" ? o.value : o;
                          const label = typeof o === "object" ? o.label : o;
                          return <option key={val} value={val}>{label}</option>;
                        })}
                      </MobileSelect>
                    ) : (
                      <Input
                        type={f.type || "text"}
                        value={form[f.key]}
                        onChange={(e) => setForm((s) => ({ ...s, [f.key]: e.target.value }))}
                        placeholder={f.placeholder}
                      />
                    )}
                  </div>
                ))}
              </div>
              {formError && (
                <p className="flex items-center gap-1.5 text-body-sm text-destructive">
                  <AlertCircle className="h-4 w-4" /> {formError}
                </p>
              )}
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:gap-3">
                <Button type="submit" size="sm" disabled={saving} className="w-full sm:w-auto">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Salvar
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)} className="w-full sm:w-auto">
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