import { Lightbulb } from "lucide-react";

/**
 * Dica da Leila — caixa reutilizável com ícone e foto pequena opcional.
 * @param {{ title?: string, photo?: import("react").ReactNode, children?: import("react").ReactNode }} props
 */
export default function DicaDaLeila({
  title = "Dica da Leila",
  photo,
  children = "Entender todas as etapas antes de começar deixa o processo muito mais tranquilo. Se surgir dúvida, me chame no WhatsApp.",
}) {
  return (
    <aside className="flex gap-5 rounded-2xl border border-success/30 bg-success/5 p-6 lg:p-7">
      <div className="flex flex-col items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-success/15 text-success-700">
          <Lightbulb className="h-6 w-6" strokeWidth={1.75} />
        </span>
        {photo && <div className="h-16 w-16 overflow-hidden rounded-full bg-surface">{photo}</div>}
      </div>
      <div className="min-w-0">
        <span className="font-heading text-overline font-semibold uppercase tracking-wide text-success-700">{title}</span>
        <p className="mt-2 text-body leading-relaxed text-foreground/80">{children}</p>
      </div>
    </aside>
  );
}