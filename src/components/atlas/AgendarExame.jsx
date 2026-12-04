import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button, Input } from "@/components/ds/index";
import MobileSelect from "@/components/ui/mobile-select";
import { CalendarPlus, CalendarX, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";

/** Exame prático pode acontecer em horário quebrado (13h30, 08h20), das 05h às 22h. */
const HORARIOS = Array.from({ length: 35 }, (_, i) => {
  const total = 5 * 60 + i * 30;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
});

const CATEGORIA_LABEL = { A: "A (moto)", B: "B (carro)" };

const fmtDia = (v) =>
  v ? new Date(`${v}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }) : "—";

/**
 * Coloca na agenda da Leila o exame prático de uma categoria da matrícula
 * (registro Aula do tipo "Exame Prático"), sincroniza com o Google Agenda e
 * permite remover. A categoria é fixa: cada categoria tem o seu próprio exame.
 * @param {{ matricula: any, categoria?: string, aulaExame?: any, onSaved: () => Promise<any> | any }} props
 */
export default function AgendarExame({ matricula, categoria = "B", aulaExame, onSaved }) {
  const [data, setData] = useState(aulaExame?.date || "");
  const [hora, setHora] = useState(aulaExame?.time || "08:00");
  const [processando, setProcessando] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const rotulo = CATEGORIA_LABEL[categoria] || categoria;

  const agendar = async () => {
    if (processando) return;
    if (!data) {
      setFeedback({ tone: "error", text: "Informe a data do exame." });
      return;
    }
    setProcessando(true);
    setFeedback(null);
    try {
      const resposta = await base44.functions.invoke("gerenciarAula", {
        acao: "criar",
        aula: {
          alunoId: matricula.alunoId,
          matriculaId: matricula.id,
          studentName: matricula.alunoNome,
          date: data,
          time: hora,
          type: "Exame Prático",
          categoria,
          notes: `Exame prático — categoria ${rotulo}`,
        },
      });
      const criada = resposta?.data ?? resposta;
      if (!criada?.ok) throw new Error(criada?.error || "Não foi possível agendar o exame.");
      let avisoGoogle = "";
      try {
        await base44.functions.invoke("syncAulaGoogle", { aulaId: criada.aula?.id });
      } catch {
        avisoGoogle = " O exame foi salvo na agenda, mas o Google Agenda não sincronizou agora.";
      }
      await base44.entities.Matricula.update(matricula.id, { agendamentoExame: "sim" });
      setFeedback({ tone: "success", text: `Exame categoria ${rotulo} agendado em ${fmtDia(data)} às ${hora}.${avisoGoogle}` });
      await onSaved?.();
    } catch (error) {
      setFeedback({
        tone: "error",
        text: error?.response?.data?.error || error?.message || "Não foi possível agendar o exame.",
      });
    } finally {
      setProcessando(false);
    }
  };

  const remover = async () => {
    if (processando || !aulaExame) return;
    if (!window.confirm(`Remover o exame de ${fmtDia(aulaExame.date)} às ${aulaExame.time} da agenda?`)) return;
    setProcessando(true);
    setFeedback(null);
    try {
      const resposta = await base44.functions.invoke("gerenciarAula", {
        acao: "atualizar_status",
        aulaId: aulaExame.id,
        status: "cancelada",
      });
      const dados = resposta?.data ?? resposta;
      if (!dados?.ok) throw new Error(dados?.error || "Não foi possível remover o exame da agenda.");
      await base44.functions.invoke("syncAulaGoogle", { aulaId: aulaExame.id }).catch(() => null);
      setFeedback({ tone: "success", text: "Exame removido da agenda e horário liberado." });
      await onSaved?.();
    } catch (error) {
      setFeedback({
        tone: "error",
        text: error?.response?.data?.error || error?.message || "Não foi possível remover o exame da agenda.",
      });
    } finally {
      setProcessando(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <p className="flex items-center gap-1.5 text-body-sm font-medium text-petrol-700">
        <CalendarPlus className="h-4 w-4" /> Exame prático — categoria {rotulo}
      </p>

      {aulaExame ? (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <p className="text-body-sm text-foreground">
            {fmtDia(aulaExame.date)} às {aulaExame.time}
          </p>
          <Button size="sm" variant="ghost" onClick={remover} disabled={processando} className="ml-auto min-h-10">
            {processando ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarX className="h-4 w-4" />} Remover da agenda
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-1 text-caption text-muted-foreground">
            Registre data e horário do exame de categoria {rotulo}. Ele aparece na agenda e no Google Agenda como exame, não como aula.
          </p>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="text-caption text-muted-foreground">
              Data do exame
              <Input type="date" className="mt-1 h-11" value={data} onChange={(e) => setData(e.target.value)} />
            </label>
            <label className="text-caption text-muted-foreground">
              Horário
              <MobileSelect
                className="mt-1 h-11"
                value={hora}
                onChange={(e) => setHora(e.target.value)}
                aria-label="Horário do exame"
              >
                {HORARIOS.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </MobileSelect>
            </label>
            <div className="flex items-end">
              <Button size="sm" onClick={agendar} disabled={processando || !data} className="min-h-11 w-full">
                {processando ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />} Colocar na agenda
              </Button>
            </div>
          </div>
        </>
      )}

      {feedback && (
        <p
          role="status"
          className={`mt-2 flex items-start gap-1.5 text-body-sm ${feedback.tone === "error" ? "text-destructive" : "text-success-700"}`}
        >
          {feedback.tone === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </p>
      )}
    </div>
  );
}