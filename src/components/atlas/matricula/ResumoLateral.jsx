import { User, Package, Wallet, CalendarCheck, Loader2 } from "lucide-react";
import { MODALIDADE_LABEL } from "@/lib/matriculaResumo";

const fmtBRL = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });

function Linha({ rotulo, valor, destaque = false }) {
  return (
    <li className="flex items-baseline justify-between gap-3 py-1">
      <span className="text-caption text-muted-foreground">{rotulo}</span>
      <span className={`text-right text-caption font-medium ${destaque ? "text-petrol-700" : "text-foreground"}`}>{valor}</span>
    </li>
  );
}

/**
 * Resumo da matrícula em andamento, calculado sempre pelas fontes oficiais:
 * Matricula (condições), RecebimentoAluno (pago) e Aula (agendadas/realizadas).
 * @param {{ aluno?: any, matricula?: any, aulas?: any[], financeiro?: any, financeiroLoading?: boolean, financeiroError?: string, onRetry?: () => any }} props
 */
export default function ResumoLateral({ aluno, matricula, aulas = [], financeiro = null, financeiroLoading = false, financeiroError = "", onRetry }) {
  const contratado = financeiro?.valorContratado ?? 0;
  const pago = financeiro?.valorPago ?? 0;
  const saldo = financeiro?.saldo ?? 0;
  const referencia = Number(matricula?.valorReferencia) || 0;
  const desconto = Math.max(0, referencia - contratado);
  const total = Number(matricula?.quantidadeAulas) || 0;
  // Exame prático é evento de agenda, não consome a cota de aulas do pacote.
  const aulasDoPacote = aulas.filter((a) => a.type !== "Exame Prático");
  const agendadas = aulasDoPacote.filter((a) => ["pendente", "confirmada", "remarcada"].includes(a.status)).length;
  const concluidas = aulasDoPacote.filter((a) => a.status === "concluida").length;
  const disponiveis = Math.max(0, total - agendadas - concluidas);

  if (!aluno) {
    return (
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="font-heading text-body-sm font-semibold text-petrol-700">Resumo da matrícula</p>
        <p className="mt-2 text-caption text-muted-foreground">
          Selecione ou cadastre o aluno para começar. O resumo é atualizado a cada etapa.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div>
        <p className="flex items-center gap-1.5 text-caption font-medium uppercase tracking-wide text-muted-foreground">
          <User className="h-3.5 w-3.5" /> Aluno
        </p>
        <p className="mt-1 break-words font-heading text-body-sm font-semibold text-petrol-700">{aluno.name}</p>
        <p className="text-caption text-muted-foreground">{aluno.cpf || "CPF não informado"}</p>
      </div>

      <div className="border-t border-border pt-3">
        <p className="flex items-center gap-1.5 text-caption font-medium uppercase tracking-wide text-muted-foreground">
          <Package className="h-3.5 w-3.5" /> Pacote
        </p>
        {matricula ? (
          <ul className="mt-1">
            <Linha rotulo="Pacote" valor={matricula.pacoteNome || "—"} destaque />
            <Linha rotulo="Modalidade" valor={MODALIDADE_LABEL[matricula.modalidade] || "—"} />
            <Linha rotulo="Aulas contratadas" valor={total || "—"} />
            <Linha rotulo="Referência" valor={fmtBRL(referencia)} />
            <Linha rotulo="Desconto" valor={financeiroLoading ? "Calculando…" : financeiroError ? "Indisponível" : fmtBRL(desconto)} />
            <Linha rotulo="Valor total" valor={financeiroLoading ? "Calculando…" : financeiroError ? "Indisponível" : fmtBRL(contratado)} destaque />
          </ul>
        ) : (
          <p className="mt-1 text-caption text-muted-foreground">Nenhum pacote selecionado.</p>
        )}
      </div>

      <div className="border-t border-border pt-3">
        <p className="flex items-center gap-1.5 text-caption font-medium uppercase tracking-wide text-muted-foreground">
          <Wallet className="h-3.5 w-3.5" /> Financeiro
        </p>
        <ul className="mt-1">
          <Linha rotulo="Pago" valor={financeiroLoading ? "Consultando…" : financeiroError ? "Indisponível" : fmtBRL(pago)} />
          <Linha rotulo="Saldo devedor" valor={financeiroLoading ? "Consultando…" : financeiroError ? "Indisponível" : fmtBRL(saldo)} destaque />
          {financeiroLoading && <li className="flex items-center gap-2 py-1 text-caption text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Confirmando no servidor</li>}
          {financeiroError && <li role="alert" className="py-1 text-caption text-destructive">{financeiroError}<button type="button" className="ml-2 underline" onClick={onRetry}>Tentar novamente</button></li>}
        </ul>
      </div>

      <div className="border-t border-border pt-3">
        <p className="flex items-center gap-1.5 text-caption font-medium uppercase tracking-wide text-muted-foreground">
          <CalendarCheck className="h-3.5 w-3.5" /> Aulas
        </p>
        <ul className="mt-1">
          <Linha rotulo="Aulas disponíveis" valor={matricula ? disponiveis : "—"} destaque />
          <Linha rotulo="Agendadas" valor={agendadas} />
          <Linha rotulo="Realizadas" valor={concluidas} />
        </ul>
      </div>
    </div>
  );
}