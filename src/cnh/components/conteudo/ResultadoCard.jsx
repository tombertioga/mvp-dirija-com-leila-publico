import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import TipoBadge from "./TipoBadge";
import { CATEGORIA_LABELS } from "@/cnh/lib/conteudoMetadata";

export default function ResultadoCard({ conteudo, etapaNome = "" }) {
  return (
    <article className="rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-soft lg:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <TipoBadge tipo={conteudo.tipo} />
        {etapaNome && (
          <span className="text-xs font-medium text-muted-foreground">
            Etapa: {etapaNome}
          </span>
        )}
        {conteudo.categoria_cnh && conteudo.categoria_cnh !== "TODAS" && (
          <span className="text-xs font-medium text-muted-foreground">
            {CATEGORIA_LABELS[conteudo.categoria_cnh] || conteudo.categoria_cnh}
          </span>
        )}
      </div>

      <h3 className="mt-3 font-heading text-lg font-bold leading-tight text-foreground">
        {conteudo.titulo}
      </h3>

      {conteudo.resumo && (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {conteudo.resumo}
        </p>
      )}

      <Link
        to={`/minha-primeira-cnh/duvidas/${conteudo.slug}`}
        className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary/80 focus-ring rounded-lg"
      >
        Ler resposta
        <ChevronRight className="h-4 w-4" />
      </Link>
    </article>
  );
}