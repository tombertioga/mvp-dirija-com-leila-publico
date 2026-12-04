import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import DicaDaLeila from "@/components/leila/humano/DicaDaLeila";
import { STEPS, SECTIONS } from "./steps";

/**
 * Fluxo completo das 17 etapas:
 * - Barra de progresso fixa ("Etapa X de 17") que avança conforme o usuário navega.
 * - Navegação rápida por seção (6 botões).
 * - Timeline de 17 nós (horizontal e compacta em todos os dispositivos).
 * - Cards de cada etapa, com Dica da Leila quando houver.
 */
export default function GuideStepsFlow() {
  const [current, setCurrent] = useState(1);
  const stepRefs = useRef([]);
  const total = STEPS.length;

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) {
          setCurrent(Number(/** @type {HTMLElement} */ (visible[0].target).dataset.idx));
        }
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    stepRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const goTo = (n) => {
    const el = stepRefs.current[n - 1];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const jumpToSection = (sectionId) => {
    const first = STEPS.find((s) => s.section === sectionId);
    if (first) goTo(first.n);
  };

  const pct = Math.round((current / total) * 100);
  const currentStep = STEPS[current - 1];
  const currentSection = SECTIONS.find((s) => s.id === currentStep?.section);
  const canPrev = current > 1;
  const canNext = current < total;

  return (
    <section className="py-10 lg:py-12">
      {/* Barra de progresso fixa + navegação rápida */}
      <div className="sticky top-[72px] z-30 -mx-6 mb-8 border-b border-border bg-background/95 px-6 py-3 backdrop-blur lg:-mx-10 lg:px-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-base font-semibold text-petrol">
              Etapa {current} de {total}
            </span>
            {currentSection && (
              <span className="text-caption text-muted-foreground">· {currentSection.label}</span>
            )}
          </div>
          <span className="text-caption font-medium text-muted-foreground tabular-nums">{pct}%</span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Navegação rápida — scroll horizontal no mobile, wrap no desktop */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible lg:pb-0">
          {SECTIONS.map((sec) => {
            const active = currentSection?.id === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => jumpToSection(sec.id)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-caption font-medium transition-colors focus-ring ${
                  active
                    ? "border-primary bg-primary/5 text-petrol"
                    : "border-border text-muted-foreground hover:border-primary/40 hover:text-petrol"
                }`}
              >
                <sec.icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                {sec.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Timeline das 17 etapas — horizontal e compacta em todos os dispositivos */}
      <div className="mb-8 rounded-2xl border border-border bg-card p-4 lg:p-5">
        <div className="flex items-center justify-between">
          <p className="font-heading text-overline font-semibold uppercase tracking-wide text-muted-foreground">
            Linha do tempo
          </p>
          <span className="text-caption text-muted-foreground">{total} etapas</span>
        </div>
        <ol className="mt-3 flex items-center gap-0.5 overflow-x-auto pb-2 lg:justify-center">
          {STEPS.map((s, i) => {
            const done = s.n < current;
            const active = s.n === current;
            const last = i === STEPS.length - 1;
            return (
              <li key={s.n} className="flex shrink-0 items-center">
                <button
                  type="button"
                  onClick={() => goTo(s.n)}
                  aria-label={`Ir para a etapa ${s.n}: ${s.title}`}
                  aria-current={active ? "step" : undefined}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-caption font-semibold transition-colors focus-ring ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : done
                      ? "border-success bg-success text-success-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : s.n}
                </button>
                {!last && (
                  <span className="h-px w-3 bg-border lg:w-5" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* Etapas agrupadas por seção */}
      <div className="space-y-8">
        {SECTIONS.map((sec) => {
          const sectionSteps = STEPS.filter((s) => s.section === sec.id);
          if (!sectionSteps.length) return null;
          return (
            <div key={sec.id} id={`secao-${sec.id}`} className="scroll-mt-56">
              <div className="mb-3 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-petrol">
                  <sec.icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <h2 className="font-heading text-h4 font-semibold text-petrol">{sec.label}</h2>
              </div>
              <div className="space-y-4">
                {sectionSteps.map((s) => (
                  <article
                    key={s.n}
                    data-idx={s.n}
                    ref={(el) => (stepRefs.current[s.n - 1] = el)}
                    className={`scroll-mt-56 rounded-2xl border p-5 transition-colors lg:p-6 ${
                      s.n === current
                        ? "border-primary/40 bg-primary/[0.03]"
                        : "border-border bg-card"
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-heading text-body-sm font-bold ${
                          s.n === current
                            ? "bg-primary text-primary-foreground"
                            : s.n < current
                            ? "bg-success text-success-foreground"
                            : "bg-surface text-petrol"
                        }`}
                      >
                        {s.n}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-heading text-body-lg font-semibold text-petrol">{s.title}</h3>
                        <p className="mt-2 text-body leading-relaxed text-muted-foreground">{s.body}</p>
                      </div>
                    </div>
                    {s.tip && (
                      <div className="mt-4">
                        <DicaDaLeila>{s.tip}</DicaDaLeila>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Navegação anterior / próxima etapa */}
      <nav className="mt-8 flex items-center justify-between gap-4" aria-label="Navegação entre etapas">
        <button
          type="button"
          onClick={() => canPrev && goTo(current - 1)}
          disabled={!canPrev}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border px-5 text-body-sm font-medium text-petrol transition-colors hover:border-primary/40 hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40 focus-ring"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
          Anterior
        </button>
        <span className="text-caption text-muted-foreground">
          {canNext ? `Próxima: etapa ${current + 1}` : "Última etapa"}
        </span>
        <button
          type="button"
          onClick={() => canNext && goTo(current + 1)}
          disabled={!canNext}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-primary px-5 text-body-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40 focus-ring"
        >
          Próxima
          <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </nav>
    </section>
  );
}