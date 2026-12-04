import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { sincronizarEventoGoogle } from './shared/googleCalendarSync.ts';

async function removerEventoGoogle(base44: any, aula: any) {
  const { accessToken } = await base44.asServiceRole.connectors.getConnection('googlecalendar');
  if (!accessToken) throw new Error('Conexão Google Agenda indisponível.');
  const calendarId = aula.googleCalendarId || 'primary';
  if (aula.googleCalendarEventId) {
    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(aula.googleCalendarEventId)}`,
      { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } },
    );
    if (!response.ok && response.status !== 404 && response.status !== 410) {
      throw new Error('O Google Agenda não confirmou a remoção do evento.');
    }
  }
  await base44.asServiceRole.entities.Aula.update(aula.id, {
    googleCalendarEventId: '',
    googleCalendarId: '',
    googleCalendarSyncStatus: 'sincronizado',
    googleCalendarSyncError: '',
    googleCalendarSyncUpdatedAt: new Date().toISOString(),
  });
}

export default async function (req: Request): Promise<Response> {
  let base44: any;
  let aulaId: string | null = null;
  try {
    base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Apenas administradores podem sincronizar aulas' }, { status: 403 });

    const body = await req.json().catch(() => null);
    aulaId = body?.aulaId;
    if (typeof aulaId !== 'string' || !aulaId.trim()) {
      return Response.json({ error: 'aulaId é obrigatório' }, { status: 400 });
    }

    const aula = await base44.asServiceRole.entities.Aula.get(aulaId).catch(() => null);
    if (!aula) return Response.json({ error: 'Aula não encontrada' }, { status: 404 });

    if (['cancelada', 'remarcada', 'faltou'].includes(aula.status)) {
      await removerEventoGoogle(base44, aula);
      return Response.json({ ok: true, action: aula.googleCalendarEventId ? 'deleted' : 'nothing_to_delete', aulaId });
    }

    const resultado = await sincronizarEventoGoogle(base44, aula);
    return Response.json({
      ok: true,
      action: resultado.action,
      aulaId,
      googleEventId: resultado.eventId,
      googleCalendarSyncStatus: 'sincronizado',
    });
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : 'Erro interno ao sincronizar com o Google Agenda.';
    // Registra a falha sem apagar o vínculo existente: a próxima tentativa
    // precisa conseguir atualizar ou remover o mesmo evento, sem duplicá-lo.
    if (base44 && aulaId) {
      await base44.asServiceRole.entities.Aula.update(aulaId, {
        googleCalendarSyncStatus: 'pendente',
        googleCalendarSyncError: mensagem.slice(0, 500),
        googleCalendarSyncUpdatedAt: new Date().toISOString(),
      }).catch(() => null);
    }
    return Response.json({ error: mensagem }, { status: 502 });
  }
}