import { useEffect, useState, useMemo } from "react";
import {
  Loader2,
  CalendarX,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useSiteConfig } from "@/lib/SiteConfigContext";
import WhatsAppButton from "./WhatsAppButton";
import CalendarPanel from "./agenda/CalendarPanel";
import BookingSummary from "./agenda/BookingSummary";

function getSaoPauloDateParts(date = new Date()) {
  // O backend calcula a disponibilidade no fuso de São Paulo.
  // O calendário usa o mesmo fuso para evitar divergência para visitantes de outras regiões.
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function getTodayStr() {
  const { year, month, day } = getSaoPauloDateParts();
  return `${year}-${month}-${day}`;
}

function getCurrentSaoPauloMonth() {
  const { year, month } = getSaoPauloDateParts();
  return { year: Number(year), month: Number(month) - 1 };
}

function isValidAvailabilityResponse(data) {
  return Array.isArray(data?.days) && data.days.every((day) =>
    day &&
    typeof day.date === "string" &&
    typeof day.weekday === "string" &&
    typeof day.readableDate === "string" &&
    Array.isArray(day.slots) &&
    day.slots.every((slot) =>
      slot &&
      typeof slot.start === "string" &&
      typeof slot.hourLabel === "string"
    )
  );
}

export default function Disponibilidade() {
  const { whatsappLink } = useSiteConfig();
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState("");
  const [selected, setSelected] = useState([]);
  const [expandedDay, setExpandedDay] = useState(null);
  const [studentName, setStudentName] = useState("");
  const [studentAddress, setStudentAddress] = useState("");
  const [studentAge, setStudentAge] = useState("");

  const todayStr = getTodayStr();
  const [viewMonth, setViewMonth] = useState(getCurrentSaoPauloMonth);

  const refreshAvailability = async () => {
    setRefreshing(true);
    setRefreshError(false);
    setRefreshNotice("");

    try {
      const res = await base44.functions.invoke("googleCalendarAvailability", {});
      if (!isValidAvailabilityResponse(res.data)) {
        throw new Error("Resposta inválida da disponibilidade");
      }
      const freshDays = res.data.days;
      const freshSlots = new Set(freshDays.flatMap((day) => day.slots.map((slot) => slot.start)));
      const now = Date.now();
      const invalidSelected = selected.filter((item) =>
        !freshSlots.has(item.id) || new Date(item.id).getTime() <= now
      );

      setDays(freshDays);
      setError(false);
      setSelected((previous) => previous.filter((item) =>
        freshSlots.has(item.id) && new Date(item.id).getTime() > Date.now()
      ));
      if (invalidSelected.length > 0) {
        setRefreshNotice(
          invalidSelected.length === 1
            ? "Um horário selecionado não está mais disponível e foi removido. Confira a agenda antes de enviar."
            : `${invalidSelected.length} horários selecionados não estão mais disponíveis e foram removidos. Confira a agenda antes de enviar.`
        );
      }
    } catch {
      setRefreshError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await base44.functions.invoke("googleCalendarAvailability", {});
        if (!isValidAvailabilityResponse(res.data)) {
          throw new Error("Resposta inválida da disponibilidade");
        }
        if (active) {
          setDays(res.data.days);
          setLoading(false);
        }
      } catch {
        if (active) {
          setError(true);
          setLoading(false);
        }
      }
    })();
    return () => { active = false; };
  }, []);

  const daysByDate = useMemo(() => {
    const map = {};
    for (const d of days) map[d.date] = d;
    return map;
  }, [days]);

  const canGoBack = useMemo(() => {
    const currentMonth = getCurrentSaoPauloMonth();
    return (
      viewMonth.year > currentMonth.year ||
      (viewMonth.year === currentMonth.year && viewMonth.month > currentMonth.month)
    );
  }, [viewMonth]);

  const calendarCells = useMemo(() => {
    const { year, month } = viewMonth;
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const totalDays = lastDay.getDate();
    const totalCells = Math.ceil((startOffset + totalDays) / 7) * 7;

    const cells = [];
    for (let i = 0; i < totalCells; i++) {
      const dayNum = i - startOffset + 1;
      if (dayNum < 1 || dayNum > totalDays) {
        cells.push(null);
      } else {
        const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
        const dayData = daysByDate[dateStr];
        const selectedCount = selected.filter((s) => s.dateStr === dateStr).length;
        const isPast = dateStr < todayStr;
        const isSunday = new Date(year, month, dayNum).getDay() === 0;
        cells.push({ dayNum, dateStr, dayData, selectedCount, isPast, isSunday });
      }
    }
    return cells;
  }, [viewMonth, daysByDate, selected, todayStr]);

  const toggleSlot = (day, slot) => {
    if (day.date < todayStr || new Date(slot.start).getTime() <= Date.now()) return;
    const slotId = slot.start;
    setSelected((prev) => {
      const exists = prev.find((s) => s.id === slotId);
      if (exists) return prev.filter((s) => s.id !== slotId);
      return [
        ...prev,
        {
          id: slotId,
          dateStr: day.date,
          weekday: day.weekday,
          readableDate: day.readableDate,
          hourLabel: slot.hourLabel,
        },
      ];
    });
  };

  const removeSlot = (slotId) => {
    setSelected((prev) => prev.filter((s) => s.id !== slotId));
  };

  const isSlotSelected = (slotStart) => selected.some((s) => s.id === slotStart);

  const sortedSelected = [...selected].sort((a, b) => a.id.localeCompare(b.id));

  const parsedAge = Number(studentAge);
  const ageIsValid =
    studentAge.trim() !== "" &&
    Number.isInteger(parsedAge) &&
    parsedAge >= 18 &&
    parsedAge <= 100;

  const selectedSlotsAreCurrent = selected.every((item) => {
    if (item.dateStr < todayStr || new Date(item.id).getTime() <= Date.now()) return false;
    return daysByDate[item.dateStr]?.slots?.some((slot) => slot.start === item.id) === true;
  });

  const formIsValid =
    selected.length > 0 &&
    !refreshing &&
    !refreshError &&
    selectedSlotsAreCurrent &&
    studentName.trim().length >= 2 &&
    studentAddress.trim().length >= 5 &&
    ageIsValid;

  const buildWhatsAppMessage = () => {
    const slotLines = sortedSelected
      .map((s) => `• ${s.weekday} (${s.readableDate}) às ${s.hourLabel}`)
      .join("\n");
    return (
      `Olá, Leila! Gostaria de solicitar os seguintes horários:\n\n` +
      `${slotLines}\n\n` +
      `Meus dados:\n` +
      `• Nome: ${studentName}\n` +
      `• Endereço: ${studentAddress}\n` +
      `• Idade: ${studentAge}\n\n` +
      `Quantidade de aulas solicitadas: ${selected.length}\n\n` +
      `Gostaria de consultar os valores e as condições das aulas.\n` +
      `Entendo que os horários estão sujeitos à sua confirmação. Como podemos seguir?`
    );
  };

  const prevMonth = () => {
    if (!canGoBack) return;
    setExpandedDay(null);
    setViewMonth((prev) => {
      const m = prev.month - 1;
      if (m < 0) return { year: prev.year - 1, month: 11 };
      return { ...prev, month: m };
    });
  };

  const nextMonth = () => {
    setExpandedDay(null);
    setViewMonth((prev) => {
      const m = prev.month + 1;
      if (m > 11) return { year: prev.year + 1, month: 0 };
      return { ...prev, month: m };
    });
  };

  return (
    <section className="bg-surface pt-24 pb-10 sm:pt-28 sm:pb-12 lg:pt-32 lg:pb-16" id="disponibilidade">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-10">
        {/* Cabeçalho */}
        <div className="text-center">
          <span className="text-overline font-heading font-semibold uppercase tracking-[0.2em] text-petrol">
            Disponibilidade de horários
          </span>
          <h2 className="mt-3 font-heading text-h3 font-bold text-foreground text-balance lg:text-h2">
            Escolha seus horários
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-body text-muted-foreground text-pretty">
            Navegue pelo calendário do mês, selecione os horários e envie para a
            Leila confirmar pelo WhatsApp.
          </p>
        </div>

        {/* Conteúdo */}
        <div className="mt-6 sm:mt-8">
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-muted-foreground">
              <Loader2 className="h-7 w-7 animate-spin text-petrol" strokeWidth={1.75} />
              <p className="text-body-sm" role="status" aria-live="polite">Consultando agenda…</p>
            </div>
          )}

          {error && !loading && (
            <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
              <CalendarX className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
              <p role="alert" className="max-w-sm text-body-sm text-muted-foreground">
                Não foi possível carregar a agenda agora. Tente consultar novamente ou fale com a Leila pelo WhatsApp.
              </p>
              <button
                type="button"
                onClick={refreshAvailability}
                disabled={refreshing}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-body-sm font-semibold text-foreground transition-colors hover:bg-surface focus-ring disabled:cursor-wait disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
                {refreshing ? "Consultando agenda…" : "Tentar novamente"}
              </button>
              <WhatsAppButton message="Olá, Leila! Gostaria de saber os horários disponíveis esta semana." />
            </div>
          )}

          {!loading && !error && days.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
              <CalendarX className="h-10 w-10 text-muted-foreground" strokeWidth={1.5} />
              <p className="max-w-sm text-body-sm text-muted-foreground">
                A agenda está cheia no momento. Me chame no WhatsApp para
                verificar a próxima disponibilidade.
              </p>
              <WhatsAppButton message="Olá, Leila! Vi que a agenda está cheia. Tem algum horário disponível?" />
            </div>
          )}

          {!loading && !error && days.length > 0 && (
            <>
            <div className="mb-4 flex flex-col items-center justify-between gap-2 sm:flex-row">
              <p className="text-caption text-muted-foreground">Confira novamente antes de enviar sua solicitação.</p>
              <button
                type="button"
                onClick={() => refreshAvailability()}
                disabled={refreshing}
                aria-label="Atualizar horários disponíveis"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-body-sm font-semibold text-foreground transition-colors hover:bg-surface focus-ring disabled:cursor-wait disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} aria-hidden="true" />
                {refreshing ? "Atualizando…" : "Atualizar horários"}
              </button>
            </div>
            {refreshError && (
              <p role="alert" className="mb-4 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-body-sm text-destructive">
                Não foi possível atualizar a agenda. Os horários exibidos podem estar desatualizados; tente novamente antes de solicitar.
              </p>
            )}
            {refreshNotice && (
              <p role="status" aria-live="polite" className="mb-4 rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-body-sm text-foreground">
                {refreshNotice}
              </p>
            )}
            <div className="lg:grid lg:grid-cols-5 lg:gap-6">
              {/* Calendário */}
              <div className="lg:col-span-3">
                <CalendarPanel
                  viewMonth={viewMonth}
                  calendarCells={calendarCells}
                  daysByDate={daysByDate}
                  expandedDay={expandedDay}
                  setExpandedDay={setExpandedDay}
                  canGoBack={canGoBack}
                  prevMonth={prevMonth}
                  nextMonth={nextMonth}
                  todayStr={todayStr}
                  toggleSlot={toggleSlot}
                  isSlotSelected={isSlotSelected}
                />
              </div>

              {/* Resumo */}
              <div className="mt-5 lg:mt-0 lg:col-span-2">
                <BookingSummary
                  sortedSelected={sortedSelected}
                  removeSlot={removeSlot}
                  studentName={studentName}
                  setStudentName={setStudentName}
                  studentAddress={studentAddress}
                  setStudentAddress={setStudentAddress}
                  studentAge={studentAge}
                  setStudentAge={setStudentAge}
                  selectedCount={selected.length}
                  formIsValid={Boolean(formIsValid)}
                  ageIsValid={ageIsValid}
                  whatsappHref={whatsappLink(buildWhatsAppMessage())}
                />
              </div>
            </div>
            </>
          )}
        </div>

        {/* Nota inferior */}
        {!loading && !error && days.length > 0 && (
          <p className="mt-5 flex items-center justify-center gap-2 text-caption text-muted-foreground">
            <CheckCircle2 className="h-4 w-4 text-success" strokeWidth={1.6} />
            Disponibilidade consultada · Horários sujeitos a confirmação
          </p>
        )}
      </div>
    </section>
  );
}