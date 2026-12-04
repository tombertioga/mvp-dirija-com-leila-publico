import { beforeEach, describe, expect, it } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import gerarMatricula from "./base44/functions/gerarMatricula/entry";

const ADMIN = { id: "admin-1", role: "admin" };
const ANO = new Date().getFullYear();

function request(body) {
  return new Request("https://app.base44.app/functions/gerarMatricula", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
async function call(body) {
  const response = await gerarMatricula(request(body));
  return { status: response.status, body: await response.json() };
}
function setup({ matriculas = [], aluno = { id: "aluno-1", name: "Pessoa Teste", program: "B" }, pacote = {
  id: "pacote-1", nome: "Pacote Teste", quantidadeAulas: 10, valorReferencia: 1000,
  duracaoAulaMinutos: 60, status: "ativo",
} } = {}) {
  const registros = [...matriculas];
  const excluidos = [];
  __mockState.entities.Aluno = { get: async (id) => id === aluno.id ? aluno : null };
  __mockState.entities.PacoteAulas = { get: async (id) => id === pacote.id ? pacote : null };
  __mockState.entities.Matricula = {
    filterFn: async (query, options) => {
      const encontrados = registros.filter((m) =>
        Object.entries(query || {}).every(([key, value]) => m[key] === value),
      );
      if (options) return { items: encontrados, next_cursor: null, has_more: false };
      return encontrados;
    },
    create: async (data) => {
      const criada = { id: `mat-${registros.length + 1}`, ...data };
      registros.push(criada);
      return criada;
    },
    delete: async (id) => {
      excluidos.push(id);
      const index = registros.findIndex((m) => m.id === id);
      if (index >= 0) registros.splice(index, 1);
    },
  };
  return { registros, excluidos };
}

beforeEach(() => {
  __resetMockState();
  __mockState.user = ADMIN;
});

describe("gerarMatricula", () => {
  const payload = { alunoId: "aluno-1", pacoteId: "pacote-1", modalidade: "CARRO" };

  it("cria matrícula com o próximo número sequencial", async () => {
    const fake = setup({ matriculas: [{ id: "antiga", numeroMatricula: `DCL-${ANO}-000004`, alunoId: "aluno-2", status: "CANCELADA" }] });
    const result = await call(payload);
    expect(result.status).toBe(200);
    expect(result.body.matricula.numeroMatricula).toBe(`DCL-${ANO}-000005`);
    expect(fake.registros).toHaveLength(2);
    expect(fake.excluidos).toEqual([]);
  });

  it("avança sobre número já existente antes de criar", async () => {
    const fake = setup({ matriculas: [
      { id: "antiga", numeroMatricula: `DCL-${ANO}-000006`, alunoId: "aluno-2", status: "CANCELADA" },
      { id: "colisao", numeroMatricula: `DCL-${ANO}-000007`, alunoId: "aluno-3", status: "CANCELADA" },
    ] });
    const result = await call(payload);
    expect(result.status).toBe(200);
    expect(result.body.matricula.numeroMatricula).toBe(`DCL-${ANO}-000008`);
    expect(fake.registros.some((m) => m.id === "colisao")).toBe(true);
    expect(fake.excluidos).toEqual([]);
  });

  it("bloqueia segunda matrícula ativa para o mesmo aluno", async () => {
    const fake = setup({ matriculas: [{ id: "ativa", alunoId: "aluno-1", status: "ATIVA", numeroMatricula: "DCL-2026-000001" }] });
    const result = await call(payload);
    expect(result.status).toBe(409);
    expect(fake.registros).toHaveLength(1);
  });

  it("não apaga registros e não cria se a verificação final continuar ocupada", async () => {
    const fake = setup();
    let verificacoesNumero = 0;
    const original = __mockState.entities.Matricula.filterFn;
    __mockState.entities.Matricula.filterFn = async (query, options) => {
      if (query?.numeroMatricula) {
        verificacoesNumero += 1;
        return { items: [{ id: "registro-existente", numeroMatricula: query.numeroMatricula }], next_cursor: null, has_more: false };
      }
      return original(query, options);
    };
    const result = await call(payload);
    expect(result.status).toBe(503);
    expect(fake.registros).toHaveLength(0);
    expect(fake.excluidos).toEqual([]);
  });

  it("exige administrador", async () => {
    __mockState.user = { id: "user-1", role: "user" };
    expect((await call(payload)).status).toBe(403);
  });
});
