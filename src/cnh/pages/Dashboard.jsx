import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { loadJornadaData } from "@/cnh/lib/cnhApi";
import { encontrarProximoPasso, agruparEtapas } from "@/cnh/lib/jornadaLogic";
import { isCategoriaDupla, CATEGORIA_EMOJIS } from "@/cnh/lib/categoriasDisponiveis";
import { Loader2, Map, ChevronRight, Award } from "lucide-react";
import CardContinue from "@/cnh/components/dashboard/CardContinue";
import Progresso from "@/cnh/components/dashboard/Progresso";
import ChecklistResumido from "@/cnh/components/dashboard/ChecklistResumido";
import AcessoRapido from "@/cnh/components/dashboard/AcessoRapido";
import AlertasImportantes from "@/cnh/components/dashboard/AlertasImportantes";
import ContatoLeila from "@/cnh/components/dashboard/ContatoLeila";
import CentralAjudaCta from "@/cnh/components/dashboard/CentralAjudaCta";

const CATEGORIA_SIMPLES = {
  A: "Moto",
  B: "Carro",
  "A/B": "Moto + Carro",
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const u = await base44.auth.me();
        setUser(u);
        const jornadaData = await loadJornadaData();
        if (!jornadaData.processo) {
          navigate("/minha-primeira-cnh/onboarding", { replace: true });
          return;
        }
        setData(jornadaData);
      } catch (err) {
        console.error("Falha ao carregar a jornada da CNH:", err);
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
          const currentUser = await base44.auth.me();
          setUser(currentUser);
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

  const { processo, etapas, progressosMap, dependencias, progressos } = data;
  const grupos = agruparEtapas(etapas, progressosMap, dependencias, processo);
  const proximo = encontrarProximoPasso(etapas, progressosMap, dependencias, processo);

  const categoriaCodigo = processo.categoria_codigo || "—";
  const categoriaEmoji = CATEGORIA_EMOJIS[categoriaCodigo] || "🚗";
  const categoriaSimples = CATEGORIA_SIMPLES[categoriaCodigo] || "";
  const primeiroNome = user?.full_name?.split(" ")[0] || "você";

  // Processo concluído: sem etapas disponíveis, sem bloqueadas, com pelo menos uma concluída
  const etapasObrigatoriasConcluidas =
    grupos.concluidas.filter((item) => item.etapa.obrigatoria !== false).length > 0;
  const isConcluido =
    grupos.atual.length === 0 &&
    grupos.proximas.length === 0 &&
    etapasObrigatoriasConcluidas;

  // CTA Leila: quando a próxima etapa envolve aulas práticas ou forma não definida
  const showLeilaCta =
    proximo?.etapa?.codigo === "14" ||
    proximo?.etapa?.codigo === "15" ||
    processo.forma_curso_pratico === "NAO_DEFINIDO";

  // ===== ESTADO: PROCESSO CONCLUÍDO =====
  if (isConcluido) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border-2 border-success/30 bg-success/5 p-8 text-center shadow-soft">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-success/10">
            <Award className="h-8 w-8 text-success" strokeWidth={2} />
          </div>
          <h1 className="font-heading text-2xl font-bold text-foreground">
            Parabéns! 🎉
          </h1>
          <p className="mt-2 text-muted-foreground">
            Você concluiu as etapas da sua primeira habilitação.
          </p>

          <div className="mt-6 space-y-3 text-left">
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-semibold text-foreground">Acesse sua CNH digital</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Sua CNH digital está disponível no aplicativo CNH do Brasil. É gratuita e tem o
                mesmo valor da CNH física.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4">
              <p className="text-sm font-semibold text-foreground">Sobre sua PPD</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Você recebeu a Permissão para Dirigir (PPD), que vale por 1 ano. Se não cometer
                infrações graves ou gravíssimas, ela vira a CNH definitiva automaticamente.
              </p>
            </div>
          </div>

          <Link
            to="/minha-primeira-cnh/jornada"
            className="mt-6 inline-flex min-h-[48px] items-center justify-center rounded-xl border border-border bg-card px-6 font-medium text-foreground transition-colors hover:bg-surface focus-ring"
          >
            Ver jornada completa
          </Link>
        </div>
      </div>
    );
  }

  // ===== ESTADO: DASHBOARD NORMAL =====
  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Saudação */}
      <div>
        <h1 className="font-heading text-[1.65rem] font-bold leading-tight text-foreground sm:text-2xl">
          Olá, {primeiroNome}! 👋
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Vamos continuar sua primeira habilitação?
        </p>
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Categoria
          </p>
          <div className="mt-1 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2">
            <span className="text-lg">{categoriaEmoji}</span>
            <span className="text-sm font-semibold text-primary">
              {categoriaCodigo} — {categoriaSimples}
            </span>
          </div>
        </div>
      </div>

      {/* Desktop: layout em duas áreas */}
      <div className="grid gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* ÁREA PRINCIPAL */}
        <div className="min-w-0 space-y-5 sm:space-y-6">
          <CardContinue proximo={proximo} />
          <Progresso
            processo={processo}
            etapas={etapas}
            progressos={progressos}
            dependencias={dependencias}
          />
          <ChecklistResumido
            grupos={grupos}
            etapas={etapas}
            dependencias={dependencias}
            progressosMap={progressosMap}
            processo={processo}
          />
          <Link
            to="/minha-primeira-cnh/jornada"
            className="flex items-center justify-between rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 focus-ring"
          >
            <div className="flex items-center gap-3">
              <Map className="h-5 w-5 text-primary" strokeWidth={2} />
              <span className="font-medium text-foreground">Ver jornada completa</span>
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </Link>
        </div>

        {/* ÁREA SECUNDÁRIA */}
        <div className="min-w-0 space-y-5 sm:space-y-6">
          <AlertasImportantes grupos={grupos} />
          <AcessoRapido />
          <CentralAjudaCta />
          <ContatoLeila show={showLeilaCta} />
        </div>
      </div>
    </div>
  );
}