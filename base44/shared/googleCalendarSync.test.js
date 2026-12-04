import { afterEach, describe, expect, it, vi } from 'vitest';
import { sincronizarEventoGoogle } from './googleCalendarSync';

const aula = {
  id: '65a1b2c3d4e5f60718293a4b',
  studentName: 'Aluno Teste',
  date: '2026-12-04',
  time: '10:00',
  type: 'Primeira Habilitação',
  location: 'Bertioga',
  notes: 'Aula de homologação',
};

function base44Mock(update = vi.fn(async (_id, patch) => patch)) {
  return {
    asServiceRole: {
      connectors: { getConnection: vi.fn(async () => ({ accessToken: 'test-token' })) },
      entities: { Aula: { update } },
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('sincronização Google Calendar de aulas', () => {
  it('cria evento com ID determinístico e grava o vínculo na Aula', async () => {
    const update = vi.fn(async (_id, patch) => patch);
    const base44 = base44Mock(update);
    let payload;
    const fetchMock = vi.fn(async (_url, init) => {
      payload = JSON.parse(init.body);
      return Response.json({
        id: payload.id,
        extendedProperties: { private: { base44AulaId: aula.id } },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await sincronizarEventoGoogle(base44, aula);

    expect(result.action).toBe('created');
    expect(payload.id).toMatch(/^[0-9a-f]{64}$/);
    expect(payload.summary).toContain('Aluno Teste');
    expect(payload.start.dateTime).toBe('2026-12-04T13:00:00.000Z');
    expect(update).toHaveBeenCalledWith(aula.id, expect.objectContaining({
      googleCalendarEventId: payload.id,
      googleCalendarId: 'primary',
      googleCalendarSyncStatus: 'sincronizado',
    }));
  });

  it('recupera um evento criado quando a resposta do POST foi perdida, sem duplicar', async () => {
    const base44 = base44Mock();
    let payload;
    const fetchMock = vi.fn(async (url, init) => {
      if (init?.method === 'POST') {
        payload = JSON.parse(init.body);
        return new Response('', { status: 409 });
      }
      return Response.json({
        id: payload.id,
        extendedProperties: { private: { base44AulaId: aula.id } },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await sincronizarEventoGoogle(base44, aula);

    expect(result.action).toBe('recovered');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toContain(encodeURIComponent(payload.id));
  });

  it('não grava como sincronizado quando o Google falha', async () => {
    const update = vi.fn();
    const base44 = base44Mock(update);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('indisponível', { status: 503 })));

    await expect(sincronizarEventoGoogle(base44, aula)).rejects.toThrow(/não confirmou/i);
    expect(update).not.toHaveBeenCalled();
  });

  it('atualiza o mesmo evento em vez de criar outro quando já existe vínculo', async () => {
    const base44 = base44Mock();
    const existente = { ...aula, googleCalendarEventId: 'a'.repeat(64), googleCalendarId: 'primary' };
    const fetchMock = vi.fn(async (_url, init) => Response.json({
      id: existente.googleCalendarEventId,
      extendedProperties: { private: { base44AulaId: aula.id } },
    }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await sincronizarEventoGoogle(base44, existente);

    expect(result.action).toBe('updated');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].method).toBe('PATCH');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty('id');
  });
});