import EntityCrud from "@/components/atlas/EntityCrud";
import CalendarSyncPanel from "@/components/atlas/CalendarSyncPanel";
import AgendaPlanner from "@/components/atlas/AgendaPlanner";
import EnviarAulasPanel from "@/components/atlas/EnviarAulasPanel";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { Pill } from "../atlasPrimitives";
import { CalendarDays, Clock, CheckCircle2, RefreshCw, MessageCircle } from "lucide-react";
import { linkWhatsApp, mensagemAulaMarcada } from "@/lib/agendamentoAula";
import { Button } from "@/components/ds/index";
import { useState } from "react";

const TYPES = ["Primeira Habilitação", "Aperfeiçoamento", "Exame Prático", "Baliza", "Outro"];
// O último horário de início é 18:00.
const MAX_AULAS_SEGUIDAS = 3;
const HORARIOS = Array.from({ length: 12 }, (_, i) => `${String(7 + i).padStart(2, "0")}:00`);
const HORARIOS_EXAME = Array.from({ length: 18 }, (_, i) => `${String(5 + i).padStart(2, "0")}:00`);
const OPCOES_QUANTIDADE_AULAS = Array.from({ length: MAX_AULAS_SEGUIDAS }, (_, i) => ({
  value: String(i + 1),
  label: i === 0 ? "1 aula (1 hora)" : `${i + 1} aulas seguidas (${i + 1} horas)`,
}));

/** Lê a mensagem real devolvida pela função, em vez do texto genérico do erro HTTP. */
const mensagemErro = (error, padrao) =>
  error?.response?.data?.error ||
  error?.response?.data?.message ||
  error?.data?.error ||
  (typeof error?.message === "string" && !/status code/i.test(error.message) ? error.message : padrao);
const STATUS = ["pendente", "confirmada", "concluida", "cancelada", "remarcada", "faltou"];
const statusTone = {
  pendente: "warning",
  confirmada: "success",
  concluida: "petrol",
  cancelada: "danger",
  remarcada: "warning",
  faltou: "danger",
};

const fmtDate = (v) => (v ? new Date(v + "T00:00").toLocaleDateString("pt-BR") : "—");

const toMinutes = (value) => {
  const [hours, minutes] = String(value || "00:00").split(":").map(Number);
  return hours * 60 + minutes;
};


function stats(items) {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  // Indicadores operacionais não devem contar aulas canceladas, remarcadas ou faltas.
  const statusInativos = ["cancelada", "remarcada", "faltou"];
  const hoje = items.filter((i) => i.date === today && !statusInativos.includes(i.status));
  const confirmadas = hoje.filter((i) => i.status === "confirmada").length;
  return [
    { label: "Aulas hoje", value: hoje.length, hint: `${confirmadas} confirmadas`, icon: CalendarDays },
    { label: "Pendentes", value: items.filter((i) => i.status === "pendente").length, icon: Clock, tone: "neutral" },
    { label: "Concluídas", value: items.filter((i) => i.status === "concluida").length, icon: CheckCircle2, tone: "success" },
  ];
}

