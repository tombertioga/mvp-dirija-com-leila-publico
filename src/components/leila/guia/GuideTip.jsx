import { Lightbulb } from "lucide-react";

/**
 * GuideTip — caixa "Dica da Leila". Reutilizável.
 */
export default function GuideTip({
  title = "Dica da Leila",
  children = "Muitos alunos chegam ansiosos. Entender todas as etapas antes de começar torna o processo muito mais tranquilo.",
}) {
  return (
    <section id="dica" className="py-16 lg:py-20 border-b border-border scroll-mt-24">
      <aside className="rounded-2xl border border-success/30 bg-success/5 p-6 lg:p-7">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-success/15 text-success-700">
            <Lightbulb className="h-5 w-5" strokeWidth={1.75} />
          </span>
          <span className="font-heading text-body font-semibold uppercase tracking-wide text-success-700">{title}</span>
        </div>
        <p className="mt-4 text-body leading-relaxed text-foreground/80">{children}</p>
      </aside>
    </section>
  );
}