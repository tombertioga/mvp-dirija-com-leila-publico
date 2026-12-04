import { CheckCircle2, ArrowRightCircle, Lock, AlertTriangle } from "lucide-react";

export default function StatusBox({ status, pendingDeps }) {
  if (status === "CONCLUIDA") {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-success/30 bg-success/5 p-4">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
        <p className="text-sm font-medium text-success">Você já concluiu esta etapa.</p>
      </div>
    );
  }

  if (status === "DISPONIVEL" || status === "EM_ANDAMENTO") {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-primary/20 bg-primary/5 p-4">
        <ArrowRightCircle className="h-5 w-5 shrink-0 text-primary" />
        <p className="text-sm font-medium text-primary">Você pode fazer esta etapa agora.</p>
      </div>
    );
  }

  if (status === "BLOQUEADA" && pendingDeps && pendingDeps.length > 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <Lock className="h-5 w-5 shrink-0 text-muted-foreground" />
          <p className="font-heading text-sm font-semibold text-foreground">
            Esta etapa ainda não está disponível.
          </p>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Para liberar esta etapa, você precisa concluir:
        </p>
        <ul className="mt-2 space-y-1">
          {pendingDeps.map((dep) => (
            <li key={dep.codigo} className="flex items-center gap-2 text-sm text-foreground">
              <span className="text-muted-foreground">○</span>
              <span>
                Etapa {dep.codigo} — {dep.titulo}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm font-medium text-primary">
          Conclua a etapa {pendingDeps[0].codigo} para liberar esta etapa.
        </p>
      </div>
    );
  }

  if (status === "AGUARDANDO" || status === "ATENCAO") {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-warning/30 bg-warning/5 p-4">
        <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
        <p className="text-sm font-medium text-foreground">Esta etapa precisa de atenção.</p>
      </div>
    );
  }

  return null;
}