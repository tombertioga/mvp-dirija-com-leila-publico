import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ChevronDown, Lock, ChevronRight } from "lucide-react";
import { resolverStatusEtapa } from "@/cnh/lib/jornadaLogic";

/**
 * Encontra o motivo do bloqueio de uma etapa em linguagem simples.
 * Retorna a primeira dependência não satisfeita.
 */
function getMotivoBloqueio(etapa, dependencias, progressosMap, etapas, processo) {
  const etapaDeps = dependencias.filter(
    (d) => d.etapa_codigo === etapa.codigo && d.ativo !== false
  );

  for (const dep of etapaDeps) {
    if (dep.tipo === "RECOMENDADA") continue;
    const depProgresso = progressosMap[dep.etapa_dependencia_codigo];
    const isDone =
      depProgresso?.status === "CONCLUIDA" || depProgresso?.status === "NAO_APLICAVEL";

    const depEtapa = etapas.find((e) => e.codigo === dep.etapa_dependencia_codigo);
    const statusDep = depEtapa
      ? resolverStatusEtapa(depEtapa, depProgresso, dependencias, progressosMap, processo)
      : null;
    if (!isDone && statusDep !== "NAO_APLICAVEL") {
      return {
        depEtapa,
        depCodigo: dep.etapa_dependencia_codigo,
        isCondicional: dep.tipo === "CONDICIONAL",
      };
    }
  }
  return null;
}

/**
 * ChecklistResumido — resumo do status das etapas.
 * Mostra contagens, etapas concluídas (recolhível) e próximas etapas bloqueadas com motivo.
 */
export default function ChecklistResumido({
  grupos,
  etapas,
  dependencias,
  progressosMap,
  processo,
}) {
  const [showConcluidas, setShowConcluidas] = useState(false);

  const concluidas = grupos.concluidas.filter((item) => item.etapa.obrigatoria !== false);
  const atual = grupos.atual;
  const bloqueadas = grupos.proximas.filter((g) => g.status === "BLOQUEADA");
  const atencao = grupos.proximas.filter(
    (g) => g.status === "ATENCAO" || g.status === "AGUARDANDO"
  );

  const proximasToShow = bloqueadas.slice(0, 3);

  return (
    <div className="space-y-4">
      {/* Resumo de contagens */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Seu checklist
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <CountCard icon="✓" label="Concluídas" value={concluidas.length} color="success" />
          <CountCard icon="→" label="Disponível" value={atual.length} color="primary" />
          <CountCard icon="🔒" label="Bloqueadas" value={bloqueadas.length} color="muted" />
          <CountCard icon="⚠️" label="Atenção" value={atencao.length} color="warning" />
        </div>
      </div>

      {/* Etapas concluídas — recolhível */}
      {concluidas.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <button
            onClick={() => setShowConcluidas((v) => !v)}
            className="flex w-full items-center justify-between rounded-lg focus-ring"
          >
            <span className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
              <CheckCircle2 className="h-4 w-4 text-success" strokeWidth={2.2} />
              Etapas concluídas ({concluidas.length})
            </span>
            <ChevronDown
              className={`h-5 w-5 text-muted-foreground transition-transform ${
                showConcluidas ? "rotate-180" : ""
              }`}
            />
          </button>
          {showConcluidas && (
            <ul className="mt-3 space-y-1">
              {concluidas.map((item) => (
                <li key={item.etapa.id}>
                  <Link
                    to={`/minha-primeira-cnh/jornada/etapa/${item.etapa.id}`}
                    className="flex items-center gap-2 rounded-lg p-2 text-sm text-foreground transition-colors hover:bg-surface focus-ring"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-success" strokeWidth={2} />
                    <span className="text-xs font-semibold text-muted-foreground">
                      {item.etapa.codigo}
                    </span>
                    <span className="truncate">{item.etapa.titulo}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* O que vem depois — etapas bloqueadas com motivo */}
      {proximasToShow.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <h2 className="flex items-center gap-2 font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            <Lock className="h-4 w-4" strokeWidth={2.2} />
            O que vem depois
          </h2>
          <div className="mt-3 space-y-3">
            {proximasToShow.map((item) => {
              const motivo = getMotivoBloqueio(
                item.etapa,
                dependencias,
                progressosMap,
                etapas,
                processo
              );
              return (
                <div
                  key={item.etapa.id}
                  className="rounded-xl border border-border bg-surface p-3"
                >
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={2} />
                    <span className="text-xs font-semibold text-muted-foreground">
                      Etapa {item.etapa.codigo}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {item.etapa.titulo}
                  </p>
                  {motivo && (
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {motivo.isCondicional
                        ? `Depende de: ${motivo.depEtapa?.titulo || "etapa anterior"}`
                        : `Você precisa concluir antes: Etapa ${motivo.depCodigo} — ${
                            motivo.depEtapa?.titulo || ""
                          }`}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          {bloqueadas.length > 3 && (
            <Link
              to="/minha-primeira-cnh/jornada"
              className="mt-3 flex items-center gap-1 text-sm font-medium text-primary hover:underline focus-ring rounded-lg"
            >
              Ver todas as etapas
              <ChevronRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

function CountCard({ icon, label, value, color }) {
  const colorClass = {
    success: "text-success",
    primary: "text-primary",
    muted: "text-muted-foreground",
    warning: "text-warning",
  }[color];

  return (
    <div className="rounded-xl border border-border bg-surface p-3 text-center">
      <div className={`text-xl font-bold ${colorClass}`}>{value}</div>
      <div className="mt-0.5 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}