import { Check } from "lucide-react";

/**
 * ProgramCard — card de programa baseado em necessidade do aluno.
 * Sem ícones chamativos; foco em linguagem clara e microinteração sutil.
 */
export default function ProgramCard({ index, title, text, featured = false, className = "" }) {
  return (
    <article
      className={`group flex flex-col rounded-2xl p-7 transition-all duration-300
        hover:-translate-y-2 ${featured ? "bg-primary text-primary-foreground" : "bg-card border border-border/60 shadow-card hover:shadow-card-hover text-foreground"} ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className={`font-heading text-caption font-semibold ${featured ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
          0{index}
        </span>
        {featured && (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-caption font-medium text-primary-foreground">
            <Check className="h-3 w-3" strokeWidth={2} /> Popular
          </span>
        )}
      </div>

      <h3 className={`mt-4 font-heading text-h5 font-semibold leading-snug ${featured ? "text-primary-foreground" : "text-petrol-700"}`}>
        {title}
      </h3>
      <p className={`mt-3 text-body leading-relaxed ${featured ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
        {text}
      </p>

      <span
        className={`mt-6 inline-block h-px w-10 transition-all duration-300 group-hover:w-16 ${
          featured ? "bg-white/40 group-hover:bg-white/70" : "bg-primary/30 group-hover:bg-primary/60"
        }`}
        aria-hidden="true"
      />
    </article>
  );
}