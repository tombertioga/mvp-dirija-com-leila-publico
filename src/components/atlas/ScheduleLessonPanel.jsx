import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import MobileSelect from "@/components/ui/mobile-select";
import { Button, Input } from "@/components/ds/index";
import { CalendarPlus, Loader2, CalendarX, Trash2, RefreshCw, AlertCircle, CheckCircle2, MessageCircle } from "lucide-react";
import {
  categoriaDaModalidade,
  categoriaLabel,
  linkWhatsApp,
  mensagemAulaMarcada,
  mensagemAulasAgendadas,
  resumoPacote,
} from "@/lib/agendamentoAula";

const LESSON_TYPES = ["Primeira Habilitação", "Aperfeiçoamento", "Exame Prático", "Baliza", "Outro"];

const HORAS_AULA = Array.from({ length: 12 }, (_, i) => `${String(7 + i).padStart(2, "0")}:00`);

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

const mapProgram = (program) => (LESSON_TYPES.includes(program) ? program : "Outro");

const fmtDay = (v) =>
  v
    ? new Date(`${v}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })
    : "—";

const statusLabel = {
  pendente: "pendente",
  confirmada: "confirmada",
  concluida: "concluída",
  cancelada: "cancelada",
  remarcada: "remarcada",
  faltou: "falta",
};

const statusTone = {
  pendente: "text-warning",
  confirmada: "text-success-700",
  concluida: "text-petrol-700",
  cancelada: "text-destructive",
  remarcada: "text-warning",
  faltou: "text-destructive",
};

export default function ScheduleLessonPanel({ aluno, matricula, onChanged }) {
  const [days, setDays] = useState([]);
  const [aulas, setAulas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [availError, setAvailError] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [type, setType] = useState(mapProgram(matricula?.programa));
  // Categoria A (moto) ou B (carro). Só é escolha livre em matrícula de carro e moto.
  const [categoria, setCategoria] = useState(categoriaDaModalidade(matricula) || "B");
  const multiCategoria = String(matricula?.modalidade || "").toUpperCase() === "CARRO_E_MOTO";
  const [quantidade, setQuantidade] = useState(1);
  const [savingSlot, setSavingSlot] = useState("");
  const [removingId, setRemovingId] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [retro, setRetro] = useState({ data: "", hora: "07:00", situacao: "concluida" });
  const [salvandoRetro, setSalvandoRetro] = useState(false);

  const load = async () => {
    setLoading(true);
    setAvailError(false);
    const [availRes, aulasRes] = await Promise.allSettled([
      base44.functions.invoke("googleCalendarAvailability", {}),
      base44.entities.Aula.filter(
        matricula ? { matriculaId: matricula.id } : { alunoId: aluno.id },
        { sort: "date" },
      ),
    ]);
    const availabilityData = availRes.status === "fulfilled" ? availRes.value?.data : null;
    const availabilityFailed =
      availRes.status !== "fulfilled" ||
      Boolean(availabilityData?.error) ||
      !Array.isArray(availabilityData?.days);

    if (availabilityFailed) {
      setDays([]);
      setAvailError(true);
    } else {
      setDays(availabilityData.days);
    }

    if (aulasRes.status === "fulfilled") {
      const page = aulasRes.value;
      setAulas(Array.isArray(page) ? page : page?.items || []);
    } else {
      setAulas([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [aluno?.id, matricula?.id]);

  useEffect(() => {
    if (days.length > 0 && !days.some((d) => d.date === selectedDate)) {
      setSelectedDate(days[0].date);
    }
  }, [days, selectedDate]);

  const currentDay = days.find((d) => d.date === selectedDate) || null;

  const book = async (slot) => {
    if (!currentDay || savingSlot) return;
    const quantas = Math.min(4, Math.max(1, Number(quantidade) || 1));
    const horaInicial = Number(String(slot.hourLabel).slice(0, 2));
    const horarios = Array.from({ length: quantas }, (_, i) => `${String(horaInicial + i).padStart(2, "0")}:00`);
    const faltando = horarios.filter((hora) => !currentDay.slots.some((opcao) => opcao.hourLabel === hora));
    if (faltando.length > 0) {
      setFeedback({
        tone: "error",
        text: `${quantas} horas seguidas não estão livres a partir das ${slot.hourLabel}. Escolha outro horário de início ou outra quantidade.`,
      });
      return;
    }

    setSavingSlot(slot.start);
    setFeedback(null);
    try {
      // Revalidate immediately before saving so a stale screen cannot book an occupied slot.
      const availability = await base44.functions.invoke("googleCalendarAvailability", {});
      const freshDays = availability?.data?.days;
      const freshDay = Array.isArray(freshDays) ? freshDays.find((day) => day.date === currentDay.date) : null;
      const livre = (hora) =>
        Boolean(freshDay?.slots?.some((freshSlot) => freshSlot.start === `${currentDay.date}T${hora}:00:00-03:00`));
      if (horarios.some((hora) => !livre(hora))) {
        setFeedback({ tone: "error", text: "Esse horário não está mais disponível. Atualize a agenda e escolha outro horário." });
        await load();
        return;
      }

      for (const hora of horarios) {
        const resposta = await base44.functions.invoke("gerenciarAula", {
          acao: "criar",
          aula: {
            alunoId: aluno.id,
            matriculaId: matricula?.id,
            studentName: aluno.name,
            date: currentDay.date,
            time: hora,
            type,
            categoria: multiCategoria ? categoria : categoriaDaModalidade(matricula) || "B",
            status: "confirmada",
          },
        });
        const dados = resposta?.data ?? resposta;
        if (!dados?.ok) throw new Error(dados?.error || "Não foi possível registrar a aula.");
      }
      const rotulo = quantas === 1 ? "Aula marcada" : `${quantas} aulas marcadas`;
      const horariosTexto = quantas === 1 ? horarios[0] : `${horarios[0]} e ${horarios.slice(1).join(", ")}`;
      setFeedback({ tone: "success", text: `${rotulo}: ${currentDay.readableDate} às ${horariosTexto}.` });
      await load();
      onChanged?.();
    } catch (error) {
      setFeedback({ tone: "error", text: error?.response?.data?.error || error?.message || "Não foi possível confirmar a disponibilidade ou marcar a aula. Atualize a agenda e tente novamente." });
      await load();
    } finally {
      setSavingSlot("");
    }
  };

  /** Lança uma aula que já aconteceu, em data anterior a hoje. */
  const registrarAnterior = async () => {
    if (salvandoRetro) return;
    const hoje = new Date().toLocaleDateString("sv-SE");
    if (!retro.data) {
      setFeedback({ tone: "error", text: "Informe a data em que a aula aconteceu." });
      return;
    }
    if (retro.data > hoje) {
      setFeedback({ tone: "error", text: "Para datas futuras, use os horários disponíveis acima." });
      return;
    }
    setSalvandoRetro(true);
    setFeedback(null);
    try {
      const resposta = await base44.functions.invoke("gerenciarAula", {
        acao: "criar",
        aula: {
          alunoId: aluno.id,
          matriculaId: matricula?.id,
          studentName: aluno.name,
          date: retro.data,
          time: retro.hora,
          type,
          categoria: multiCategoria ? categoria : categoriaDaModalidade(matricula) || "B",
          retroativa: true,
          status: retro.situacao,
        },
      });
      const dados = resposta?.data ?? resposta;
      if (!dados?.ok) throw new Error(dados?.error || "Não foi possível registrar a aula.");
      setFeedback({ tone: "success", text: `Aula registrada em ${fmtDay(retro.data)} às ${retro.hora}.` });
      setRetro((s) => ({ ...s, data: "" }));
      await load();
      onChanged?.();
    } catch (error) {
      setFeedback({
        tone: "error",
        text: error?.response?.data?.error || error?.message || "Não foi possível registrar a aula.",
      });
    } finally {
      setSalvandoRetro(false);
    }
  };

  const removeLesson = async (aula) => {
    if (!window.confirm(`Cancelar a aula de ${fmtDay(aula.date)} às ${aula.time}?`)) return;
    setRemovingId(aula.id);
    setFeedback(null);
    try {
      const resposta = await base44.functions.invoke("gerenciarAula", { acao: "atualizar_status", aulaId: aula.id, status: "cancelada" });
      const dados = resposta?.data ?? resposta;
      if (!dados?.ok) throw new Error(dados?.error || "Não foi possível cancelar a aula.");
      setFeedback({ tone: "success", text: "Aula cancelada e horário liberado." });
      await load();
      onChanged?.();
    } catch (error) {
      setFeedback({ tone: "error", text: error?.response?.data?.error || error?.message || "Não foi possível cancelar a aula." });
    } finally {
      setRemovingId("");
    }
  };

  /** Envia ao aluno a aula marcada, com data, horário e local. */
  const enviarAula = (aula) => {
    const href = linkWhatsApp(
      aluno?.whatsapp || aluno?.phone,
      mensagemAulaMarcada({
        alunoNome: aula.studentName || aluno?.name,
        data: aula.date,
        hora: aula.time,
        local: aula.location,
      }),
    );
    if (!href) {
      setFeedback({ tone: "error", text: "Aluno sem WhatsApp cadastrado. Complete o telefone no cadastro." });
      return;
    }
    window.open(href, "_blank", "noopener,noreferrer");
  };

  // Exame prático não é aula do pacote: conta separado do total de aulas na agenda.
  const agendadas = aulas.filter(
    (a) => a.type !== "Exame Prático" && a.status !== "cancelada" && a.status !== "faltou",
  ).length;

  const hojeIso = new Date().toLocaleDateString("sv-SE");
  const proximas = aulas
    .filter(
      (aula) =>
        !["cancelada", "faltou", "concluida"].includes(aula.status) &&
        String(aula.date || "") >= hojeIso,
    )
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  /** Envia todas as aulas agendadas do aluno em uma só mensagem, em ordem de data. */
  const enviarTodasAsAulas = () => {
    const href = linkWhatsApp(
      aluno?.whatsapp || aluno?.phone,
      mensagemAulasAgendadas({
        alunoNome: aluno?.name,
        aulas: proximas,
        local: proximas.find((aula) => aula.location)?.location,
        pacoteNome: matricula?.pacoteNome,
        resumo: resumoPacote({
          matricula,
          aulas,
          agendadas: proximas.filter((aula) => aula.type !== "Exame Prático").length,
        }),
      }),
    );
    if (!href) {
      setFeedback({ tone: "error", text: "Aluno sem WhatsApp cadastrado. Complete o telefone no cadastro." });
      return;
    }
    window.open(href, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="mt-4 rounded-2xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        <CalendarPlus className="h-4 w-4 text-petrol-700" strokeWidth={1.75} />
        <h4 className="font-heading text-body-sm font-semibold text-petrol-700">Agendar aulas</h4>
        <span className="ml-auto text-caption text-muted-foreground">
          {loading ? "Carregando…" : `${agendadas} aula${agendadas === 1 ? "" : "s"} na agenda`}
        </span>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          aria-label="Atualizar horários"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-card hover:text-petrol-700 focus-ring disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.75} />
        </button>
      </div>

      <p className="mt-1.5 text-caption text-muted-foreground">
        Cada aula dura 1 hora. Ao marcar 2 ou mais, as horas seguidas ficam reservadas na agenda. Os horários já ocupados
        ficam indisponíveis automaticamente.
      </p>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> Carregando horários…
        </div>
      ) : availError ? (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-body-sm text-destructive">
          <CalendarX className="h-4 w-4" /> Não foi possível carregar os horários disponíveis.
        </div>
      ) : days.length === 0 ? (
        <p className="mt-3 text-body-sm text-muted-foreground">Nenhum horário disponível nos próximos dias.</p>
      ) : (
        <div className="mt-3 space-y-3">
          <div className={`grid grid-cols-1 gap-3 ${multiCategoria ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"}`}>
            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Dia disponível</label>
              <MobileSelect className={selectClass} value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}>
                {days.map((d) => (
                  <option key={d.date} value={d.date}>
                    {d.weekday} {d.readableDate} · {d.slots.length} horário{d.slots.length === 1 ? "" : "s"}
                  </option>
                ))}
              </MobileSelect>
            </div>
            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Tipo de aula</label>
              <MobileSelect className={selectClass} value={type} onChange={(e) => setType(e.target.value)}>
                {LESSON_TYPES.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </MobileSelect>
            </div>
            {multiCategoria && (
              <div>
                <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Categoria</label>
                <MobileSelect
                  className={selectClass}
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  aria-label="Categoria da aula"
                >
                  <option value="B">B (carro)</option>
                  <option value="A">A (moto)</option>
                </MobileSelect>
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Quantidade de aulas</label>
              <MobileSelect
                className={selectClass}
                value={String(quantidade)}
                onChange={(e) => setQuantidade(Number(e.target.value))}
                aria-label="Quantidade de aulas por horário"
              >
                {[1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? "1 aula (1 hora)" : `${n} aulas seguidas (${n} horas)`}
                  </option>
                ))}
              </MobileSelect>
            </div>
          </div>

          {currentDay && (
            <div className="flex flex-wrap gap-2">
              {currentDay.slots.map((slot) => (
                <button
                  key={slot.start}
                  type="button"
                  disabled={Boolean(savingSlot)}
                  onClick={() => book(slot)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-body-sm font-semibold text-petrol-700 transition-colors hover:border-petrol-300 hover:bg-petrol-50 focus-ring disabled:cursor-wait disabled:opacity-60"
                >
                  {savingSlot === slot.start && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {slot.hourLabel}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-3 rounded-xl border border-dashed border-border bg-card p-3">
        <p className="text-caption font-semibold text-foreground">Lançar aula em data anterior</p>
        <p className="mt-1 text-caption text-muted-foreground">
          Para a aula que já aconteceu: escolha o dia, o horário e se ela entra como concluída.
        </p>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-4">
          <label className="text-caption text-muted-foreground">
            Data
            <Input
              type="date"
              className="mt-1 h-11"
              max={hojeIso}
              value={retro.data}
              onChange={(e) => setRetro((s) => ({ ...s, data: e.target.value }))}
            />
          </label>
          <label className="text-caption text-muted-foreground">
            Horário
            <MobileSelect
              className={`${selectClass} mt-1`}
              value={retro.hora}
              onChange={(e) => setRetro((s) => ({ ...s, hora: e.target.value }))}
              aria-label="Horário da aula anterior"
            >
              {HORAS_AULA.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </MobileSelect>
          </label>
          <label className="text-caption text-muted-foreground">
            Situação
            <MobileSelect
              className={`${selectClass} mt-1`}
              value={retro.situacao}
              onChange={(e) => setRetro((s) => ({ ...s, situacao: e.target.value }))}
              aria-label="Situação da aula anterior"
            >
              <option value="concluida">Concluída (já aconteceu)</option>
              <option value="confirmada">Só registrar na agenda</option>
            </MobileSelect>
          </label>
          <div className="flex items-end">
            <Button size="sm" onClick={registrarAnterior} disabled={salvandoRetro || !retro.data} className="min-h-11 w-full">
              {salvandoRetro ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />} Registrar
            </Button>
          </div>
        </div>
      </div>

      {feedback && (
        <p
          role="status"
          className={`mt-3 flex items-center gap-1.5 text-body-sm ${feedback.tone === "error" ? "text-destructive" : "text-success-700"}`}
        >
          {feedback.tone === "error" ? <AlertCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
          {feedback.text}
        </p>
      )}

      {proximas.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3">
          <p className="text-body-sm text-muted-foreground">
            {proximas.length} aula{proximas.length === 1 ? "" : "s"} agendada{proximas.length === 1 ? "" : "s"} — envie todas de uma vez.
          </p>
          <Button size="sm" onClick={enviarTodasAsAulas} className="ml-auto min-h-10">
            <MessageCircle className="h-4 w-4" /> Enviar todas no WhatsApp
          </Button>
        </div>
      )}

      {aulas.length > 0 && (
        <ul className="mt-4 divide-y divide-border border-t border-border">
          {aulas.map((aula) => (
            <li key={aula.id} className="flex items-center gap-3 py-2.5">
              <span className="min-w-[86px] text-body-sm font-medium text-petrol-700">{fmtDay(aula.date)}</span>
              <span className="min-w-[54px] font-heading text-body-sm font-semibold text-petrol-700">{aula.time || "—"}</span>
              {aula.type === "Exame Prático" ? (
                <span className="min-w-[84px] text-caption font-semibold text-petrol-700">
                  Exame{aula.categoria ? ` cat. ${aula.categoria}` : ""}
                </span>
              ) : (
                <span className={`min-w-[84px] text-caption font-semibold ${statusTone[aula.status] || "text-muted-foreground"}`}>
                  {statusLabel[aula.status] || aula.status || "—"}
                </span>
              )}
              {aula.categoria && aula.type !== "Exame Prático" && (
                <span className="text-caption text-muted-foreground">{categoriaLabel(aula.categoria)}</span>
              )}
              <button
                type="button"
                onClick={() => enviarAula(aula)}
                aria-label="Enviar aula no WhatsApp do aluno"
                className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-success/10 hover:text-success focus-ring"
              >
                <MessageCircle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => removeLesson(aula)}
                disabled={removingId === aula.id}
                aria-label="Cancelar aula"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-ring disabled:opacity-50"
              >
                {removingId === aula.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}