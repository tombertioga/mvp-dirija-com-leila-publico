import { Link } from "react-router-dom";
import { ChevronRight, AlertCircle } from "lucide-react";

export default function ProblemaCard({ problema }) {
  return (
    <Link
      to={`/minha-primeira-cnh/problemas/${problema.slug}`}
      className="block rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-card-hover focus-ring lg:p-6"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" strokeWidth={1.8} />
        <div className="flex-1">
          <h3 className="font-heading text-base font-bold text-foreground">
            {problema.titulo}
          </h3>
          {problema.resumo && (
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {problema.resumo}
            </p>
          )}
          {problema.categoria && (
            <span className="mt-2 inline-block rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              {problema.categoria}
            </span>
          )}
        </div>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
      </div>
    </Link>
  );
}