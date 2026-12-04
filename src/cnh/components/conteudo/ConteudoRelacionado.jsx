import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import TipoBadge from "./TipoBadge";

export default function ConteudoRelacionado({ conteudos }) {
  if (!conteudos || conteudos.length === 0) return null;

  return (
    <section>
      <h2 className="font-heading text-xl font-bold text-foreground">
        Conteúdos relacionados
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {conteudos.map((c) => (
          <Link
            key={c.id}
            to={`/minha-primeira-cnh/duvidas/${c.slug}`}
            className="group rounded-xl border border-border bg-card p-4 transition-shadow hover:shadow-soft focus-ring"
          >
            <TipoBadge tipo={c.tipo} />
            <h3 className="mt-2 font-heading text-sm font-semibold leading-snug text-foreground group-hover:text-primary">
              {c.titulo}
            </h3>
            {c.resumo && (
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{c.resumo}</p>
            )}
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary">
              Ler <ChevronRight className="h-3 w-3" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}