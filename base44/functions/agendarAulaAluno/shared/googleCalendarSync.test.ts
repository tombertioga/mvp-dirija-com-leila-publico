import { afterEach, describe, expect, it, vi } from "vitest";
import { sincronizarEventoGoogle } from "./googleCalendarSync";

const aula = {
  id: "65a1b2c3d4e5f60718293a4b",
  studentName: "Aluno Teste",
  date: "2026-12-04",
  time: "10:00",
  type: "Primeira Habilitação",
  location: "Bertioga",
  notes: "Aula de homologação",
};

function base44Mock(update = vi.fn(async (_id, patch) => patch)) {
  return {
    asServiceRole: {
      connectors: { getConnection: vi.fn(async () => ({ accessToken: "test-token" })) },
      entities: { Aula: { update } },
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("sincronização Google Calendar da função agendarAulaAluno", () => {
  it("cria evento determinístico e grava vínculo na aula", async () => {
    const update = vi.fn(async (_id, patch) => patch);
    const base44 = base44Mock(update);
    let payload;
    vi.stubGlobal("fetch", vi.fn(async (_url, init) => {
      payload = JSON.parse(init.body);
      return Response.json({
        id: payload.id,
        extendedProperties: { private: { base44AulaId: aula.id } },
      });
    }));

    const result = await sincronizarEventoGoogle(base44, aula);
    expect(result.action).toBe("created");
    expect(payload.id).toMatch(/^[0-9a-f]{64}$/);
    expect(payload.start.dateTime).toBe("2026-12-04T13:00:00.000Z");
    expect(update).toHaveBeenCalledWith(aula.id, expect.objectContaining({
      googleCalendarEventId: payload.id,
      googleCalendarSyncStatus: "sincronizado",
    }));
  });

  it("reconcilia conflito 409 recuperando o evento existente", async () => {
    const base44 = base44Mock();
    let payload;
    const fetchMock = vi.fn(async (_url, init) => {
      if (init?.method === "POST") {
        payload = JSON.parse(init.body);
        return new Response("", { status: 409 });
      }
      return Response.json({
        id: payload.id,
        extendedProperties: { private: { base44AulaId: aula.id } },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await sincronizarEventoGoogle(base44, aula);
    expect(result.action).toBe("recovered");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("recria evento removido quando PATCH retorna 404", async () => {
    const base44 = base44Mock();
    const existente = { ...aula, googleCalendarEventId: "a".repeat(64) };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockImplementationOnce(async (_url, init) => Response.json({
        id: JSON.parse(init.body).id,
        extendedProperties: { private: { base44AulaId: aula.id } },
      }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await sincronizarEventoGoogle(base44, existente);
    expect(result.action).toBe("created");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejeita aula sem ID e conexão sem token", async () => {
    await expect(sincronizarEventoGoogle(base44Mock(), {})).rejects.toThrow(/identificador/i);
    const base44 = base44Mock();
    base44.asServiceRole.connectors.getConnection.mockResolvedValue({});
    await expect(sincronizarEventoGoogle(base44, aula)).rejects.toThrow(/indisponível/i);
  });

  it("rejeita data e horário inválidos", async () => {
    const base44 = base44Mock();
    await expect(sincronizarEventoGoogle(base44, { ...aula, date: "04/12/2026" })).rejects.toThrow(/data ou horário/i);
    await expect(sincronizarEventoGoogle(base44, { ...aula, time: "25:99" })).rejects.toThrow(/data ou horário/i);
    await expect(sincronizarEventoGoogle(base44, { ...aula, date: "2026-02-30" })).rejects.toThrow(/data ou horário/i);
    await expect(sincronizarEventoGoogle(base44, { ...aula, time: "10:60" })).rejects.toThrow(/data ou horário/i);
  });

  it("não grava sincronização quando a API do Google retorna erro", async () => {
    const update = vi.fn();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("indisponível", { status: 503 })));
    await expect(sincronizarEventoGoogle(base44Mock(update), aula)).rejects.toThrow(/não confirmou/i);
    expect(update).not.toHaveBeenCalled();
  });

  it("rejeita resposta do Google vinculada a outra aula", async () => {
    const update = vi.fn();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({
      id: "evento-diferente",
      extendedProperties: { private: { base44AulaId: "outra-aula" } },
    })));
    await expect(sincronizarEventoGoogle(base44Mock(update), aula)).rejects.toThrow(/não corresponde/i);
    expect(update).not.toHaveBeenCalled();
  });
});
