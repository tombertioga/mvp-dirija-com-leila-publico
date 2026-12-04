import { PHASES, META } from "./steps";

/**
 * Visão geral do processo — 3 grandes fases + chips informativos.
 */
export default function GuideOverview() {
  return (
    <section className="py-10 lg:py-12 border-b border-border">
      <div className="flex flex-wrap gap-2">
        {META.map((m) => (
          <span
            key={m.label}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-caption font-medium text-petrol"
          >
            <m.icon className="h-3.5 w-3.5" strokeWidth={1.75} />
            {m.label}
          </span>
        ))}
      </div>

      <h2 className="mt-8 font-heading text-h3 font-semibold text-petrol">Visão geral do processo</h2>
      <p className="mt-2 max-w-2xl text-body leading-relaxed text-muted-foreground">
        Da primeira tela do aplicativo até a carteira na mão, o caminho se divide em três grandes fases.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {PHASES.map((p) => (
          <div key={p.n} className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-petrol">
                <p.icon className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="font-heading text-overline font-semibold uppercase tracking-wide text-muted-foreground">
                Fase {p.n}
              </span>
            </div>
            <h3 className="mt-4 font-heading text-body-lg font-semibold text-petrol">{p.title}</h3>
            <p className="mt-1 text-caption font-medium text-muted-foreground">{p.range}</p>
            <p className="mt-3 text-body-sm leading-relaxed text-muted-foreground">{p.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}