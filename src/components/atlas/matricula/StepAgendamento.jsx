import { useState } from "react";
import { base44 } from "@/api/base44Client";
import ScheduleLessonPanel from "@/components/atlas/ScheduleLessonPanel";
import { Button } from "@/components/ds/index";
import MobileSelect from "@/components/ui/mobile-select";
import { AlertCircle, ShieldCheck, Loader2 } from "lucide-react";

const fmtBRL = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });

/**
 * Etapa 5 do wizard: agenda as aulas da matrícula pelo painel oficial, que já
 * valida disponibilidade e o limite de aulas contratadas no backend. Contrato e
 * documentação ficam registrados, mas não bloqueiam o agendamento.
 * @param {{ aluno: any, matricula: any, contrato: any, aulas: any[], saldo: number, onReload: () => Promise<any>, onReloadMatricula?: () => Promise<any>, onNavigate: (secao: string) => any }} props
 */
export default function StepAgendamento({ aluno, matricula, contrato, aulas = [], saldo = 0, onReload, onReloadMatricula, onNavigate }) {
  const matriculaAtiva = matricula?.status === "ATIVA";
  // Contrato e documentação não bloqueiam mais o agendamento: basta a matrícula estar ativa.
  const liberado = matriculaAtiva;
  const [salvandoDoc, setSalvandoDoc] = useState(false);

  /** Marca a documentação da matrícula direto no fluxo, sem sair da tela. */
  const definirDocumentacao = async (valor) => {
    if (!matricula?.id || salvandoDoc) return;
    setSalvandoDoc(true);
    try {
      await base44.entities.Matricula.update(matricula.id, {
        statusDocumentacao: valor,
        documentacaoVerificadaEm: new Date().toISOString(),
      });
      window.dispatchEvent(new Event("atlas:matriculas-alteradas"));
      await onReloadMatricula?.();
      await onReload?.();
    } finally {
      setSalvandoDoc(false);
    }
  };

  const total = Number(matricula?.quantidadeAulas) || 0;
  const aulasDoPacote = aulas.filter((a) => a.type !== "Exame Prático");
  const ativas = aulasDoPacote.filter((a) => ["pendente", "confirmada", "remarcada"].includes(a.status)).length;
  const concluidas = aulasDoPacote.filter((a) => a.status === "concluida").length;
  const disponiveis = Math.max(0, total - ativas - concluidas);

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <p className="font-heading text-body font-semibold text-petrol-700">Agendamento das aulas</p>
        <p className="mt-1 text-caption text-muted-foreground">
          As aulas ficam vinculadas a esta matrícula. O sistema controla automaticamente as aulas contratadas,
          agendadas, realizadas e disponíveis, e impede agendar acima do contratado.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-border bg-surface/60 p-3">
            <p className="text-caption text-muted-foreground">Contratadas</p>
            <p className="font-heading text-body font-semibold text-petrol-700">{total || "—"}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-caption text-muted-foreground">Agendadas</p>
            <p className="font-heading text-body font-semibold text-petrol-700">{ativas}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-caption text-muted-foreground">Realizadas</p>
            <p className="font-heading text-body font-semibold text-petrol-700">{concluidas}</p>
          </div>
          <div className="rounded-xl border border-success/30 bg-success/5 p-3">
            <p className="text-caption text-muted-foreground">Disponíveis</p>
            <p className="font-heading text-body font-semibold text-success-700">{disponiveis}</p>
          </div>
        </div>
      </div>

      {saldo > 0 && (
        <p className="flex items-start gap-1.5 rounded-xl border border-warning/30 bg-warning/5 p-3 text-body-sm text-muted-foreground">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <span>Saldo em aberto de {fmtBRL(saldo)}. O agendamento é liberado pela política comercial (contrato validado e documentação regular), não pelo pagamento.</span>
        </p>
      )}

      {liberado ? (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <ScheduleLessonPanel aluno={aluno} matricula={matricula} onChanged={onReload} />
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <p className="font-heading text-body-sm font-semibold text-petrol-700">Agendamento indisponível</p>
          <p className="mt-1 text-body-sm text-muted-foreground">
            A matrícula precisa estar ativa para receber aulas. Reative a matrícula para agendar.
          </p>
          <Button size="sm" variant="subtle" onClick={() => onNavigate?.("alunos")} className="mt-3 min-h-11">
            <ShieldCheck className="h-4 w-4" /> Ficha do aluno
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card p-3">
        <label className="block text-caption font-medium text-muted-foreground">Documentação da matrícula</label>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <MobileSelect
            className="h-11 min-w-[180px]"
            value={matricula?.statusDocumentacao || "PENDENTE"}
            onChange={(e) => definirDocumentacao(e.target.value)}
            disabled={salvandoDoc}
            aria-label="Situação da documentação"
          >
            <option value="PENDENTE">Pendente</option>
            <option value="REGULAR">Regular</option>
            <option value="IRREGULAR">Irregular</option>
          </MobileSelect>
          {salvandoDoc && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        </div>
        <p className="mt-1 text-caption text-muted-foreground">
          Registro interno da documentação. Ela não bloqueia mais o agendamento das aulas.
        </p>
      </div>
    </section>
  );
}