import {
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
  Clock,
} from "lucide-react";

const WEEKDAY_HEADERS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const MONTH_NAMES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function formatCellLabel(cell) {
  if (!cell) return "";
  const { dayNum, dateStr, dayData, isPast } = cell;
  const [, m] = dateStr.split("-");
  const monthName = MONTH_NAMES[Number(m) - 1];
  const slots = dayData?.slots?.length || 0;
  if (isPast) return `${dayNum} de ${monthName}, data passada`;
  if (slots > 0) return `${dayNum} de ${monthName}, ${slots} horário${slots > 1 ? "s" : ""} disponível${slots > 1 ? "s" : ""}`;
  return `${dayNum} de ${monthName}, sem horários disponíveis`;
}

export default function CalendarPanel({
  viewMonth,
  calendarCells,
  daysByDate,
  expandedDay,
  setExpandedDay,
  canGoBack,
  prevMonth,
  nextMonth,
  todayStr,
  toggleSlot,
  isSlotSelected,
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-2 shadow-card sm:p-5 lg:p-6">
      {/* Navegação de mês */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          disabled={!canGoBack}
          aria-label="Mês anterior"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border text-petrol transition-colors hover:bg-surface focus-ring disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2} />
        </button>
        <h3 className="px-1 text-center font-heading text-base font-semibold text-foreground sm:text-h4">
          {MONTH_NAMES[viewMonth.month]} {viewMonth.year}
        </h3>
        <button
          type="button"
          onClick={nextMonth}
          aria-label="Próximo mês"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-border text-petrol transition-colors hover:bg-surface focus-ring"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2} />
        </button>
      </div>

      {/* Cabeçalho dias da semana */}
      <div className="mt-4 grid grid-cols-7 gap-0.5 sm:mt-5 sm:gap-1.5">
        {WEEKDAY_HEADERS.map((d) => (
          <div
            key={d}
            className="text-center text-[0.65rem] font-semibold uppercase tracking-wide text-muted-foreground sm:text-caption"
          >
            {d}
          </div>
        ))}
      </div>

      {/* Grade do calendário */}
      <div className="mt-1.5 grid grid-cols-7 gap-0.5 sm:gap-1.5">
        {calendarCells.map((cell, i) => {
          if (!cell) return <div key={i} className="min-h-[44px] sm:aspect-square" />;
          const { dayNum, dateStr, dayData, selectedCount, isPast } = cell;
          const hasSlots = !isPast && dayData && dayData.slots.length > 0;
          const isExpanded = expandedDay === dateStr;
          const isToday = dateStr === todayStr;

          return (
            <button
              key={dateStr}
              type="button"
              disabled={!hasSlots}
              onClick={() => hasSlots && setExpandedDay(isExpanded ? null : dateStr)}
              aria-label={formatCellLabel(cell)}
              aria-pressed={isExpanded}
              className={`relative flex min-h-[44px] min-w-0 flex-col items-center justify-center rounded-lg border text-[0.8rem] font-medium transition-all focus-ring sm:aspect-square sm:text-caption ${
                isExpanded
                  ? "border-primary bg-primary text-primary-foreground shadow-soft"
                  : hasSlots
                  ? "border-success/50 bg-success/5 text-foreground hover:border-success hover:bg-success/10"
                  : isPast
                  ? "border-transparent text-muted-foreground/30"
                  : "border-border/40 text-muted-foreground/50"
              } ${isToday && !isExpanded && hasSlots ? "ring-1 ring-primary/40" : ""}`}
            >
              <span className={isExpanded ? "font-bold" : ""}>{dayNum}</span>
              {hasSlots && (
                <span
                  className={`mt-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.625rem] font-bold ${
                    isExpanded
                      ? "bg-white/25 text-white"
                      : selectedCount > 0
                      ? "bg-primary text-primary-foreground"
                      : "bg-success/20 text-success"
                  }`}
                  aria-hidden="true"
                >
                  {selectedCount > 0 ? (
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  ) : (
                    dayData.slots.length
                  )}
                </span>
              )}
              {isToday && !hasSlots && (
                <span className="mt-0.5 h-1 w-1 rounded-full bg-muted-foreground/30" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Legenda */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-caption text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="flex h-4 w-4 items-center justify-center rounded border border-success/50 bg-success/5 text-[0.5rem] font-bold text-success">
            3
          </span>
          Disponível
        </span>
        <span className="flex items-center gap-1.5">
          <span className="flex h-4 w-4 items-center justify-center rounded border border-primary bg-primary text-primary-foreground">
            <Check className="h-2.5 w-2.5" strokeWidth={3} />
          </span>
          Dia selecionado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="flex h-4 w-4 items-center justify-center rounded border border-transparent text-[0.5rem] text-muted-foreground/30">
            ·
          </span>
          Indisponível
        </span>
      </div>

      {/* Horários do dia expandido */}
      {expandedDay && daysByDate[expandedDay] && (
        <div className="mt-4 rounded-xl border border-border bg-surface p-3 sm:mt-5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-overline font-heading font-semibold uppercase tracking-[0.15em] text-petrol">
                {daysByDate[expandedDay].weekday}
              </p>
              <p className="mt-0.5 text-body font-semibold text-foreground">
                {daysByDate[expandedDay].readableDate}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {daysByDate[expandedDay].isToday && (
                <span className="rounded-full bg-success/10 px-2.5 py-1 text-caption font-semibold text-success">
                  Hoje
                </span>
              )}
              <button
              type="button"
              onClick={() => setExpandedDay(null)}
              aria-label="Fechar horários"
              className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground focus-ring"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {daysByDate[expandedDay].slots.map((slot) => {
              const isSelected = isSlotSelected(slot.start);
              return (
                <li key={slot.start}>
                  <button
                    type="button"
                    onClick={() => toggleSlot(daysByDate[expandedDay], slot)}
                    aria-pressed={isSelected}
                    aria-label={`${slot.hourLabel}, ${isSelected ? "selecionado" : "disponível"}`}
                    className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border px-3 text-body-sm font-medium transition-colors focus-ring ${
                      isSelected
                        ? "border-primary bg-primary/10 text-petrol"
                        : "border-border bg-card text-foreground hover:border-petrol/40 hover:bg-petrol/5"
                    }`}
                  >
                    <Clock className={`h-3.5 w-3.5 ${isSelected ? "text-petrol" : "text-muted-foreground"}`} strokeWidth={1.75} />
                    {slot.hourLabel}
                    {isSelected && <Check className="h-3.5 w-3.5 text-petrol" strokeWidth={2.5} />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!expandedDay && (
        <div className="mt-4 flex items-center justify-center gap-2 text-body-sm text-muted-foreground">
          <CalendarClock className="h-4 w-4 shrink-0" strokeWidth={1.6} />
          Toque em um dia destacado para ver os horários
        </div>
      )}
    </div>
  );
}