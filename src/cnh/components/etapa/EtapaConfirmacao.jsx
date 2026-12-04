import { Link } from "react-router-dom";
import { CheckCircle2, ArrowRight, CheckCircle, Info } from "lucide-react";

export default function EtapaConfirmacao({ proximaEtapa }) {
  return (
    <div className="rounded-2xl border border-success/30 bg-success/5 p-6">
      <div className="flex items-center gap-2">
        <CheckCircle2 className="h-6 w-6 text-success" />
        <h2 className="font-heading text-lg font-bold text-success">Etapa concluída!</h2>
      </div>
      <p className="mt-2 text-sm text-foreground">
        Você avançou mais um passo na sua habilitação.
      </p>
      <div className="mt-2 flex items-start gap-2 rounded-lg bg-card/60 p-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          Isso registra seu progresso no Minha Primeira CNH. A confirmação
          oficial da etapa deve ser feita nos sistemas do órgão responsável.
        </p>
      </div>
      {proximaEtapa ? (
        <div className="mt-4 rounded-xl bg-card/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Próxima etapa
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            Etapa {proximaEtapa.codigo} — {proximaEtapa.titulo}
          </p>
          <Link
            to={`/minha-primeira-cnh/jornada/etapa/${proximaEtapa.id}`}
            className="mt-3 flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-4 font-heading font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring"
          >
            Continuar
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <Link
          to="/minha-primeira-cnh/jornada"
          className="mt-4 flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-4 font-heading font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring"
        >
          Ver minha jornada
          <CheckCircle className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}