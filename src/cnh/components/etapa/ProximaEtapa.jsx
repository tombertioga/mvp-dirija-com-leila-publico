import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function ProximaEtapa({ etapa }) {
  if (!etapa) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h2 className="font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        O que acontece depois?
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Depois de concluir esta etapa, você poderá seguir para:
      </p>
      <Link
        to={`/minha-primeira-cnh/jornada/etapa/${etapa.id}`}
        className="mt-3 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 transition-colors hover:border-primary/40 focus-ring"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <ArrowRight className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wide text-primary">
            Etapa {etapa.codigo}
          </span>
          <p className="truncate font-heading text-sm font-semibold text-foreground">
            {etapa.titulo}
          </p>
        </div>
      </Link>
    </div>
  );
}