export default function Agenda() {
  const { items: aulas } = useEntityCollection("Aula", { sort: "date" });
  const { items: alunos } = useEntityCollection("Aluno", { sort: "-created_date" });
  const { items: matriculas } = useEntityCollection("Matricula", { sort: "-dataMatricula", limit: 500, cursorPagination: true });
  const { items: veiculos } = useEntityCollection("Veiculo", { sort: "model" });
  const { items: bloqueios } = useEntityCollection("BloqueioAgenda", { sort: "data" });
  const { toast } = useToast();
  const [syncingExisting, setSyncingExisting] = useState(false);

  const syncExistingLessons = async () => {
    const scheduled = aulas.filter((aula) => !["cancelada", "remarcada", "faltou"].includes(aula.status));
    if (!scheduled.length) {
      toast({ title: "Nenhuma aula para sincronizar", description: "Não há aulas ativas cadastradas no sistema." });
      return;
    }
    setSyncingExisting(true);
    let synced = 0;
    const failures = [];
    try {
      for (const aula of scheduled) {
        try {
          const result = await base44.functions.invoke("syncAulaGoogle", { aulaId: aula.id });
          const data = result?.data ?? result;
          if (data?.ok) synced += 1;
          else failures.push({ aula, message: data?.error || "A função não confirmou a sincronização." });
        } catch (error) {
          failures.push({ aula, message: error?.message || "Falha ao chamar a função." });
        }
      }
      if (failures.length) {
        toast({
          variant: "destructive",
          title: `Sincronização parcial: ${synced} de ${scheduled.length}`,
          description: `Falha em ${failures.length} aula(s). Primeira falha: ${failures[0].message}`,
        });
      } else {
        toast({ title: "Sincronização concluída", description: `${synced} aula(s) enviadas ou atualizadas no Google Agenda.` });
      }
    } finally {
      setSyncingExisting(false);
    }
  };

  /** Envia ao aluno a aula já marcada, com data, horário e local. */
  const enviarAulaWhatsApp = (aula) => {
    const aluno = alunos.find((a) => a.id === aula.alunoId);
    const href = linkWhatsApp(
      aluno?.whatsapp || aluno?.phone,
      mensagemAulaMarcada({
        alunoNome: aula.studentName,
        data: aula.date,
        hora: aula.time,
        local: aula.location,
      }),
    );
    if (!href) {
      toast({
        variant: "destructive",
        title: "Aluno sem WhatsApp cadastrado",
        description: "Complete o telefone/WhatsApp do aluno para enviar o aviso da aula.",
      });
      return;
    }
    window.open(href, "_blank", "noopener,noreferrer");
  };

  const alunoOptions = [
    { value: "", label: "— Selecione o aluno —" },
    ...alunos.map((a) => ({ value: a.id, label: a.name || "Sem nome" })),
  ];

  const matriculaOptions = (form = {}) => [
    { value: "", label: "— Selecione a matrícula —" },
    ...matriculas
      .filter((m) => m.status !== "CANCELADA" && (!form.alunoId || m.alunoId === form.alunoId))
      .map((m) => ({ value: m.id, label: `${m.numeroMatricula} — ${m.pacoteNome || "pacote não identificado"}` })),
  ];

  const fields = [
    { key: "alunoId", label: "Aluno vinculado", type: "select", options: alunoOptions },
    { key: "matriculaId", label: "Matrícula do aluno", type: "select", options: matriculaOptions },
    { key: "studentName", label: "Nome do aluno", required: true, placeholder: "Marina Souza" },
    { key: "date", label: "Data", type: "date", required: true },
    { key: "time", label: "Horário", type: "select", required: true, options: (form = {}) => form.type === "Exame Prático" ? HORARIOS_EXAME : HORARIOS },
    {
      key: "quantidadeAulas",
      label: "Quantidade de aulas",
      type: "select",
      onlyNew: true,
      options: (form = {}) => form.type === "Exame Prático"
        ? [{ value: "1", label: "Exame individual (não consome aula do pacote)" }]
        : OPCOES_QUANTIDADE_AULAS,
    },
    { key: "type", label: "Tipo", type: "select", options: TYPES },
    { key: "categoria", label: "Categoria", type: "select", options: [{ value: "B", label: "B — carro" }, { value: "A", label: "A — moto" }] },
    { key: "location", label: "Local", placeholder: "Rua da Praia" },
    { key: "veiculoId", label: "Veículo utilizado", type: "select", options: [{ value: "", label: "— Selecione o veículo —" }, ...veiculos.map((v) => ({ value: v.id, label: `${v.model}${v.plate ? ` — ${v.plate}` : ""}` }))] },
    { key: "status", label: "Status", type: "select", options: STATUS },
    { key: "notes", label: "Observações", type: "textarea", full: true },
  ];

  const columns = [
    { key: "date", className: "min-w-[100px]", render: (v) => <span className="text-body-sm font-medium text-petrol-700">{fmtDate(v)}</span> },
    { key: "time", className: "min-w-[70px]", render: (v) => <span className="font-heading text-body-sm font-semibold text-petrol-700">{v || "—"}</span> },
    { key: "studentName", className: "min-w-[150px] flex-1", render: (v, rec) => <div className="space-y-1 py-0.5"><span className="block font-medium leading-snug text-petrol-700">{v || "—"}</span><p className="text-caption leading-snug text-muted-foreground">{rec.matriculaId ? (matriculas.find((m) => m.id === rec.matriculaId)?.numeroMatricula || "Matrícula vinculada") : "Sem matrícula vinculada"}</p><p className="text-caption leading-snug text-muted-foreground">{veiculos.find((vehicle) => vehicle.id === rec.veiculoId)?.model || "Veículo não informado"}</p></div> },
    { key: "type", className: "hidden sm:block min-w-[150px]", render: (v, rec) => <div className="space-y-0.5"><span className="block text-body-sm text-muted-foreground">{v || "—"}</span>{rec.categoria && <p className="text-caption font-medium text-petrol-700">Categoria {rec.categoria === "A" ? "A (moto)" : "B (carro)"}</p>}</div> },
    { key: "status", className: "min-w-[100px]", render: (v) => <Pill tone={statusTone[v] || "neutral"}>{v || "—"}</Pill> },
  ];

  /** Valida um horário de uma hora contra bloqueios e aulas já marcadas. */
  const validarHorario = (payload, hora, editing) => {
    const lessonStart = toMinutes(hora);
    const lessonEnd = lessonStart + 60;
    const ehExame = payload.type === "Exame Prático";
    const horarioInvalido = ehExame
      ? lessonStart < 300 || lessonStart > 1320
      : lessonStart < 420 || lessonStart > 1080;
    if (horarioInvalido) {
      return ehExame
        ? "Escolha um horário de exame entre 05:00 e 22:00."
        : "Escolha um horário entre 07:00 e 18:00.";
    }

    const block = bloqueios.find((item) => {
      if (item.status === "cancelado" || item.data !== payload.date) return false;
      if (item.diaInteiro) return true;
      return lessonStart < toMinutes(item.horaFim) && lessonEnd > toMinutes(item.horaInicio);
    });
    if (block) return `Este horário está bloqueado: ${block.titulo || "compromisso pessoal"}. Escolha outro horário ou remova o bloqueio.`;

    const conflict = aulas.find((item) => {
      if (item.id === editing?.id || item.date !== payload.date || ["cancelada", "remarcada", "faltou"].includes(item.status)) return false;
      const otherStart = toMinutes(item.time);
      return lessonStart < otherStart + 60 && lessonEnd > otherStart;
    });
    if (conflict) return `Já existe uma aula nesse horário (${conflict.studentName || "aluno"} às ${conflict.time}). Escolha outro horário.`;
    return "";
  };

  /** Exames não consomem o pacote nem permitem criação em sequência. */
  const quantidadeDeAulas = (payload, editing) => {
    if (editing || payload.type === "Exame Prático") return 1;
    const requested = Number(payload.quantidadeAulas) || 1;
    return Math.min(MAX_AULAS_SEGUIDAS, Math.max(1, requested));
  };

  const horariosSeguidas = (payload, editing) => {
    const inicial = toMinutes(payload.time || "07:00");
    return Array.from({ length: quantidadeDeAulas(payload, editing) }, (_, i) => {
      const minutos = inicial + i * 60;
      return `${String(Math.floor(minutos / 60)).padStart(2, "0")}:${String(minutos % 60).padStart(2, "0")}`;
    });
  };

  const validateBeforeSave = async (payload, editing) => {
    if (["cancelada", "remarcada", "faltou"].includes(payload.status)) return "";
    const matricula = matriculas.find((item) => item.id === payload.matriculaId);
    if (!matricula) return "Vincule a aula a uma matrícula ativa antes de agendar.";
    if (matricula.status !== "ATIVA") return "Somente matrículas ativas podem receber novos agendamentos.";

    const horarios = horariosSeguidas(payload, editing);
    for (const hora of horarios) {
      const mensagem = validarHorario(payload, hora, editing);
      if (mensagem) return mensagem;
    }

    if (!editing && payload.type !== "Exame Prático") {
      const limite = Number(matricula.quantidadeAulas);
      const reservadas = aulas.filter((aula) =>
        aula.matriculaId === matricula.id &&
        aula.type !== "Exame Prático" &&
        ["pendente", "confirmada", "concluida"].includes(aula.status)
      ).length;
      if (Number.isSafeInteger(limite) && limite > 0 && reservadas + horarios.length > limite) {
        return `A matrícula possui ${Math.max(0, limite - reservadas)} aula(s) disponível(is), mas foram solicitadas ${horarios.length}. Ajuste a quantidade ou confira o pacote contratado.`;
      }
    }
    return "";
  };

  const handleAfterSave = async (payload, oldRecord, savedRecord) => {
    const alvos = savedRecord?.criadas?.length
      ? savedRecord.criadas
      : savedRecord?.id
        ? [savedRecord]
        : oldRecord?.id
          ? [oldRecord]
          : [];
    const falhas = [];
    for (const aula of alvos) {
      try {
        const resposta = await base44.functions.invoke("syncAulaGoogle", { aulaId: aula.id });
        const dados = resposta?.data ?? resposta;
        if (!dados?.ok) falhas.push(`${aula.time}: ${dados?.error || "não confirmada"}`);
      } catch (error) {
        falhas.push(`${aula.time}: ${error?.message || "falha de comunicação"}`);
      }
    }
    if (falhas.length) {
      toast({
        variant: "destructive",
        title: "Aula(s) salva(s), mas com falha no Google Agenda",
        description: `${falhas.length} sincronização(ões) pendente(s): ${falhas.slice(0, 2).join("; ")}. Use a sincronização da agenda; não cadastre novamente.`,
      });
    }
  };

  const handleAfterDelete = async (aula) => {
    // O cancelamento da aula precisa remover também o evento correspondente no Google.
    const resposta = await base44.functions.invoke("syncAulaGoogle", { aulaId: aula.id });
    const dados = resposta?.data ?? resposta;
    if (!dados?.ok) {
      throw new Error(dados?.error || "A aula foi cancelada, mas o evento do Google Agenda não foi removido.");
    }
  };

  return (
    <div className="space-y-6">
      <CalendarSyncPanel aulas={aulas} />
      <EnviarAulasPanel aulas={aulas} alunos={alunos} matriculas={matriculas} />
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium text-petrol-700">Sincronizar aulas já cadastradas</p>
          <p className="text-body-sm text-muted-foreground">Envia as aulas existentes para o Google Agenda sem criar novos cadastros no site.</p>
        </div>
        <Button onClick={syncExistingLessons} disabled={syncingExisting || aulas.length === 0} variant="subtle" size="sm" className="w-full sm:w-auto">
          <RefreshCw className={`h-4 w-4 ${syncingExisting ? "animate-spin" : ""}`} />
          {syncingExisting ? "Sincronizando..." : "Sincronizar aulas"}
        </Button>
      </div>
      <AgendaPlanner aulas={aulas} />
      <EntityCrud
        entityName="Aula"
        saveRecord={async (payload, editing) => {
          const aulaBase = { ...payload };
          delete aulaBase.quantidadeAulas;
          const criadas = [];
          const horarios = horariosSeguidas(payload, editing);

          try {
            for (const hora of horarios) {
              const resposta = await base44.functions.invoke("gerenciarAula", {
                acao: editing ? "editar" : "criar",
                ...(editing ? { aulaId: editing.id } : {}),
                aula: { ...aulaBase, time: hora },
              });
              const dados = resposta?.data ?? resposta;
              if (!dados?.ok || !dados?.aula?.id) {
                throw new Error(dados?.error || "O servidor não confirmou a gravação da aula.");
              }
              criadas.push(dados.aula);
            }
          } catch (error) {
            const motivo = mensagemErro(error, "Falha ao cadastrar uma das aulas.");
            if (criadas.length) {
              const falhasCompensacao = [];
              for (const aula of [...criadas].reverse()) {
                try {
                  const respostaRollback = await base44.functions.invoke("gerenciarAula", {
                    acao: "atualizar_status",
                    aulaId: aula.id,
                    status: "cancelada",
                  });
                  const rollback = respostaRollback?.data ?? respostaRollback;
                  if (!rollback?.ok) falhasCompensacao.push(aula.id);
                } catch {
                  falhasCompensacao.push(aula.id);
                }
              }

              if (falhasCompensacao.length) {
                throw new Error(
                  `O agendamento foi interrompido: ${motivo} A compensação não foi confirmada para ${falhasCompensacao.length} aula(s) (IDs: ${falhasCompensacao.join(", ")}). Não repita o cadastro; confira essas aulas na agenda e cancele manualmente se continuarem ativas.`
                );
              }
              throw new Error(
                `O agendamento não foi concluído: ${motivo} As ${criadas.length} aula(s) que chegaram a ser criadas foram canceladas automaticamente. Confira a agenda antes de tentar novamente.`
              );
            }
            throw new Error(motivo);
          }

          if (criadas.length > 1) {
            toast({
              title: `${criadas.length} aulas marcadas`,
              description: `${fmtDate(payload.date)} — ${criadas.map((a) => a.time).join(", ")}.`,
            });
          }
          return { ...criadas[0], criadas };
        }}
        deleteRecord={async (record) => {
          try {
            const resposta = await base44.functions.invoke("gerenciarAula", {
              acao: "atualizar_status",
              aulaId: record.id,
              status: "cancelada",
            });
            const dados = resposta?.data ?? resposta;
            if (!dados?.ok) throw new Error(dados?.error || "Não foi possível cancelar a aula.");
          } catch (error) {
            if (!error?.response) throw error;
            throw new Error(mensagemErro(error, "Não foi possível cancelar a aula."));
          }
        }}
        title="Agenda"
        eyebrow="Aulas"
        description="Cadastre e acompanhe suas aulas e exames. Vincule o aluno e o veículo utilizado para melhorar o controle de aulas e a análise financeira por veículo."
        addLabel="Nova aula"
        fields={fields}
        columns={columns}
        stats={stats}
        sort="date"
        rowActions={(rec) => (
          <button
            type="button"
            onClick={() => enviarAulaWhatsApp(rec)}
            aria-label="Enviar aula para o aluno no WhatsApp"
            title="Enviar data, horário e local no WhatsApp do aluno"
            className="flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-success/10 hover:text-success focus-ring"
          >
            <MessageCircle className="h-4 w-4" />
          </button>
        )}
        onAfterSave={handleAfterSave}
        onAfterDelete={handleAfterDelete}
        validateBeforeSave={validateBeforeSave}
        onFieldChange={(key, value) => {
          if (key === "type" && value === "Exame Prático") return { quantidadeAulas: "1" };
          if (key === "alunoId") {
            const doAluno = matriculas.filter((m) => m.alunoId === value && m.status !== "CANCELADA");
            return {
              studentName: alunos.find((aluno) => aluno.id === value)?.name || "",
              matriculaId: doAluno.length === 1 ? doAluno[0].id : "",
            };
          }
          if (key === "matriculaId") {
            const matricula = matriculas.find((m) => m.id === value);
            if (!matricula) return {};
            return {
              alunoId: matricula.alunoId || "",
              studentName: matricula.alunoNome || alunos.find((a) => a.id === matricula.alunoId)?.name || "",
            };
          }
          return {};
        }}
      />
    </div>
  );
}