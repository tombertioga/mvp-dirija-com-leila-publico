import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loadJornadaData } from "@/cnh/lib/cnhApi";
import { agruparEtapas } from "@/cnh/lib/jornadaLogic";
import StepCard from "@/cnh/components/StepCard";
import { Loader2, CheckCircle2, ArrowRight, Lock } from "lucide-react";

export default function Jornada() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const jornadaData = await loadJornadaData();
        if (!jornadaData.processo) {
          navigate("/minha-primeira-cnh/onboarding", { replace: true });
          return;
        }
        setData(jornadaData);
      } catch (err) {
        console.error("Falha ao carregar a jornada:", err);
        setLoadError("Não foi possível carregar sua jornada agora. Verifique sua conexão e tente novamente.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [navigate]);

  useEffect(() => {
      const refresh = async () => {
        try {
          const latest = await loadJornadaData();
          if (latest.processo) setData(latest);
          else navigate("/minha-primeira-cnh/onboarding", { replace: true });
        } catch (err) {
          setLoadError("Não foi possível atualizar agora. Verifique sua conexão e tente novamente.");
        } finally {
          window.dispatchEvent(new CustomEvent("cnh:refresh-complete"));
        }
      };
      window.addEventListener("cnh:pull-to-refresh", refresh);
      return () => window.removeEventListener("cnh:pull-to-refresh", refresh);
    }, [navigate]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-6 text-center shadow-soft">
        <h1 className="font-heading text-xl font-bold text-foreground">Não foi possível carregar sua jornada</h1>
        <p className="mt-2 text-sm text-muted-foreground">{loadError || "Os dados da sua jornada ainda não estão disponíveis."}</p>
        <button type="button" onClick={() => window.location.reload()} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground focus-ring">Tentar novamente</button>
      </div>
    );
  }

  const { etapas, progressosMap, dependencias, processo } = data;
  const grupos = agruparEtapas(etapas, progressosMap, dependencias, processo);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-foreground">Minha Jornada</h1>
        <p className="mt-1 text-muted-foreground">
          Acompanhe cada etapa da sua primeira habilitação.
        </p>
      </div>

      {/* ATUAL */}
      {grupos.atual.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <ArrowRight className="h-4 w-4 text-primary" strokeWidth={2.2} />
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-primary">
              Agora
            </h2>
          </div>
          <div className="space-y-3">
            {grupos.atual.map((item) => (
              <StepCard
                key={item.etapa.id}
                etapa={item.etapa}
                status={item.status}
                progresso={item.progresso}
                to={`/minha-primeira-cnh/jornada/etapa/${item.etapa.id}`}
              />
            ))}
          </div>
        </section>
      )}

      {/* CONCLUÍDAS */}
      {grupos.concluidas.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-success" strokeWidth={2.2} />
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-success">
              Concluídas ({grupos.concluidas.length})
            </h2>
          </div>
          <div className="space-y-3">
            {grupos.concluidas.map((item) => (
              <StepCard
                key={item.etapa.id}
                etapa={item.etapa}
                status={item.status}
                progresso={item.progresso}
                to={`/minha-primeira-cnh/jornada/etapa/${item.etapa.id}`}
              />
            ))}
          </div>
        </section>
      )}

      {/* PRÓXIMAS */}
      {grupos.proximas.length > 0 && (
        <section>
          <div className="mb-3 flex items-center gap-2">
            <Lock className="h-4 w-4 text-muted-foreground" strokeWidth={2.2} />
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Próximas etapas
            </h2>
          </div>
          <div className="space-y-3">
            {grupos.proximas.map((item) => (
              <StepCard
                key={item.etapa.id}
                etapa={item.etapa}
                status={item.status}
                progresso={item.progresso}
                to={item.status === "BLOQUEADA" ? null : `/minha-primeira-cnh/jornada/etapa/${item.etapa.id}`}
              />
            ))}
          </div>
        </section>
      )}

      {/* ETAPAS OPCIONAIS */}
      {grupos.opcionais?.length > 0 && (
        <section>
          <div className="mb-3">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Opcional — você decide se quer fazer
            </h2>
          </div>
          <div className="space-y-3">
            {grupos.opcionais.map((item) => (
              <StepCard
                key={item.etapa.id}
                etapa={item.etapa}
                status={item.status}
                progresso={item.progresso}
                to={`/minha-primeira-cnh/jornada/etapa/${item.etapa.id}`}
              />
            ))}
          </div>
        </section>
      )}

      {/* NÃO APLICÁVEIS */}
      {grupos.naoAplicaveis.length > 0 && (
        <section>
          <div className="mb-3">
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Não se aplica
            </h2>
          </div>
          <div className="space-y-3">
            {grupos.naoAplicaveis.map((item) => (
              <StepCard
                key={item.etapa.id}
                etapa={item.etapa}
                status={item.status}
                progresso={item.progresso}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}