import { ArrowRight } from "lucide-react";

/**
 * CategoryCard — card reutilizável de categoria do Centro de Conhecimento.
 * @param {{ icon?: React.ComponentType<any>, title: string, description: string, count?: string|number|null, onSelect: () => void, href?: string, accent?: string }} props
 */
export default function CategoryCard({
  icon: Icon,
  title,
  description,
  count = "0",
  onSelect,
  href,
  accent = "#0E7C8B",
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Explorar assunto: ${title}`}
      className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-card text-left shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover focus-ring"
    >
      <span aria-hidden className="block h-1 w-full" style={{ backgroundColor: accent }} />
      <div className="flex flex-1 flex-col p-6">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-petrol">
          {Icon && <Icon className="h-6 w-6" strokeWidth={1.6} />}
        </span>
        <h3 className="mt-5 font-heading text-h5 font-semibold text-petrol-700">{title}</h3>
        <p className="mt-2 flex-1 text-body-sm leading-relaxed text-muted-foreground">{description}</p>
        <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
          {count !== null && count !== undefined && <span className="text-caption text-muted-foreground">{count} artigos</span>}
          <span className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-petrol-700 transition-colors group-hover:text-petrol-600">
            Explorar
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={1.75} />
          </span>
        </div>
      </div>
    </button>
  );
}