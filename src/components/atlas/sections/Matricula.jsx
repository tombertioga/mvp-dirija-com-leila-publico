import { useCallback, useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { fetchAllCursorPages } from "@/lib/cursorPagination";
import { Button } from "@/components/ds/index";
import { carregarRascunho, limparRascunho, salvarRascunho } from "@/lib/matriculaWizard";
import { dedupeRecebimentos } from "@/lib/recebimentosDuplicados";
import { useResumoFinanceiroMatricula } from "@/hooks/useResumoFinanceiroMatricula";
import StepAluno from "@/components/atlas/matricula/StepAluno";
import StepPacote from "@/components/atlas/matricula/StepPacote";
import StepContrato from "@/components/atlas/matricula/StepContrato";
import StepPagamento from "@/components/atlas/matricula/StepPagamento";
import StepAgendamento from "@/components/atlas/matricula/StepAgendamento";
import ResumoLateral from "@/components/atlas/matricula/ResumoLateral";
import { Loader2, AlertCircle, RotateCcw, Trash2, ChevronLeft, ChevronRight, CheckCircle2 } from "lucide-react";

const PASSOS = [
  { numero: 1, titulo: "CPF" },
  { numero: 2, titulo: "Pacote" },
  { numero: 3, titulo: "Pagamento" },
  { numero: 4, titulo: "Contrato" },
  { numero: 5, titulo: "Agendamento" },
];

/**
 * Seção 'Matrícula' do Atlas — fluxo único de 6 etapas. O Aluno é cadastro
 * pessoal (CPF único); a Matricula é a fonte de verdade da contratação; o
 * Contrato veicula as condições; RecebimentoAluno registra o que foi pago;
 * Aula registra a agenda. O resumo lateral é calculado só por essas fontes.
 * @param {{ onNavigate?: (secao: string) => any }} props
 */
export default function Matricula({ onNavigate }) {
  const [rascunho, setRascunho] = useState(() => carregarRascunho());
  const [retomando, setRetomando] = useState(false);
  const [erroRascunho, setErroRascunho] = useState("");
  const [erroMovimento, setErroMovimento] = useState("");
  const [step, setStep] = useState(1);
  const [aluno, setAluno] = useState(null);
  const [matricula, setMatricula] = useState(null);
  const [contrato, setContrato] = useState(null);
  const [recebimentos, setRecebimentos] = useState([]);
  const [aulas, setAulas] = useState([]);
  const [concluida, setConcluida] = useState(false);
  const iniciado = useRef(false);
  const { resumo: financeiro, loading: financeiroLoading, error: financeiroError, reload: recarregarFinanceiro } = useResumoFinanceiroMatricula(matricula?.id);

  useEffect(() => {
    if (aluno || matricula || contrato) iniciado.current = true;
  }, [aluno, matricula, contrato]);

  useEffect(() => {
    if (!iniciado.current) return;
    salvarRascunho({
      step,
      alunoId: aluno?.id ?? null,
      matriculaId: matricula?.id ?? null,
      contratoId: contrato?.id ?? null,
    });
  }, [step, aluno, matricula, contrato]);

  const carregarMovimento = useCallback(async (matriculaId) => {
    if (!matriculaId) {
      setRecebimentos([]);
      setAulas([]);
      setErroMovimento("");
      return;
    }
    setRecebimentos([]);
    setAulas([]);
    setErroMovimento("");
    try {
      const [recs, aulasRes] = await Promise.all([
        fetchAllCursorPages((cursor) =>
          base44.entities.RecebimentoAluno.filter(
            { matriculaId },
            { sort: "-data", limit: 500, ...(cursor ? { cursor } : {}) },
          ),
        ),
        fetchAllCursorPages((cursor) =>
          base44.entities.Aula.filter(
            { matriculaId },
            { sort: "-date", limit: 500, ...(cursor ? { cursor } : {}) },
          ),
        ),
      ]);
      setRecebimentos(dedupeRecebimentos(recs));
      setAulas(aulasRes);
    } catch {
      setRecebimentos([]);
      setAulas([]);
      setErroMovimento("Não foi possível carregar todo o histórico de aulas e pagamentos desta matrícula. Confira a conexão e tente novamente.");
    }
  }, []);

  useEffect(() => {
    carregarMovimento(matricula?.id);
  }, [matricula?.id, carregarMovimento]);

  const retomar = async () => {
    setRetomando(true);
    setErroRascunho("");
    try {
      const dados = carregarRascunho();
      const alunoSalvo = dados?.alunoId ? await base44.entities.Aluno.get(dados.alunoId) : null;
      if (!alunoSalvo) {
        setErroRascunho("O aluno do rascunho não foi encontrado. Descarte o rascunho e inicie novamente.");
        return;
      }
      const matriculaSalva = dados?.matriculaId
        ? await base44.entities.Matricula.get(dados.matriculaId).catch(() => null)
        : null;
      const contratoSalvo = dados?.contratoId ? await base44.entities.ContratoAluno.get(dados.contratoId).catch(() => null) : null;
      setAluno(alunoSalvo);
      setMatricula(matriculaSalva);
      setContrato(contratoSalvo);
      setStep(Math.min(dados?.step || 2, PASSOS.length));
    } catch {
      setErroRascunho("Não foi possível retomar o rascunho. Descarte e inicie novamente.");
    } finally {
      setRetomando(false);
    }
  };

  const descartarRascunho = () => {
    limparRascunho();
    setRascunho(null);
    setErroRascunho("");
  };

  const novaMatricula = () => {
    limparRascunho();
    setRascunho(null);
    setStep(1);
    setAluno(null);
    setMatricula(null);
    setContrato(null);
    setRecebimentos([]);
    setAulas([]);
  };

  /** Relê a matrícula do fluxo depois de alterações feitas nas etapas. */
  const recarregarMatricula = useCallback(async () => {
    if (!matricula?.id) return;
    const atualizada = await base44.entities.Matricula.get(matricula.id).catch(() => null);
    if (atualizada) setMatricula(atualizada);
  }, [matricula?.id]);

  /** Fecha a matrícula atual e libera o fluxo para o próximo aluno. */
  const concluir = () => {
    novaMatricula();
    setConcluida(true);
    window.dispatchEvent(new Event("atlas:matriculas-alteradas"));
  };

  const podeIrPara = (numero) =>
    numero === 1 ||
    (numero === 2 && Boolean(aluno)) ||
    (numero >= 3 && Boolean(aluno && matricula));

  const etapaCompleta =
    step === 1 ? Boolean(aluno) : step === 2 ? Boolean(matricula) : step === 4 ? Boolean(contrato) : true;
  const saldo = financeiro?.saldo ?? null;

  const recarregarMovimentoEFinanceiro = useCallback(async () => {
    await carregarMovimento(matricula?.id);
    await recarregarFinanceiro();
  }, [carregarMovimento, matricula?.id, recarregarFinanceiro]);

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-petrol-900 via-petrol-800 to-petrol-700 px-5 py-6 text-white shadow-soft sm:px-7 sm:py-8">
        <div className="relative z-10 max-w-2xl">
          <p className="text-overline font-semibold uppercase tracking-[0.18em] text-white/60">Fluxo de Matrícula Inteligente</p>
          <h1 className="mt-2 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Matrícula</h1>
          <p className="mt-2 text-body-sm leading-relaxed text-white/75 sm:text-body">
            Um único fluxo: CPF, dados do aluno, pacote, pagamento, contrato e agendamento. Cada CPF tem uma única
            matrícula; para vender mais aulas depois, use "Vender mais aulas" na ficha do aluno.
          </p>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-2 -top-8 h-40 w-40 rounded-full border border-white/10" />
      </div>

      {rascunho?.alunoId && !aluno && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/30 bg-warning/5 p-4">
          <p className="text-body-sm text-foreground">Há uma matrícula em andamento salva. Quer continuar de onde parou?</p>
          <div className="flex gap-2">
            <Button size="sm" onClick={retomar} disabled={retomando}>
              {retomando ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />} Retomar
            </Button>
            <Button size="sm" variant="ghost" onClick={descartarRascunho}>
              <Trash2 className="h-4 w-4" /> Descartar
            </Button>
          </div>
        </div>
      )}
      {erroRascunho && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-body-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" /> {erroRascunho}
        </div>
      )}
      {erroMovimento && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-body-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" /> {erroMovimento}
        </div>
      )}
      {concluida && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/5 p-3 text-body-sm text-success-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> Matrícula concluída. Para o próximo aluno, comece informando o CPF.
        </div>
      )}

      <ol className="flex gap-2 overflow-x-auto pb-1">
        {PASSOS.map((p) => {
          const atual = p.numero === step;
          const concluido = p.numero < step && podeIrPara(p.numero);
          return (
            <li key={p.numero} className="min-w-0 shrink-0">
              <button
                type="button"
                disabled={!podeIrPara(p.numero)}
                onClick={() => setStep(p.numero)}
                className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 transition-colors focus-ring disabled:cursor-not-allowed disabled:opacity-50 ${
                  atual ? "border-primary bg-primary/5" : concluido ? "border-success/30 bg-success/5" : "border-border bg-card"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-caption font-semibold ${
                    atual ? "bg-primary text-primary-foreground" : concluido ? "bg-success/15 text-success-700" : "bg-surface text-muted-foreground"
                  }`}
                >
                  {concluido ? <CheckCircle2 className="h-4 w-4" /> : p.numero}
                </span>
                <span className="whitespace-nowrap font-heading text-body-sm font-medium text-foreground">{p.titulo}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-4">
          {step === 1 && (
            <StepAluno
              aluno={aluno}
              matricula={matricula}
              onSelecionar={(selecionado, matriculaDoAluno) => {
                setConcluida(false);
                setAluno(selecionado);
                setMatricula(matriculaDoAluno || null);
                setContrato(null);
              }}
            />
          )}
          {step === 2 && (
            <StepPacote
              aluno={aluno}
              matricula={matricula}
              onCriada={(nova) => {
                setMatricula(nova);
                setStep(3);
              }}
            />
          )}
          {step === 3 && (
            <StepPagamento
              aluno={aluno}
              matricula={matricula}
              financeiro={financeiro}
              financeiroLoading={financeiroLoading}
              financeiroError={financeiroError}
              onReload={recarregarMovimentoEFinanceiro}
            />
          )}
          {step === 4 && <StepContrato matricula={matricula} contrato={contrato} onPronto={setContrato} onNavigate={onNavigate} />}
          {step === 5 && (
            <StepAgendamento
              aluno={aluno}
              matricula={matricula}
              contrato={contrato}
              aulas={aulas}
              saldo={saldo}
              onReload={recarregarMovimentoEFinanceiro}
              onReloadMatricula={recarregarMatricula}
              onNavigate={onNavigate}
            />
          )}
          {step < PASSOS.length ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:gap-3">
              {step > 1 && (
                <Button variant="ghost" size="sm" onClick={() => setStep(step - 1)} className="min-h-11 w-full sm:w-auto">
                  <ChevronLeft className="h-4 w-4" /> Voltar
                </Button>
              )}
              <Button size="sm" disabled={!etapaCompleta} onClick={() => setStep(step + 1)} className="min-h-11 w-full sm:w-auto">
                Continuar <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:gap-3">
              <Button variant="ghost" size="sm" onClick={() => setStep(step - 1)} className="min-h-11 w-full sm:w-auto">
                <ChevronLeft className="h-4 w-4" /> Voltar
              </Button>
              <Button size="sm" onClick={concluir} className="min-h-11 w-full sm:w-auto">
                <CheckCircle2 className="h-4 w-4" /> Concluir matrícula
              </Button>
            </div>
          )}
        </div>

        <aside className="min-w-0 lg:sticky lg:top-4">
          <ResumoLateral aluno={aluno} matricula={matricula} aulas={aulas} financeiro={financeiro} financeiroLoading={financeiroLoading} financeiroError={financeiroError} onRetry={recarregarFinanceiro} />
        </aside>
      </div>
    </div>
  );
}