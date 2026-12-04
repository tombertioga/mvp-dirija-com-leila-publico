import { describe, it, expect, beforeEach } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import venderAulasAdicionais from "./base44/functions/venderAulasAdicionais/entry";

const ADMIN = { id: "admin-1", role: "admin", full_name: "Admin", email: "admin@example.test" };
const NON_ADMIN = { id: "user-1", role: "user" };

function request(body) {
  return new Request("https://app.base44.app/functions/venderAulasAdicionais", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function call(body) {
  const response = await venderAulasAdicionais(request(body));
  return { status: response.status, body: await response.json() };
}

function setupMatricula(initial = {}) {
  let registro = {
    id: "mat-1",
    alunoId: "aluno-1",
    status: "ATIVA",
    quantidadeAulas: 10,
    valorContratado: 1000,
    historicoVendasAdicionais: [],
    ...initial,
  };
  __mockState.entities.Matricula = {
    get: async (id) => id === registro.id ? { ...registro } : null,
    update: async (_id, patch) => {
      registro = { ...registro, ...patch };
      return { ...registro };
    },
  };
  return { get atual() { return registro; } };
}

const BASE = {
  matriculaId: "mat-1",
  operacaoId: "operacao-teste-001",
  quantidadeAulas: 4,
  valorAdicional: 400,
};

beforeEach(() => {
  __resetMockState();
  __mockState.user = ADMIN;
});

describe("venderAulasAdicionais", () => {
  it("exige autenticação e perfil administrativo", async () => {
    __mockState.user = null;
    expect((await call(BASE)).status).toBe(401);
    __mockState.user = NON_ADMIN;
    expect((await call(BASE)).status).toBe(403);
  });

  it("valida quantidade, valor e identificadores", async () => {
    const fake = setupMatricula();
    expect((await call({ ...BASE, quantidadeAulas: 0 })).status).toBe(400);
    expect((await call({ ...BASE, valorAdicional: -1 })).status).toBe(400);
    expect((await call({ ...BASE, operacaoId: "" })).status).toBe(400);
    expect(fake.atual.quantidadeAulas).toBe(10);
    expect(fake.atual.valorContratado).toBe(1000);
  });

  it("soma quantidade e valor na matrícula e registra histórico", async () => {
    const fake = setupMatricula();
    const result = await call(BASE);
    expect(result.status).toBe(200);
    expect(result.body.ok).toBe(true);
    expect(fake.atual.quantidadeAulas).toBe(14);
    expect(fake.atual.valorContratado).toBe(1400);
    expect(fake.atual.historicoVendasAdicionais).toHaveLength(1);
    expect(fake.atual.historicoVendasAdicionais[0].operacaoId).toBe(BASE.operacaoId);
  });

  it("não soma novamente quando a mesma operação é repetida", async () => {
    const fake = setupMatricula();
    const first = await call(BASE);
    const second = await call(BASE);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(second.body.repetida).toBe(true);
    expect(fake.atual.quantidadeAulas).toBe(14);
    expect(fake.atual.valorContratado).toBe(1400);
    expect(fake.atual.historicoVendasAdicionais).toHaveLength(1);
  });


  it("rejeita reutilizar a mesma chave com quantidade ou valor de venda diferentes", async () => {
    const fake = setupMatricula();
    expect((await call(BASE)).status).toBe(200);
    const result = await call({ ...BASE, quantidadeAulas: 5, valorAdicional: 500 });
    expect(result.status).toBe(409);
    expect(result.body.error).toMatch(/identificador de operação já foi utilizado/i);
    expect(fake.atual.quantidadeAulas).toBe(14);
    expect(fake.atual.valorContratado).toBe(1400);
    expect(fake.atual.historicoVendasAdicionais).toHaveLength(1);
  });

  it("rejeita matrículas que não estejam ativas", async () => {
    setupMatricula({ status: "CONCLUIDA" });
    const result = await call(BASE);
    expect(result.status).toBe(409);
  });

  it("retorna 404 quando a matrícula não existe", async () => {
    setupMatricula();
    __mockState.entities.Matricula.get = async () => null;
    expect((await call(BASE)).status).toBe(404);
  });
});
