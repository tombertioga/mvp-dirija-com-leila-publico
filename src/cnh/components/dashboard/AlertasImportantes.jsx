import { AlertTriangle, Clock, ShieldAlert } from "lucide-react";

/**
 * AlertasImportantes — alertas contextuais baseados em dados existentes.
 * Não inventa alertas: deriva do status das etapas e conteúdo cadastrado.
 */
export default function AlertasImportantes({ grupos }) {
  const alertas = [];

  // 1. Exame toxicológico disponível — alerta sobre validade de 90 dias
  const toxico = grupos.atual.find((g) => g.etapa.codigo === "18");
  if (toxico) {
    alertas.push({
      Icon: ShieldAlert,
      title: "Exame toxicológico",
      message: "O resultado tem validade de 90 dias. Não faça com muita antecedência.",
    });
  }

  // 2. Etapas com status ATENCAO
  grupos.proximas
    .filter((g) => g.status === "ATENCAO")
    .forEach((item) => {
      alertas.push({
        Icon: AlertTriangle,
        title: item.etapa.titulo,
        message: "Esta etapa precisa da sua atenção.",
      });
    });

  // 3. Etapas com status AGUARDANDO
  grupos.proximas
    .filter((g) => g.status === "AGUARDANDO")
    .forEach((item) => {
      alertas.push({
        Icon: Clock,
        title: item.etapa.titulo,
        message: "Você está aguardando algo nesta etapa.",
      });
    });

  if (alertas.length === 0) return null;

  return (
    <div className="rounded-2xl border border-warning/30 bg-warning/5 p-5">
      <h2 className="flex items-center gap-2 font-heading text-sm font-semibold uppercase tracking-wide text-warning">
        <AlertTriangle className="h-4 w-4" strokeWidth={2.2} />
        Fique atento
      </h2>
      <div className="mt-3 space-y-3">
        {alertas.map((alert, i) => {
          const Icon = alert.Icon;
          return (
            <div key={i} className="flex items-start gap-2 rounded-lg bg-card/60 p-3">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-warning" strokeWidth={2} />
              <div>
                <p className="text-sm font-semibold text-foreground">{alert.title}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{alert.message}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}