import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { criarJornada, getOrCreateUserProfile, getProcessoAtivo } from "@/cnh/lib/cnhApi";
import { filtrarCategoriasVisiveis, CATEGORIA_LABELS, CATEGORIA_DESCRICOES, CATEGORIA_EMOJIS } from "@/cnh/lib/categoriasDisponiveis";
import { Car, ChevronLeft, ChevronRight, Check, Loader2, AlertTriangle } from "lucide-react";
import CnhSeo from "@/cnh/components/conteudo/CnhSeo";
import { ONBOARDING_STEPS as PERGUNTAS } from "@/cnh/lib/onboardingConfig";

export default function Onboarding() {
  const navigate = useNavigate();
  const [stepIndex, setStepIndex] = useState(0);
  const [respostas, setRespostas] = useState(/** @type {Record<string, any>} */ ({}));
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [existingProcesso, setExistingProcesso] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function init() {
      try {
        const user = await base44.auth.me();
        await getOrCreateUserProfile(user);

        const processo = await getProcessoAtivo();
        if (processo) {
          setExistingProcesso(processo);
        }

        const allCats = await base44.entities.CategoriaCNH.filter({ ativo: true }, "ordem");
        setCategorias(filtrarCategoriasVisiveis(allCats));
      } catch (err) {
        setError("Não foi possível carregar. Tente novamente.");
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const pergunta = PERGUNTAS[stepIndex];
  const isLast = stepIndex === PERGUNTAS.length - 1;

  function handleSelect(campo, value) {
    setRespostas((prev) => ({ ...prev, [campo]: value }));
  }

  function handleNext() {
    if (isLast) {
      finalizar();
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  function handleBack() {
    if (stepIndex > 0) setStepIndex((i) => i - 1);
  }

  function handleSkipOptional() {
    const respostasAtualizadas = {
      ...respostas,
      [pergunta.campo]: "NAO_DEFINIDO",
    };
    if (isLast) {
      finalizar(respostasAtualizadas);
      return;
    }
    setRespostas(respostasAtualizadas);
    setStepIndex((i) => i + 1);
  }

  async function finalizar(respostasFinais = respostas) {
    setSubmitting(true);
    setError("");
    try {
      const categoria = categorias.find((c) => c.id === respostasFinais.categoria_id);

      await criarJornada({
        ...respostasFinais,
        categoria_codigo: categoria?.codigo || "",
      });

      navigate("/minha-primeira-cnh/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Não foi possível criar sua jornada. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  const podeAvancar = () => {
    if (pergunta.opcional) return true;
    if (pergunta.dinamico) return !!respostas[pergunta.campo];
    if (pergunta.condicional) {
      if (!respostas[pergunta.campo]) return false;
      return respostas[pergunta.campo] !== "SIM" || Boolean(respostas.data_inicio);
    }
    return !!respostas[pergunta.campo];
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (existingProcesso) {
    return (
      <>
      <CnhSeo title="Configurar jornada | Minha Primeira CNH" description="Configure sua jornada da primeira habilitação." path="/minha-primeira-cnh/onboarding" noindex />
      <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
        <div className="mx-auto max-w-sm">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <Car className="h-8 w-8 text-primary" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-foreground">
            Você já possui uma jornada em andamento.
          </h1>
          <p className="mt-3 text-muted-foreground">
            Continue de onde você parou.
          </p>
          <button
            onClick={() => navigate("/minha-primeira-cnh/dashboard", { replace: true })}
            className="mt-8 flex min-h-[52px] w-full items-center justify-center rounded-xl bg-primary px-6 font-heading font-semibold text-primary-foreground shadow-soft hover:bg-primary/90 focus-ring"
          >
            Continuar minha jornada
            <ChevronRight className="ml-2 h-5 w-5" />
          </button>
        </div>
      </div>
      </>
    );
  }

  return (
    <>
    <CnhSeo title="Configurar jornada | Minha Primeira CNH" description="Configure sua jornada da primeira habilitação." path="/minha-primeira-cnh/onboarding" noindex />
    <div className="min-h-screen bg-surface">
      {/* Barra de progresso */}
      <div className="sticky top-0 z-10 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto max-w-md px-6 pt-6">
          <div className="mb-2 flex items-center justify-between">
            {stepIndex > 0 ? (
              <button onClick={handleBack} className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-card focus-ring">
                <ChevronLeft className="h-5 w-5" />
              </button>
            ) : (
              <span className="w-10" />
            )}
            <span className="text-sm font-medium text-muted-foreground">
              {stepIndex + 1} de {PERGUNTAS.length}
            </span>
            <span className="w-10" />
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${((stepIndex + 1) / PERGUNTAS.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Conteúdo */}
      <div className="mx-auto max-w-md px-6 py-10">
        <h1 className="font-heading text-2xl font-bold leading-tight text-foreground">
          {pergunta.pergunta}
        </h1>

        {/* Opções dinâmicas (categorias) */}
        {pergunta.dinamico && (
          <div className="mt-6 space-y-3">
            {categorias.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleSelect(pergunta.campo, cat.id)}
                className={`flex w-full items-center gap-3 rounded-xl border-2 p-4 text-left transition-colors focus-ring ${
                  respostas[pergunta.campo] === cat.id
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-primary/40"
                }`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xl">
                  {CATEGORIA_EMOJIS[cat.codigo] || "🚗"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-heading font-semibold text-foreground">
                    {CATEGORIA_LABELS[cat.codigo] || `Categoria ${cat.codigo}`}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {CATEGORIA_DESCRICOES[cat.codigo] || cat.descricao}
                  </p>
                </div>
                {respostas[pergunta.campo] === cat.id && (
                  <Check className="h-5 w-5 shrink-0 text-primary" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* Opções fixas */}
        {pergunta.opcoes && (
          <div className="mt-6 space-y-3">
            {pergunta.opcoes.map((opt) => (
              <button
                key={opt.value}
                onClick={() => handleSelect(pergunta.campo, opt.value)}
                className={`flex w-full items-center justify-between rounded-xl border-2 p-4 text-left transition-colors focus-ring ${
                  respostas[pergunta.campo] === opt.value
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-primary/40"
                }`}
              >
                <span className="font-medium text-foreground">{opt.label}</span>
                {respostas[pergunta.campo] === opt.value && (
                  <Check className="h-5 w-5 shrink-0 text-primary" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* Campo condicional: data */}
        {pergunta.condicional && respostas[pergunta.campo] === "SIM" && (
          <div className="mt-6">
            <label className="mb-2 block text-sm font-medium text-foreground">
              Quando você iniciou?
            </label>
            <input
              type="date"
              value={respostas.data_inicio || ""}
              onChange={(e) => setRespostas((prev) => ({ ...prev, data_inicio: e.target.value }))}
              className="w-full rounded-xl border border-input bg-card px-4 py-3 text-foreground focus-ring"
            />
          </div>
        )}

        {error && (
          <div className="mt-6 flex items-start gap-2 rounded-xl bg-destructive/10 p-4 text-destructive">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Botões */}
        <div className="mt-8 space-y-3">
          <button
            onClick={handleNext}
            disabled={!podeAvancar() || submitting}
            className="flex min-h-[52px] w-full items-center justify-center rounded-xl bg-primary px-6 font-heading font-semibold text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 focus-ring disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : isLast ? (
              "Criar minha jornada"
            ) : (
              "Continuar"
            )}
            {!submitting && !isLast && <ChevronRight className="ml-2 h-5 w-5" />}
          </button>
          {pergunta.opcional && (
            <button
              onClick={handleSkipOptional}
              disabled={submitting}
              className="flex min-h-[48px] w-full items-center justify-center rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground focus-ring"
            >
              Pular por enquanto
            </button>
          )}
        </div>
      </div>
    </div>
    </>
  );
}