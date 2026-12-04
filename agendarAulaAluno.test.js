import { describe, it, expect, beforeEach } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import agendarAulaAluno from "./base44/functions/agendarAulaAluno/entry";

const TOKEN = "123e4567-e89b-42d3-a456-426614174000";

function request(body) {
  return new Request("https://app.base44.app/functions/agendarAulaAluno", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function call(body) {
  const response = await agendarAulaAluno(request(body));
  return { status: response.status, body: await response.json() };
}

function setup({ matricula = {}, aulas = [] } = {}) {
  const atual = {
    id: "mat-1",
    alunoId: "aluno-1",
    alunoNome: "Aluno Teste",
    numeroMatricula: "HML-001",
    pacoteNome: "Pacote 10 aulas",
    quantidadeAulas: 10,
    status: "ATIVA",
    tokenAgendamento: TOKEN,
    ...matricula,
  };
  __mockState.entities.Matricula = {
    get: async (id) => id === atual.id ? { ...atual } : null,
    filterFn: async (query) => query.tokenAgendamento === atual.tokenAgendamento ? [ { ...atual } ] : [],
    update: async (_id, patch) => Object.assign(atual, patch),
  };
  __mockState.entities.Aluno = {
    get: async (id) => id === "aluno-1" ? {
      id, name: "Aluno Teste", endereco: "Rua de Teste", numeroEndereco: "10",
      bairro: "Centro", cidade: "Bertioga", estado: "SP", cep: "11250-000",
    } : null,
  };
  __mockState.entities.Aula = {
    filterFn: async () => aulas,
  };
  return atual;
}

beforeEach(() => __resetMockState());

describe("agendarAulaAluno — autorização por token", () => {
  it("permite consultar o contexto sem sessão quando o token da matrícula é válido", async () => {
    setup();
    const result = await call({ acao: "contexto", token: TOKEN });
    expect(result.status).toBe(200);
    expect(result.body.ok).toBe(true);
    expect(result.body.alunoNome).toBe("Aluno Teste");
    expect(result.body.restantes).toBe(10);
  });

  it("não permite consultar contexto sem token", async () => {
    setup();
    const result = await call({ acao: "contexto" });
    expect(result.status).toBe(400);
    expect(result.body.error).toMatch(/link de agendamento inválido/i);
  });

  it("não permite consultar contexto com token inexistente", async () => {
    setup();
    const result = await call({ acao: "contexto", token: "123e4567-e89b-42d3-a456-426614174001" });
    expect(result.status).toBe(404);
    expect(result.body.error).toMatch(/link de agendamento inválido/i);
  });

  it("não expõe contexto de matrícula inativa", async () => {
    setup({ matricula: { status: "CANCELADA" } });
    const result = await call({ acao: "contexto", token: TOKEN });
    expect(result.status).toBe(409);
    expect(result.body.error).toMatch(/matrícula não está ativa/i);
  });

  it("exige administrador para gerar o link", async () => {
    setup();
    const result = await call({ acao: "link", matriculaId: "mat-1" });
    expect(result.status).toBe(401);
  });

  it("permite que administrador gere o link da matrícula", async () => {
    setup();
    __mockState.user = { id: "admin-1", role: "admin" };
    const result = await call({ acao: "link", matriculaId: "mat-1" });
    expect(result.status).toBe(200);
    expect(result.body.token).toBe(TOKEN);
  });

  it("rejeita ações desconhecidas antes de consultar qualquer matrícula", async () => {
    const result = await call({ acao: "remover", token: TOKEN });
    expect(result.status).toBe(400);
  });
});
