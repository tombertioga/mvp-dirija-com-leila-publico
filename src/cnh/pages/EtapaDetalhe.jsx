import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  loadJornadaData,
  loadEtapaDetalheData,
  marcarEtapaConcluida,
  atualizarProgressoProcesso,
  atualizarFormaCursoTeorico,
  atualizarDataInicioProcesso,
} from "@/cnh/lib/cnhApi";
import { encontrarProximaEtapa, resolverStatusEtapa, STATUS_META, TIPO_META } from "@/cnh/lib/jornadaLogic";
import SecaoEtapa from "@/cnh/components/etapa/SecaoEtapa";
import CustosEtapa from "@/cnh/components/etapa/CustosEtapa";
import DocumentosEtapa from "@/cnh/components/etapa/DocumentosEtapa";
import ComoFazerPassos from "@/cnh/components/etapa/ComoFazerPassos";
import OndeFazerBox from "@/cnh/components/etapa/OndeFazerBox";
import ProximaEtapa from "@/cnh/components/etapa/ProximaEtapa";
import FonteOficialBox from "@/cnh/components/etapa/FonteOficialBox";
import CategoriaBadge from "@/cnh/components/etapa/CategoriaBadge";
import EtapaConfirmacao from "@/cnh/components/etapa/EtapaConfirmacao";
import StatusBox from "@/cnh/components/etapa/StatusBox";
import CategoriaContexto from "@/cnh/components/etapa/CategoriaContexto";
import AcompanhamentoPraticaAB from "@/cnh/components/etapa/AcompanhamentoPraticaAB";
import EtapaNavegacao from "@/cnh/components/etapa/EtapaNavegacao";
import ContatoLeila from "@/cnh/components/dashboard/ContatoLeila";
import CentralAjudaCta from "@/cnh/components/dashboard/CentralAjudaCta";
import {
  ChevronLeft,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  Lock,
  Info,
  Lightbulb,
  ListChecks,
  Clock,
  HelpCircle,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

export default function EtapaDetalhe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [related, setRelated] = useState({ documentos: [], custos: [], problemas: [], fontes: [], fonteEtapa: null });
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [justConcluded, setJustConcluded] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [dataInicioEditada, setDataInicioEditada] = useState("");
  const [error, setError] = useState("");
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
        const etapa = jornadaData.etapas.find((e) => e.id === id);
        if (etapa) {
          const relatedData = await loadEtapaDetalheData(etapa.codigo, etapa.fonte_id);
          setRelated(relatedData);
        }
      } catch (err) {
        console.error("Falha ao carregar os detalhes da etapa:", err);
        setLoadError("Não foi possível carregar esta etapa agora. Verifique sua conexão e tente novamente.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [navigate, id]);

  useEffect(() => {
    const refresh = async () => {
      try {
        const newData = await loadJornadaData();
        setData(newData);
        const etapaAtual = newData.etapas.find((item) => item.id === id);
        if (etapaAtual) setRelated(await loadEtapaDetalheData(etapaAtual.codigo, etapaAtual.fonte_id));
      } catch (err) {
        setError("Não foi possível atualizar agora. Verifique sua conexão e tente novamente.");
      } finally {
        window.dispatchEvent(new CustomEvent("cnh:refresh-complete"));
      }
    };
    window.addEventListener("cnh:pull-to-refresh", refresh);
    return () => window.removeEventListener("cnh:pull-to-refresh", refresh);
  }, [id]);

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
        <h1 className="font-heading text-xl font-bold text-foreground">Não foi possível carregar esta etapa</h1>
        <p className="mt-2 text-sm text-muted-foreground">{loadError || "Os dados da etapa ainda não estão disponíveis."}</p>
        <button type="button" onClick={() => window.location.reload()} className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground focus-ring">Tentar novamente</button>
      </div>
    );
  }

  const { etapas, progressosMap, dependencias, processo } = data;
  const etapa = etapas.find((e) => e.id === id);

  if (!etapa) {
    return (
      <div className="py-16 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-muted-foreground" />
        <p className="mt-4 font-heading text-lg font-semibold text-foreground">
          Não encontramos esta etapa.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Volte para sua jornada para continuar.
        </p>
        <Link
          to="/minha-primeira-cnh/jornada"
          className="mt-4 inline-flex min-h-[48px] items-center justify-center rounded-xl bg-primary px-6 font-heading font-semibold text-primary-foreground hover:bg-primary/90 focus-ring"
        >
          Voltar para jornada
        </Link>
      </div>
    );
  }

  const progresso = progressosMap[etapa.codigo];
  const status = resolverStatusEtapa(etapa, progresso, dependencias, progressosMap, processo);
  const statusMeta = STATUS_META[status] || STATUS_META.NAO_INICIADA;
  const tipoMeta = TIPO_META[etapa.tipo] || TIPO_META.INFORMATIVA;

  const proximaEtapa = encontrarProximaEtapa(
    etapas,
    etapa.codigo,
    progressosMap,
    dependencias,
    processo
  );

  const etapaDeps = dependencias.filter((d) => d.etapa_codigo === etapa.codigo && d.ativo !== false);
  const dependenciasInfo = etapaDeps.map((dep) => {
    const depEtapa = etapas.find((e) => e.codigo === dep.etapa_dependencia_codigo);
    const depProgresso = progressosMap[dep.etapa_dependencia_codigo];
    return { ...dep, etapa: depEtapa, concluida: depProgresso?.status === "CONCLUIDA" };
  });

  const pendingDeps = dependenciasInfo
    .filter((dep) => {
      if (dep.concluida || dep.tipo === "RECOMENDADA") return false;
      if (!dep.etapa) return true;
      const statusDep = resolverStatusEtapa(
        dep.etapa,
        progressosMap[dep.etapa_dependencia_codigo],
        dependencias,
        progressosMap,
        processo
      );
      return statusDep !== "NAO_APLICAVEL";
    })
    .map((dep) => ({
      codigo: dep.etapa_dependencia_codigo,
      titulo: dep.etapa?.titulo || dep.etapa_dependencia_codigo,
    }));

  const fonteOficial = related.fonteEtapa || related.fontes.find((f) => f.nome === etapa.fonte_id);
  const modalidadeTeoricaPendente =
    etapa.codigo === "09" &&
    !["CNH_BRASIL", "AUTOESCOLA"].includes(processo.forma_curso_teorico);
  const dataInicioPendente = etapa.codigo === "18" && !processo.data_inicio_processo;
  const showCtaLeila = etapa.tipo === "AULA" || ["14", "15", "16"].includes(etapa.codigo);
  const isABPratica = etapa.codigo === "15" &&
    ["A_B", "A/B"].includes((processo.categoria_codigo || "").toUpperCase());

  async function handleSelecionarModalidadeTeorica(forma) {
    setUpdating(true);
    setError("");
    try {
      await atualizarFormaCursoTeorico(processo.id, forma);
      const newData = await loadJornadaData();
      setData(newData);
      window.dispatchEvent(new CustomEvent("cnh:refresh-complete"));
    } catch (err) {
      setError(err.message || "Não foi possível salvar a modalidade do curso teórico.");
    } finally {
      setUpdating(false);
    }
  }

  async function handleSalvarDataInicio() {
    setUpdating(true);
    setError("");
    try {
      await atualizarDataInicioProcesso(processo.id, dataInicioEditada);
      const newData = await loadJornadaData();
      setData(newData);
      window.dispatchEvent(new CustomEvent("cnh:refresh-complete"));
    } catch (err) {
      setError(err.message || "Não foi possível salvar a data de início do processo.");
    } finally {
      setUpdating(false);
    }
  }

  async function handleConfirmarConclusao() {
    if (!progresso?.id) {
      setError("Não foi possível localizar o registro desta etapa. Atualize a página antes de tentar novamente.");
      setConfirming(false);
      return;
    }

    setUpdating(true);
    setError("");
    const previousData = data;
    let conclusaoSalva = false;
    const today = new Date().toISOString().slice(0, 10);
    // Optimistic UI: reflect completion immediately, and roll back if the server rejects it.
    setData((current) => ({
      ...current,
      progressosMap: {
        ...current.progressosMap,
        [etapa.codigo]: { ...current.progressosMap[etapa.codigo], status: "CONCLUIDA", percentual: 100, data_conclusao: today },
      },
      progressos: current.progressos.map((item) => item.id === progresso.id
        ? { ...item, status: "CONCLUIDA", percentual: 100, data_conclusao: today }
        : item),
    }));
    setConfirming(false);
    setJustConcluded(true);
    try {
      await marcarEtapaConcluida(progresso.id);
      conclusaoSalva = true;

      // A conclusão já foi persistida. Falhas na atualização do resumo ou na releitura
      // não devem desfazer visualmente uma gravação que o servidor aceitou.
      try {
        await atualizarProgressoProcesso(processo.id);
        const newData = await loadJornadaData();
        setData(newData);
        window.dispatchEvent(new CustomEvent("cnh:refresh-complete"));
      } catch (refreshErr) {
        console.error("Etapa salva, mas houve falha ao atualizar os dados da jornada:", refreshErr);
        setError("Etapa salva com sucesso, mas não foi possível atualizar todos os dados agora. Atualize a página para conferir.");
      }
    } catch (err) {
      if (!conclusaoSalva) {
        setData(previousData);
        setJustConcluded(false);
        setError(err.message || "Não foi possível salvar. Tente novamente.");
      } else {
        setError("Etapa salva com sucesso, mas houve uma falha ao atualizar a jornada. Atualize a página para conferir.");
      }
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* Voltar */}
      <Link
        to="/minha-primeira-cnh/jornada"
        className="flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary focus-ring rounded-sm"
      >
        <ChevronLeft className="h-4 w-4" />
        Voltar para minha jornada
      </Link>

      {/* Cabeçalho */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            Etapa {etapa.codigo}
          </span>
          <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
            {tipoMeta.label}
          </span>
          <CategoriaBadge categoriaCodigo={processo.categoria_codigo} />
        </div>
        <h1 className="mt-3 font-heading text-2xl font-bold text-foreground">{etapa.titulo}</h1>
        {etapa.subtitulo && <p className="mt-1 text-muted-foreground">{etapa.subtitulo}</p>}
        <div className="mt-4">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${
              status === "CONCLUIDA"
                ? "bg-success/10 text-success"
                : status === "DISPONIVEL"
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {status === "CONCLUIDA" && <CheckCircle2 className="h-4 w-4" />}
            {status === "BLOQUEADA" && <Lock className="h-4 w-4" />}
            {statusMeta.label}
          </span>
        </div>
      </div>

      {dataInicioPendente && (
        <div className="space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-5">
          <h2 className="font-heading text-base font-semibold text-foreground">
            Informe quando seu processo foi iniciado
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            A data determina se o exame toxicológico se aplica à sua primeira habilitação. Use a data real de abertura do processo no Detran, não a data em que começou a usar este aplicativo.
          </p>
          <label htmlFor="data-inicio-processo" className="block text-sm font-medium text-foreground">
            Data de início do processo
          </label>
          <input
            id="data-inicio-processo"
            type="date"
            value={dataInicioEditada}
            onChange={(event) => setDataInicioEditada(event.target.value)}
            max={(() => {
              const hoje = new Date();
              return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
            })()}
            className="w-full rounded-xl border border-input bg-card px-4 py-3 text-foreground focus-ring"
          />
          <button
            type="button"
            onClick={handleSalvarDataInicio}
            disabled={updating || !dataInicioEditada}
            className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground focus-ring disabled:opacity-50"
          >
            {updating ? "Salvando..." : "Salvar data"}
          </button>
        </div>
      )}

      {modalidadeTeoricaPendente && (
        <div className="space-y-3 rounded-2xl border border-primary/20 bg-primary/5 p-5">
          <h2 className="font-heading text-base font-semibold text-foreground">
            Confirme onde você fez o curso teórico
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Essa informação define se a validação desta etapa é necessária. Se ainda não souber, deixe para decidir depois; a jornada manterá a validação pendente até a confirmação.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleSelecionarModalidadeTeorica("CNH_BRASIL")}
              disabled={updating}
              className="flex min-h-[48px] items-center justify-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground focus-ring disabled:opacity-50"
            >
              Fiz pelo aplicativo
            </button>
            <button
              type="button"
              onClick={() => handleSelecionarModalidadeTeorica("AUTOESCOLA")}
              disabled={updating}
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-border bg-card px-4 font-semibold text-foreground focus-ring disabled:opacity-50"
            >
              Fiz em autoescola
            </button>
          </div>
        </div>
      )}

      {/* Status */}
      <StatusBox status={status} pendingDeps={pendingDeps} />

      {/* O que você precisa fazer */}
      {etapa.resumo && (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5">
          <h2 className="font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            O que você precisa fazer
          </h2>
          <p className="mt-2 text-sm font-medium leading-relaxed text-foreground">{etapa.resumo}</p>
        </div>
      )}

      {/* O que é + Explicação simples */}
      {etapa.o_que_e && (
        <SecaoEtapa titulo="O que é" icone={Info}>
          {etapa.o_que_e}
        </SecaoEtapa>
      )}
      {etapa.explicacao_simples && (
        <SecaoEtapa titulo="Explicação simples" icone={Lightbulb}>
          {etapa.explicacao_simples}
        </SecaoEtapa>
      )}
      {etapa.o_que_fazer && (
        <SecaoEtapa titulo="Resumo do que fazer" icone={ListChecks}>
          {etapa.o_que_fazer}
        </SecaoEtapa>
      )}

      {/* Categoria contexto (aulas práticas) */}
      <CategoriaContexto categoriaCodigo={processo.categoria_codigo} etapa={etapa} />

      {isABPratica && status !== "BLOQUEADA" && status !== "NAO_APLICAVEL" && (
        <AcompanhamentoPraticaAB
          processoId={processo.id}
          progressoEtapaId={progresso.id}
          onUpdated={async () => {
            const newData = await loadJornadaData();
            setData(newData);
          }}
        />
      )}

      {/* Área de ação */}
      {status === "BLOQUEADA" ? (
        <Link
          to="/minha-primeira-cnh/jornada"
          className="flex min-h-[52px] w-full items-center justify-center rounded-xl border border-border bg-card px-6 font-heading font-semibold text-foreground shadow-card hover:bg-surface focus-ring"
        >
          Voltar para minha jornada
        </Link>
      ) : status === "NAO_APLICAVEL" || isABPratica ? null : justConcluded && status === "CONCLUIDA" ? (
        <EtapaConfirmacao proximaEtapa={proximaEtapa} />
      ) : status === "CONCLUIDA" ? null : (
        <div className="space-y-4">
          {!confirming && (
            <button
              onClick={() => setConfirming(true)}
              disabled={updating}
              className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-primary px-6 font-heading font-semibold text-primary-foreground shadow-soft hover:bg-primary/90 focus-ring disabled:opacity-50"
            >
              Marcar como concluída
            </button>
          )}
          {confirming && (
            <div className="rounded-2xl border-2 border-primary/20 bg-primary/5 p-6">
              <p className="font-heading text-lg font-semibold text-foreground">
                Você confirma que já realizou esta etapa?
              </p>
              <div className="mt-4 flex gap-3">
                <button
                  onClick={handleConfirmarConclusao}
                  disabled={updating}
                  className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-primary px-4 font-heading font-semibold text-primary-foreground hover:bg-primary/90 focus-ring disabled:opacity-50"
                >
                  {updating ? <Loader2 className="h-5 w-5 animate-spin" /> : "Sim, concluí"}
                </button>
                <button
                  onClick={() => setConfirming(false)}
                  disabled={updating}
                  className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-border bg-card px-4 font-medium text-foreground hover:bg-surface focus-ring"
                >
                  Ainda não
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Como fazer */}
      <ComoFazerPassos texto={etapa.como_fazer} />

      {/* Onde fazer */}
      <OndeFazerBox texto={etapa.onde_fazer} linkUrl={etapa.link_oficial_url} />

      {/* Documentos */}
      <DocumentosEtapa documentos={related.documentos} />

      {/* Custos */}
      <CustosEtapa custos={related.custos} />

      {/* Tempo estimado */}
      {etapa.tempo_estimado && (
        <SecaoEtapa titulo="Quanto tempo leva" icone={Clock}>
          {etapa.tempo_estimado}
        </SecaoEtapa>
      )}

      {/* Atenção */}
      {etapa.atencao && (
        <SecaoEtapa titulo="Atenção" icone={AlertTriangle} destaque>
          {etapa.atencao}
        </SecaoEtapa>
      )}

      {/* Erros comuns */}
      {etapa.erros_comuns && (
        <SecaoEtapa titulo="Erros comuns" icone={AlertCircle}>
          {etapa.erros_comuns}
        </SecaoEtapa>
      )}

      {/* O que acontece se der errado */}
      {etapa.o_que_acontece_se_der_errado && (
        <SecaoEtapa titulo="O que acontece se der errado" icone={HelpCircle}>
          {etapa.o_que_acontece_se_der_errado}
        </SecaoEtapa>
      )}

      {/* Se der errado — problemas relacionados */}
      {related.problemas.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <AlertCircle className="h-4 w-4 shrink-0" />
            Se alguma coisa der errado
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Não se preocupe. Veja o que fazer.</p>
          <div className="mt-3 space-y-2">
            {related.problemas.map((prob, i) => (
              <Link
                key={i}
                to={`/minha-primeira-cnh/problemas/${prob.slug}`}
                className="flex items-center justify-between rounded-xl border border-border bg-surface p-3 text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:text-primary focus-ring"
              >
                {prob.titulo}
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* O que acontece depois */}
      <ProximaEtapa etapa={proximaEtapa} />

      {/* Dependências */}
      {dependenciasInfo.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Depende de
          </h2>
          <ul className="mt-3 space-y-2">
            {dependenciasInfo.map((dep, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                {dep.concluida ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                )}
                <span className={dep.concluida ? "text-foreground" : "text-muted-foreground"}>
                  {dep.etapa?.titulo || dep.etapa_dependencia_codigo}
                </span>
                {dep.tipo === "CONDICIONAL" && (
                  <span className="ml-1 text-xs text-muted-foreground">(condicional)</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Fonte oficial */}
      <FonteOficialBox
        fonte={fonteOficial}
        etapaFonte={etapa.fonte}
        etapaLinkUrl={etapa.link_oficial_url}
      />

      {/* Central de Ajuda */}
      <CentralAjudaCta />

      {/* CTA Leila */}
      <ContatoLeila show={showCtaLeila} />

      {/* Observação do usuário */}
      {progresso?.observacao && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Suas anotações
          </h2>
          <p className="mt-2 text-foreground">{progresso.observacao}</p>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-destructive/10 p-4 text-destructive">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Navegação inferior */}
      <EtapaNavegacao proximaEtapa={proximaEtapa} />
    </div>
  );
}