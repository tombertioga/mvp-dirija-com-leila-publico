import { Link } from "react-router-dom";
import { ChevronRight, CheckCircle2, Lock } from "lucide-react";

/**
 * CardContinue — "Você está aqui"
 * Elemento visual mais importante do Dashboard.
 * Mostra a próxima etapa liberada com botão CONTINUAR.
 */
export default function CardContinue({ proximo }) {
  if (!proximo) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-heading font-semibold text-foreground">
              Não há etapa liberada no momento
            </p>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Confira o que vem abaixo para entender o que falta, ou veja sua jornada completa.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { etapa } = proximo;

  return (
    <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 shadow-soft sm:border-2 sm:p-6">
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
          <CheckCircle2 className="h-5 w-5 text-primary" strokeWidth={2.2} />
        </span>
        <span className="text-sm font-semibold uppercase tracking-wide text-primary">
          Você está aqui
        </span>
      </div>

      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Etapa {etapa.codigo}
      </p>
      <h2 className="mt-1 font-heading text-lg font-bold leading-snug text-foreground sm:text-xl">
        {etapa.titulo}
      </h2>
      {etapa.resumo && (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {etapa.resumo}
        </p>
      )}

      <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-primary">
        <CheckCircle2 className="h-4 w-4" strokeWidth={2.2} />
        Esta etapa já está liberada.
      </p>

      <Link
        to={`/minha-primeira-cnh/jornada/etapa/${etapa.id}`}
        className="mt-4 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-primary px-5 font-heading font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 focus-ring active:scale-[0.99] sm:px-6"
      >
        CONTINUAR
        <ChevronRight className="ml-2 h-5 w-5" />
      </Link>
    </div>
  );
}