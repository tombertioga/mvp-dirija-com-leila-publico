import { calcularProgresso, resolverStatusEtapa } from "@/cnh/lib/jornadaLogic";
import { isCategoriaDupla } from "@/cnh/lib/categoriasDisponiveis";
import { TrendingUp } from "lucide-react";

/**
 * Progresso — barra de progresso + contagem de etapas.
 * Para A/B, mostra também formação A e formação B separadamente.
 * Etapas comuns (TODAS) contam uma única vez no progresso geral.
 */
export default function Progresso({ processo, etapas, progressos, dependencias }) {
  const percentual = calcularProgresso(progressos, etapas, dependencias, processo);
  const isDupla = isCategoriaDupla(processo.categoria_codigo);
  const progressosMap = Object.fromEntries(progressos.map((item) => [item.etapa_codigo, item]));
  const etapasAplicaveis = etapas.filter((etapa) => {
    if (etapa.obrigatoria === false) return false;
    return resolverStatusEtapa(
      etapa,
      progressosMap[etapa.codigo],
      dependencias,
      progressosMap,
      processo
    ) !== "NAO_APLICAVEL";
  });
  const concluidas = etapasAplicaveis.filter((etapa) =>
    progressosMap[etapa.codigo]?.status === "CONCLUIDA"
  ).length;
  const total = etapasAplicaveis.length;

  const progressoA = isDupla
    ? calcularProgresso(
        progressos.filter((p) => {
          const e = etapas.find((et) => et.codigo === p.etapa_codigo);
          return e && e.obrigatoria !== false && (e.categoria === "A" || e.categoria === "A_B" || e.categoria === "TODAS");
        }),
        etapas,
        dependencias,
        processo
      )
    : 0;

  const progressoB = isDupla
    ? calcularProgresso(
        progressos.filter((p) => {
          const e = etapas.find((et) => et.codigo === p.etapa_codigo);
          return e && e.obrigatoria !== false && (e.categoria === "B" || e.categoria === "A_B" || e.categoria === "TODAS");
        }),
        etapas,
        dependencias,
        processo
      )
    : 0;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" strokeWidth={2} />
          <span className="font-heading font-semibold text-foreground">
            {isDupla ? "Progresso geral" : "Seu progresso"}
          </span>
        </div>
        <span className="shrink-0 font-heading text-xl font-bold tabular-nums text-primary sm:text-2xl">{percentual}%</span>
      </div>

      <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${percentual}%` }}
        />
      </div>

      <p className="mt-2 text-sm text-muted-foreground">
        Você já concluiu{" "}
        <span className="font-semibold text-foreground">{concluidas}</span> de {total} etapas da
        sua habilitação.
      </p>

      {isDupla && (
        <div className="mt-5 border-t border-border pt-5">
          {etapas.some((etapa) => ["A", "B", "A_B"].includes(etapa.categoria)) ? (
            <div className="space-y-4">
              <FormacaoBar label="🏍️ Formação A — Moto" percentual={progressoA} />
              <FormacaoBar label="🚗 Formação B — Carro" percentual={progressoB} />
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">
              As etapas atuais são compartilhadas entre Moto e Carro. O progresso das duas formações é igual nesta fase; o acompanhamento separado será exibido quando as atividades específicas de cada categoria estiverem configuradas.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function FormacaoBar({ label, percentual }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">{label}</span>
        <span className="text-sm font-bold text-primary">{percentual}%</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary/70 transition-all duration-500"
          style={{ width: `${percentual}%` }}
        />
      </div>
    </div>
  );
}