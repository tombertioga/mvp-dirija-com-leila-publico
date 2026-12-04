import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { listar, listarTodos } from './shared/textoData.ts';

const TIMEZONE = 'America/Sao_Paulo';
const TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WORKING_START_HOUR = 7;
// Limite exclusivo: o último horário de início gerado é 18:00.
const WORKING_END_HOUR = 19;
const SLOT_DURATION_HOURS = 1;
const DAYS_AHEAD = 60;

function formatDateStr(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function getWeekdayLabel(dateStr) {
  const date = new Date(`${dateStr}T12:00:00-03:00`);
  const labels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  return labels[date.getUTCDay()];
}

function getReadableDate(dateStr) {
  const date = new Date(`${dateStr}T12:00:00-03:00`);
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  return `${date.getUTCDate()} de ${months[date.getUTCMonth()]}`;
}

function buildSlotsForDay(dateStr, busyEvents) {
  const slots = [];
  for (let h = WORKING_START_HOUR; h < WORKING_END_HOUR; h += SLOT_DURATION_HOURS) {
    const startIso = `${dateStr}T${String(h).padStart(2, '0')}:00:00-03:00`;
    const endIso = `${dateStr}T${String(h + SLOT_DURATION_HOURS).padStart(2, '0')}:00:00-03:00`;
    const startMs = new Date(startIso).getTime();
    const endMs = new Date(endIso).getTime();

    const isBusy = busyEvents.some((e) => {
      const eStart = new Date(e.start).getTime();
      const eEnd = new Date(e.end).getTime();
      return startMs < eEnd && endMs > eStart;
    });

    const nowMs = Date.now();
    const isPast = startMs < nowMs;

    if (!isBusy && !isPast) {
      slots.push({
        start: startIso,
        end: endIso,
        hourLabel: `${String(h).padStart(2, '0')}:00`,
      });
    }
  }
  return slots;
}

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e: any) => (e?.status === 401 ? null : Promise.reject(e)));
    const body = await req.json().catch(() => ({}));

    // A agenda completa é interna. A página pública só recebe horários livres
    // quando apresenta um token válido de uma matrícula ativa.
    if (user?.role !== 'admin') {
      const token = typeof body?.token === 'string' ? body.token.trim() : '';
      if (!TOKEN_RE.test(token)) {
        return Response.json({ error: 'Link de agendamento inválido.' }, { status: 404 });
      }
      const [matricula] = listar(await base44.asServiceRole.entities.Matricula.filter(
        { tokenAgendamento: token }, { limit: 1 },
      ));
      if (!matricula || matricula.status !== 'ATIVA') {
        return Response.json({ error: 'Link de agendamento inválido ou matrícula inativa.' }, { status: 404 });
      }
    }

    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlecalendar');

    const now = new Date();
    const endDate = new Date();
    endDate.setDate(now.getDate() + DAYS_AHEAD);
    endDate.setHours(23, 59, 59, 0);

    const params = new URLSearchParams({
      timeMin: now.toISOString(),
      timeMax: endDate.toISOString(),
      singleEvents: 'true',
      orderBy: 'startTime',
      timeZone: TIMEZONE,
      maxResults: '2500',
    });
    const endpoint = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
    const allItems = [];
    const seenPageTokens = new Set<string>();
    let pageToken: string | undefined;

    do {
      if (pageToken) params.set('pageToken', pageToken);
      else params.delete('pageToken');
      const response = await fetch(`${endpoint}?${params.toString()}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        return Response.json({ error: 'Falha ao consultar agenda' }, { status: 502 });
      }
      const page = await response.json();
      if (!page || !Array.isArray(page.items)) {
        return Response.json({ error: 'Resposta inválida da agenda' }, { status: 502 });
      }
      allItems.push(...page.items);
      pageToken = page.nextPageToken;
      if (pageToken) {
        if (typeof pageToken !== 'string' || seenPageTokens.has(pageToken)) {
          return Response.json({ error: 'Paginação inválida da agenda' }, { status: 502 });
        }
        seenPageTokens.add(pageToken);
      }
    } while (pageToken);

    const busyEvents = allItems
      .filter((e) => (e.start?.dateTime && e.end?.dateTime) || (e.start?.date && e.end?.date))
      .map((e) => ({
        // Eventos de dia inteiro usam datas finais exclusivas no Google Calendar.
        start: e.start.dateTime || `${e.start.date}T00:00:00-03:00`,
        end: e.end.dateTime || `${e.end.date}T00:00:00-03:00`,
        title: e.summary || 'Ocupado',
      }));

    // As aulas marcadas no app também ocupam o horário, para que a hora
    // agendada fique indisponível automaticamente na agenda e no site.
    try {
      const scheduledLessons = await listarTodos((opcoes) =>
        base44.asServiceRole.entities.Aula.filter({}, opcoes),
      );

      // Só ocupam horário as aulas que realmente acontecem (pendente, confirmada)
      // ou que já aconteceram (concluida). Aula cancelada, remarcada ou com falta
      // não pode manter o horário travado: era isso que bloqueava um horário vazio.
      const OCUPA_HORARIO = ['pendente', 'confirmada', 'concluida'];
      for (const aula of scheduledLessons) {
        if (!aula?.date || !aula?.time || !OCUPA_HORARIO.includes(aula.status)) continue;
        const startMs = new Date(`${aula.date}T${aula.time}:00-03:00`).getTime();
        if (!Number.isFinite(startMs)) continue;
        busyEvents.push({
          start: new Date(startMs).toISOString(),
          end: new Date(startMs + SLOT_DURATION_HOURS * 60 * 60 * 1000).toISOString(),
          title: 'Aula agendada',
        });
      }
    } catch {
      // Fail closed: sem confirmar as aulas internas, não oferecemos horários.
      return Response.json({ error: 'Não foi possível confirmar a ocupação dos horários' }, { status: 502 });
    }

    // Bloqueios pessoais (compromissos lançados no Atlas) também ocupam o horário,
    // mesmo quando não existem no Google Calendar.
    try {
      const blocks = await listarTodos((opcoes) =>
        base44.asServiceRole.entities.BloqueioAgenda.filter({}, opcoes),
      );

      for (const block of blocks) {
        if (!block?.data || block.status === 'cancelado') continue;
        if (block.diaInteiro) {
          const nextDay = new Date(`${block.data}T00:00:00-03:00`);
          nextDay.setDate(nextDay.getDate() + 1);
          busyEvents.push({
            start: `${block.data}T00:00:00-03:00`,
            end: nextDay.toISOString(),
            title: 'Indisponível',
          });
          continue;
        }
        if (!block.horaInicio || !block.horaFim) continue;
        const startMs = new Date(`${block.data}T${block.horaInicio}:00-03:00`).getTime();
        const endMs = new Date(`${block.data}T${block.horaFim}:00-03:00`).getTime();
        if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) continue;
        busyEvents.push({
          start: new Date(startMs).toISOString(),
          end: new Date(endMs).toISOString(),
          title: 'Indisponível',
        });
      }
    } catch {
      // Fail closed: sem confirmar os bloqueios, não oferecemos horários.
      return Response.json({ error: 'Não foi possível confirmar os bloqueios de agenda' }, { status: 502 });
    }

    const days = [];
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const dateObj = new Date();
      dateObj.setDate(dateObj.getDate() + i);
      const dateStr = formatDateStr(dateObj);
      const weekday = getWeekdayLabel(dateStr);

      if (weekday === 'Dom') continue;

      const availableSlots = buildSlotsForDay(dateStr, busyEvents);
      days.push({
        date: dateStr,
        weekday,
        readableDate: getReadableDate(dateStr),
        slots: availableSlots,
        isToday: i === 0,
      });
    }

    const daysWithSlots = days.filter((d) => d.slots.length > 0);

    return Response.json({ days: daysWithSlots });
  } catch {
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}