import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { useSiteConfig } from "@/lib/SiteConfigContext";
import { dataLegivel } from "@/lib/agendamentoAula";
import { AlertCircle, CalendarDays, CheckCircle2, Clock, Loader2, MapPin, RefreshCw } from "lucide-react";

/**
 * Página pública enviada ao aluno pelo WhatsApp: ele escolhe o dia e o horário
 * da aula, e o horário fica reservado na agenda do Atlas na hora.
 */
export default function AgendarAula() {
  const { token } = useParams();
  const { whatsappLink } = useSiteConfig();
  const [contexto, setContexto] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [days, setDays] = useState([]);
  const [availError, setAvailError] = useState(false);
  const [selectedDate, setSelectedDate] = useState("");
  const [salvando, setSalvando] = useState("");
  const [confirmada, setConfirmada] = useState(null);
  const [feedback, setFeedback] = useState("");

  const carregarHorarios = async () => {
    setAvailError(false);
    try {
      const resposta = await base44.functions.invoke("googleCalendarAvailability", { token });
      const dados = resposta?.data ?? resposta;
      if (!Array.isArray(dados?.days)) throw new Error("indisponível");
      setDays(dados.days);
      setSelectedDate(dados.days[0]?.date || "");
    } catch {
      setDays([]);
      setAvailError(true);
    }
  };

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const resposta = await base44.functions.invoke("agendarAulaAluno", { acao: "contexto", token });
        const dados = resposta?.data ?? resposta;
        if (!dados?.ok) throw new Error(dados?.error || "Link inválido.");
        if (!ativo) return;
        setContexto(dados);
        if (Number(dados.restantes) > 0) await carregarHorarios();
      } catch (e) {
        if (ativo) {
          setErro(e?.response?.data?.error || e?.message || "Não foi possível abrir este link.");
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [token]);

  const diaSelecionado = days.find((dia) => dia.date === selectedDate) || null;
  const pacoteCompleto = Number(confirmada?.restantes) === 0;

  const agendar = async (slot) => {
    if (!diaSelecionado || salvando) return;
    setSalvando(slot.start);
    setFeedback("");
    try {
      const resposta = await base44.functions.invoke("agendarAulaAluno", {
        acao: "agendar",
        token,
        date: diaSelecionado.date,
        time: slot.hourLabel,
      });
      const dados = resposta?.data ?? resposta;
      if (!dados?.ok) throw new Error(dados?.error || "Não foi possível agendar.");
      setConfirmada({
        ...dados.aula,
        googleCalendarSyncStatus:
          dados.googleCalendar?.status || dados.aula?.googleCalendarSyncStatus || "pendente",
      });
    } catch (e) {
      setFeedback(e?.response?.data?.error || e?.message || "Não foi possível agendar esse horário.");
      await carregarHorarios();
    } finally {
      setSalvando("");
    }
  };

  const marca = (
    <div className="flex flex-col items-center gap-2">
      <span className="font-heading text-lg font-semibold tracking-tight text-petrol-800">
        Leila Fraleoni
      </span>
      <span className="text-overline font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        Aulas de direção · Bertioga
      </span>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface px-4 pb-16 pt-8">
      <div className="mx-auto w-full max-w-xl">
        <div className="text-center">{marca}</div>

        {carregando ? (
          <div className="mt-10 flex flex-col items-center gap-3 py-16 text-muted-foreground">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
            <p className="text-body-sm">Abrindo a agenda…</p>
          </div>
        ) : erro ? (
          <div className="mt-8 rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
            <AlertCircle className="mx-auto h-9 w-9 text-destructive" />
            <p className="mt-3 text-body font-semibold text-foreground">Link indisponível</p>
            <p className="mt-1 text-body-sm text-muted-foreground">{erro}</p>
            <a
              href={whatsappLink("Olá, Leila! Preciso de um link novo para agendar minha aula.")}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-body-sm font-semibold text-primary-foreground"
            >
              Falar com a Leila
            </a>
          </div>
        ) : confirmada ? (
          <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-sm">
            <CheckCircle2 className="h-10 w-10 text-success" />
            <h1 className="mt-3 font-heading text-h5 font-semibold text-petrol-800">
              {pacoteCompleto ? "Agendamento completo!" : "Aula agendada!"}
            </h1>
            <div className="mt-1 text-body-sm text-muted-foreground">
              {pacoteCompleto
                ? `Essa foi a última aula do seu pacote: todas as ${contexto?.totalAulas} aulas estão agendadas.`
                : confirmada.googleCalendarSyncStatus === "sincronizado"
                  ? "A aula foi reservada e adicionada à agenda da Leila."
                  : "A aula foi reservada no sistema. A sincronização com a agenda da Leila está pendente; ela poderá conferir e concluir essa atualização."}
            {confirmada.googleCalendarSyncStatus !== "sincronizado" && (
              <p role="status" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-caption text-amber-900">
                A reserva está registrada, mas ainda não foi confirmada no Google Agenda. Se precisar de confirmação imediata, fale com a Leila.
              </p>
            )}
            </div>
            <ul className="mt-5 space-y-3 text-body-sm">
              <li className="flex items-start gap-2.5">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="capitalize text-foreground">{dataLegivel(confirmada.date)}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="text-foreground">às {confirmada.time} · duração de 1 hora</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span className="text-foreground">{confirmada.location || "Combinar com a Leila"}</span>
              </li>
            </ul>
            <p className="mt-5 rounded-xl bg-surface px-3 py-2.5 text-caption text-muted-foreground">
              Se precisar remarcar, avise com pelo menos 24 horas de antecedência.
            </p>
            <a
              href={whatsappLink(
                `Olá, Leila! Agendei minha aula pelo link: ${dataLegivel(confirmada.date)} às ${confirmada.time}.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-primary px-6 text-body-sm font-semibold text-primary-foreground"
            >
              Falar com a Leila
            </a>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <p className="text-overline font-semibold uppercase tracking-[0.18em] text-primary">
                Agendar aula
              </p>
              <h1 className="mt-1 font-heading text-h5 font-semibold leading-snug text-petrol-800">
                Olá, {String(contexto?.alunoNome || "").trim().split(/\s+/)[0] || "aluno"}!
              </h1>
              <p className="mt-1 text-body-sm text-muted-foreground">
                Escolha o dia e o horário da sua aula.
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-caption">
                <div>
                  <dt className="text-muted-foreground">Pacote</dt>
                  <dd className="mt-0.5 font-medium text-foreground">{contexto?.pacoteNome || "—"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Aulas disponíveis</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {contexto?.restantes} de {contexto?.totalAulas}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Duração da aula</dt>
                  <dd className="mt-0.5 font-medium text-foreground">1 hora</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Matrícula</dt>
                  <dd className="mt-0.5 font-mono text-foreground">{contexto?.numeroMatricula || "—"}</dd>
                </div>
              </dl>
            </div>

            {contexto?.restantes <= 0 ? (
              <div className="rounded-2xl border border-border bg-card p-5 text-center shadow-sm">
                <CheckCircle2 className="mx-auto h-9 w-9 text-success" />
                <p className="mt-3 font-heading text-h6 font-semibold text-petrol-800">Agendamento completo</p>
                <p className="mt-1 text-body-sm text-muted-foreground">
                  Você já agendou as {contexto?.totalAulas} aulas do seu pacote
                  {contexto?.pacoteNome ? ` (${contexto.pacoteNome})` : ""}. Para remarcar ou renovar, fale com a Leila.
                </p>
                <a
                  href={whatsappLink("Olá, Leila! Já agendei todas as aulas do meu pacote e quero falar com você.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-body-sm font-semibold text-primary-foreground"
                >
                  Falar com a Leila
                </a>
              </div>
            ) : availError ? (
              <div className="rounded-2xl border border-border bg-card p-5 text-center shadow-sm">
                <AlertCircle className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-body-sm text-muted-foreground">
                  Não foi possível carregar os horários agora.
                </p>
                <button
                  type="button"
                  onClick={carregarHorarios}
                  className="mt-4 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-body-sm font-semibold text-foreground"
                >
                  <RefreshCw className="h-4 w-4" /> Tentar novamente
                </button>
              </div>
            ) : days.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-5 text-center shadow-sm">
                <p className="text-body-sm text-muted-foreground">
                  A agenda está cheia no momento. Fale com a Leila para ver a próxima disponibilidade.
                </p>
                <a
                  href={whatsappLink("Olá, Leila! Vi que a agenda está cheia. Tem algum horário disponível?")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-body-sm font-semibold text-primary-foreground"
                >
                  Falar com a Leila
                </a>
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <p className="text-caption font-semibold uppercase tracking-wide text-muted-foreground">
                  1. Escolha o dia
                </p>
                <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
                  {days.map((dia) => {
                    const ativo = dia.date === selectedDate;
                    return (
                      <button
                        key={dia.date}
                        type="button"
                        onClick={() => {
                          setSelectedDate(dia.date);
                          setFeedback("");
                        }}
                        aria-pressed={ativo}
                        className={`flex min-h-14 w-20 shrink-0 flex-col items-center justify-center rounded-xl border px-2 py-2 text-caption transition-colors focus-ring ${
                          ativo
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:border-primary/40"
                        }`}
                      >
                        <span className="font-semibold capitalize">{dia.weekday}</span>
                        <span className={ativo ? "text-primary-foreground/80" : "text-muted-foreground"}>
                          {dia.readableDate}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <p className="mt-5 text-caption font-semibold uppercase tracking-wide text-muted-foreground">
                  2. Escolha o horário
                </p>
                {diaSelecionado && diaSelecionado.slots.length > 0 ? (
                  <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                    {diaSelecionado.slots.map((slot) => (
                      <button
                        key={slot.start}
                        type="button"
                        disabled={Boolean(salvando)}
                        onClick={() => agendar(slot)}
                        className="flex min-h-12 items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-2 text-body-sm font-semibold text-petrol-700 transition-colors hover:border-primary hover:bg-petrol-50 focus-ring disabled:cursor-wait disabled:opacity-60"
                      >
                        {salvando === slot.start ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                        {slot.hourLabel}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-body-sm text-muted-foreground">
                    Nenhum horário livre nesse dia. Escolha outro dia acima.
                  </p>
                )}

                {feedback && (
                  <p role="alert" className="mt-4 flex items-start gap-1.5 rounded-lg bg-destructive/5 px-3 py-2 text-body-sm text-destructive">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {feedback}
                  </p>
                )}

                <p className="mt-4 flex items-start gap-1.5 text-caption text-muted-foreground">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Local da aula: {contexto?.local || "combinar com a Leila"}.
                </p>
                <p className="mt-1.5 flex items-start gap-1.5 text-caption text-muted-foreground">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Cada aula dura 1 hora, contada a partir do horário marcado.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}