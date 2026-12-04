import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';

const TIMEZONE = 'America/Sao_Paulo';
const DAYS_AHEAD = 14;

export default async function (req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    let user;
    try {
      user = await base44.auth.me();
    } catch {
      return Response.json({ error: 'Não autorizado' }, { status: 401 });
    }
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') {
      return Response.json({ error: 'Apenas administradores podem acessar a agenda' }, { status: 403 });
    }
    const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlecalendar');

    const now = new Date();
    const endDate = new Date();
    endDate.setDate(now.getDate() + DAYS_AHEAD);
    endDate.setHours(23, 59, 59, 0);

    // Descobre todos os calendários acessíveis à conta conectada, incluindo calendários compartilhados.
    const calendars: Array<{ id: string; summary?: string; primary?: boolean }> = [];
    const calendarParams = new URLSearchParams({ minAccessRole: 'reader', maxResults: '250' });
    let calendarPageToken: string | undefined;
    const seenCalendarTokens = new Set<string>();
    do {
      if (calendarPageToken) calendarParams.set('pageToken', calendarPageToken);
      else calendarParams.delete('pageToken');
      const calendarResponse = await fetch(`https://www.googleapis.com/calendar/v3/users/me/calendarList?${calendarParams.toString()}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!calendarResponse.ok) {
        return Response.json({ error: 'Falha ao consultar agenda' }, { status: 502 });
      }
      const calendarPage = await calendarResponse.json();
      if (!calendarPage || !Array.isArray(calendarPage.items)) {
        return Response.json({ error: 'Falha ao consultar agenda' }, { status: 502 });
      }
      calendars.push(...calendarPage.items.filter((calendar: { id?: string }) => typeof calendar.id === 'string'));
      calendarPageToken = calendarPage.nextPageToken;
      if (calendarPageToken) {
        if (typeof calendarPageToken !== 'string' || seenCalendarTokens.has(calendarPageToken)) {
          return Response.json({ error: 'Paginação inválida da lista de calendários' }, { status: 502 });
        }
        seenCalendarTokens.add(calendarPageToken);
      }
    } while (calendarPageToken);

    // Mantém uma alternativa para contas que só retornem o calendário principal.
    if (!calendars.some((calendar) => calendar.primary)) calendars.unshift({ id: 'primary', primary: true });

    const allItems: Array<Record<string, any>> = [];
    for (const calendar of calendars) {
      const params = new URLSearchParams({
        timeMin: now.toISOString(),
        timeMax: endDate.toISOString(),
        singleEvents: 'true',
        orderBy: 'startTime',
        timeZone: TIMEZONE,
        maxResults: '2500',
      });
      const endpoint = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendar.id)}/events`;
      const seenPageTokens = new Set<string>();
      let pageToken: string | undefined;
      do {
        if (pageToken) params.set('pageToken', pageToken);
        else params.delete('pageToken');
        const response = await fetch(`${endpoint}?${params.toString()}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!response.ok) return Response.json({ error: "Falha ao consultar agenda" }, { status: 502 });
        const page = await response.json();
        if (!page || !Array.isArray(page.items)) break;
        allItems.push(...page.items.map((event: Record<string, any>) => ({
          ...event,
          __calendarName: calendar.summary || (calendar.primary ? 'Principal' : 'Compartilhado'),
          __calendarId: calendar.id,
        })));
        pageToken = page.nextPageToken;
        if (pageToken) {
          if (typeof pageToken !== 'string' || seenPageTokens.has(pageToken)) return Response.json({ error: 'Paginação inválida da agenda' }, { status: 502 });
          seenPageTokens.add(pageToken);
        }
      } while (pageToken);
    }

    const uniqueEvents = new Map<string, Record<string, any>>();
    for (const event of allItems) {
      const start = event.start?.dateTime || event.start?.date;
      const key = `${event.__calendarId}:${event.id}:${start}`;
      if (!uniqueEvents.has(key)) uniqueEvents.set(key, event);
    }
    const events = Array.from(uniqueEvents.values())
      .filter((e) => (e.start?.dateTime && e.end?.dateTime) || (e.start?.date && e.end?.date))
      .map((e) => ({
        id: `${e.__calendarId}:${e.id}`,
        title: e.summary || 'Sem título',
        calendarName: e.__calendarName,
        // Eventos de dia inteiro usam datas finais exclusivas no Google Calendar.
        start: e.start.dateTime || `${e.start.date}T00:00:00-03:00`,
        end: e.end.dateTime || `${e.end.date}T00:00:00-03:00`,
      }))
      .sort((a, b) => a.start.localeCompare(b.start));

    return Response.json({ events, calendars: calendars.map((calendar) => ({ id: calendar.id, name: calendar.summary || (calendar.primary ? 'Principal' : 'Compartilhado'), primary: Boolean(calendar.primary) })) });
  } catch {
    return Response.json({ error: 'Erro interno do servidor' }, { status: 500 });
  }
}