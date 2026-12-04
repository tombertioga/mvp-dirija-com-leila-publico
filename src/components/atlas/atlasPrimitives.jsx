/**
 * Primitivas reutilizáveis do Atlas — interface minimalista em Azul Petróleo.
 * Sem lógica, sem dados externos: apenas estrutura visual.
 */

/** @param {{ label: import("react").ReactNode, value: import("react").ReactNode, hint?: import("react").ReactNode, icon?: React.ComponentType<any>, tone?: string }} props */
export function AtlasStat({ label, value, hint, icon: Icon, tone = "petrol" }) {
  const tones = {
    petrol: "bg-primary/10 text-petrol-700",
    success: "bg-success/15 text-success-700",
    neutral: "bg-surface text-muted-foreground",
  };
  return (
    <div className="flex h-full min-h-[148px] min-w-0 flex-col rounded-2xl border border-border bg-card p-4 sm:min-h-[164px] sm:p-5">
      <div className="flex min-w-0 items-start justify-between gap-2">
        <span className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] text-caption font-medium uppercase leading-relaxed tracking-wide text-muted-foreground">{label}</span>
        {Icon && (
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${tones[tone]}`}>
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.6} />
          </span>
        )}
      </div>
      <p className="mt-3 min-w-0 break-words [overflow-wrap:anywhere] font-heading text-xl font-semibold leading-snug tabular-nums text-petrol-700 sm:text-h4">{value}</p>
      {hint && <p className="mt-2 min-w-0 break-words [overflow-wrap:anywhere] text-caption leading-relaxed text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** @param {{ title?: import("react").ReactNode, action?: import("react").ReactNode, children?: import("react").ReactNode, className?: string }} props */
export function AtlasCard({ title, action, children, className = "" }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5 lg:p-6 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="font-heading text-h5 font-semibold text-petrol-700">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** @param {{ eyebrow?: string, title: import("react").ReactNode, description?: string }} props */
export function AtlasSectionHeader({ eyebrow, title, description }) {
  return (
    <div className="mb-5 sm:mb-6">
      {eyebrow && <p className="text-overline font-medium uppercase tracking-[0.18em] text-petrol-700/70">{eyebrow}</p>}
      <h1 className="mt-1 break-words font-heading text-2xl font-semibold text-petrol-700 sm:text-h3">{title}</h1>
      {description && <p className="mt-2 max-w-2xl text-body-sm text-muted-foreground">{description}</p>}
    </div>
  );
}

export function Pill({ children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-surface text-muted-foreground",
    petrol: "bg-primary/10 text-petrol-700",
    success: "bg-success/15 text-success-700",
    warning: "bg-warning/15 text-warning",
    danger: "bg-destructive/10 text-destructive",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-caption font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}