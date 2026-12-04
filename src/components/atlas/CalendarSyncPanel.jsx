import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { CalendarDays, Loader2, AlertTriangle, CalendarX, RefreshCw } from "lucide-react";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export default function CalendarSyncPanel({ aulas = [] }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchEvents = async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await base44.functions.invoke("googleCalendarEvents", {});
      setEvents(res.data?.events || []);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const getEventTime = (isoStr) => {
    const d = new Date(isoStr);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  const formatLabel = (isoStr) => {
    const datePart = isoStr.slice(0, 10);
    const [y, m, d] = datePart.split("-");
    const dow = new Date(`${datePart}T12:00:00-03:00`).getUTCDay();
    return `${WEEKDAYS[dow]} ${d} de ${MONTHS[Number(m) - 1]}`;
  };

  const hasConflict = (event) => {
    const eventStart = new Date(event.start).getTime();
    const eventEnd = new Date(event.end).getTime();

    return aulas.some((a) => {
      if (!a.date || !a.time) return false;
      const lessonStart = new Date(`${a.date}T${a.time}:00-03:00`).getTime();
      if (!Number.isFinite(lessonStart)) return false;
      // As aulas são comparadas como blocos de 60 minutos, conforme os horários oferecidos no site.
      const lessonEnd = lessonStart + 60 * 60 * 1000;
      return lessonStart < eventEnd && lessonEnd > eventStart;
    });
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 lg:p-6">
      <div className="flex items-center gap-2">
        <CalendarDays className="h-5 w-5 text-petrol-700" strokeWidth={1.75} />
        <h2 className="font-heading text-h5 font-semibold text-petrol-700">Google Agenda</h2>
        <span className="ml-auto flex items-center gap-1.5 text-caption text-muted-foreground">
          {error ? (
            <span className="text-destructive">Falha ao carregar</span>
          ) : loading ? (
            "Sincronizando…"
          ) : (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              {events.length} evento{events.length !== 1 ? "s" : ""} · próximos 14 dias
            </>
          )}
        </span>
        <button
          type="button"
          onClick={fetchEvents}
          aria-label="Atualizar"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface hover:text-petrol-700 focus-ring"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} strokeWidth={1.75} />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-petrol-700" strokeWidth={1.75} />
          <span className="text-body-sm">Buscando eventos…</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
          <CalendarX className="h-7 w-7 text-muted-foreground" strokeWidth={1.5} />
          <p className="text-body-sm text-muted-foreground">Não foi possível carregar a agenda.</p>
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
          <CalendarX className="h-7 w-7 text-muted-foreground" strokeWidth={1.5} />
          <p className="text-body-sm text-muted-foreground">Nenhum evento nos próximos 14 dias.</p>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {events.map((event) => {
            const conflict = hasConflict(event);
            return (
              <li key={event.id} className="flex items-center gap-3 py-3">
                <div className="flex w-24 shrink-0 flex-col">
                  <span className="text-caption font-medium text-muted-foreground">
                    {formatLabel(event.start)}
                  </span>
                  <span className="font-heading text-body-sm font-semibold text-petrol-700">
                    {getEventTime(event.start)}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body-sm font-medium text-foreground">{event.title}</p>
                  {event.calendarName && event.calendarName !== "Principal" && (
                    <p className="truncate text-caption text-muted-foreground">{event.calendarName}</p>
                  )}
                </div>
                {conflict && (
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-warning/10 px-2.5 py-1 text-caption font-semibold text-warning">
                    <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2} />
                    Possível duplicidade
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-4 border-t border-border pt-3 text-caption text-muted-foreground">
        Eventos dos calendários acessíveis à conta Google conectada, incluindo calendários compartilhados · compare com as aulas cadastradas abaixo para evitar duplicidade.
      </p>
    </div>
  );
}