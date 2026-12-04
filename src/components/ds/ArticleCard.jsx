import { ArrowRight } from "lucide-react";
import Badge from "./Badge";

const STATUS_STYLES = {
  Novo: "bg-success/15 text-success-700",
  Atualizado: "bg-primary/10 text-petrol-700",
  Popular: "bg-warning/15 text-warning",
};

/**
 * ArticleCard — card para conteúdos institucionais/artigos do blog.
 * Imagem (slot), categoria, título, meta, nível de leitura e selo de status.
 */
export default function ArticleCard({
  category,
  title,
  excerpt,
  date,
  readTime,
  media,
  level,
  status,
  href = "#",
  className = "",
}) {
  return (
    <article className={`group flex flex-col overflow-hidden rounded-2xl bg-card border border-border/60 shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card-hover ${className}`}>
      {media && (
        <div className="relative aspect-[16/10] w-full overflow-hidden">
          {status && (
            <span className={`absolute left-3 top-3 z-10 inline-flex items-center rounded-full px-2 py-0.5 font-heading text-[0.7rem] font-semibold ${STATUS_STYLES[status] || "bg-surface text-muted-foreground"}`}>
              {status}
            </span>
          )}
          {media}
        </div>
      )}
      <div className="flex flex-1 flex-col p-6 lg:p-7">
        {category && <Badge variant="primary" size="sm" className="w-fit">{category}</Badge>}
        <h3 className="mt-3 font-heading text-h5 font-semibold leading-snug text-petrol-700 text-balance">
          {title}
        </h3>
        {excerpt && <p className="mt-2 text-body-sm leading-relaxed text-muted-foreground text-pretty">{excerpt}</p>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <span className="text-caption text-muted-foreground">
            {date}{readTime ? ` · ${readTime}` : ""}
          </span>
          <div className="flex items-center gap-2">
            {level && <Badge variant="neutral" size="sm">Leitura {level}</Badge>}
            <a href={href} className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-petrol-700 transition-colors hover:text-petrol-600 focus-ring rounded-sm">
              Ler
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" strokeWidth={1.75} />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}