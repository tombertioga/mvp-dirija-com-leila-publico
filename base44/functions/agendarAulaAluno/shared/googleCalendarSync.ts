const TIMEZONE = 'America/Sao_Paulo';

function eventDateTime(date: string, time: string): string {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(time || '');
  if (!dateMatch || !timeMatch) {
    throw new Error('Data ou horário da aula inválido');
  }

  const [, yearText, monthText, dayText] = dateMatch;
  const [, hourText, minuteText] = timeMatch;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);

  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  const validDate =
    calendarDate.getUTCFullYear() === year &&
    calendarDate.getUTCMonth() === month - 1 &&
    calendarDate.getUTCDate() === day;
  const validTime = hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;

  if (!validDate || !validTime) {
    throw new Error('Data ou horário da aula inválido');
  }

  return new Date(date + 'T' + time + ':00-03:00').toISOString();
}

async function deterministicEventId(aulaId: string): Promise<string> {
  const bytes = new TextEncoder().encode(`base44-aula:${aulaId}`);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function googleRequest(url: string, accessToken: string, init: RequestInit = {}) {
  return fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });
}

function montarEvento(aula: any, aulaId: string) {
  const start = eventDateTime(aula.date, aula.time);
  const end = new Date(new Date(start).getTime() + 60 * 60 * 1000).toISOString();
  const ehExame = aula.type === 'Exame Prático';
  const categoria = ['A', 'B'].includes(aula.categoria) ? aula.categoria : '';
  const rotuloCategoria = categoria ? ` (${categoria === 'A' ? 'cat. A, moto' : 'cat. B, carro'})` : '';
  return {
    summary: ehExame
      ? `Exame prático${rotuloCategoria} — ${aula.studentName || 'Aluno'}`
      : `Aula de direção — ${aula.studentName || 'Aluno'}`,
    description: [
      ehExame ? 'Exame prático do Detran. Não é aula do pacote.' : '',
      aula.type ? `Tipo: ${aula.type}` : '',
      ehExame && categoria ? `Categoria: ${categoria}` : '',
      aula.location ? `Local: ${aula.location}` : '',
      aula.notes ? `Observações: ${aula.notes}` : '',
      `Referência interna da aula: ${aulaId}`,
    ].filter(Boolean).join('\n'),
    location: aula.location || undefined,
    start: { dateTime: start, timeZone: TIMEZONE },
    end: { dateTime: end, timeZone: TIMEZONE },
    extendedProperties: { private: { base44AulaId: aulaId } },
  };
}

export async function sincronizarEventoGoogle(base44: any, aula: any) {
  if (!aula?.id) throw new Error('Aula sem identificador.');
  const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlecalendar');
  if (!accessToken) throw new Error('Conexão Google Agenda indisponível.');

  const calendarId = aula.googleCalendarId || 'primary';
  const eventId = aula.googleCalendarEventId || await deterministicEventId(aula.id);
  const event = montarEvento(aula, aula.id);
  const baseUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`;
  let response: Response;
  let action: string;

  if (aula.googleCalendarEventId) {
    response = await googleRequest(`${baseUrl}/${encodeURIComponent(eventId)}`, accessToken, {
      method: 'PATCH',
      body: JSON.stringify(event),
    });
    action = 'updated';
    if (response.status === 404 || response.status === 410) {
      response = await googleRequest(baseUrl, accessToken, { method: 'POST', body: JSON.stringify({ ...event, id: eventId }) });
      action = 'created';
    }
  } else {
    response = await googleRequest(baseUrl, accessToken, { method: 'POST', body: JSON.stringify({ ...event, id: eventId }) });
    action = 'created';

    // POST pode ter sido concluído no Google mesmo que a resposta tenha se perdido.
    // O ID determinístico permite recuperar o evento em retry sem duplicá-lo.
    if (response.status === 409) {
      response = await googleRequest(`${baseUrl}/${encodeURIComponent(eventId)}`, accessToken);
      action = 'recovered';
    }
  }

  if (!response.ok) throw new Error('O Google Agenda não confirmou a sincronização.');
  const googleEvent = await response.json();
  if (!googleEvent?.id || googleEvent.id !== eventId ||
      googleEvent?.extendedProperties?.private?.base44AulaId !== aula.id) {
    throw new Error('O evento retornado pelo Google não corresponde a esta aula.');
  }

  await base44.asServiceRole.entities.Aula.update(aula.id, {
    googleCalendarEventId: googleEvent.id,
    googleCalendarId: calendarId,
    googleCalendarSyncStatus: 'sincronizado',
    googleCalendarSyncError: '',
    googleCalendarSyncUpdatedAt: new Date().toISOString(),
  });

  return { eventId: googleEvent.id, action };
}