import { describe, it, expect, beforeEach } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import gerenciarAulaHandler from "./base44/functions/gerenciarAula/entry";

function makeRequest(body) {
  return new Request("https://app.base44.app/functions/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function call(body) {
  const response = await gerenciarAulaHandler(makeRequest(body));
  return { status: response.status, body: await response.json() };
}

function setup({ aula = {}, quantidadeAulas = 10, reservadas = [] } = {}) {
  let atualizacoes = 0;
  __mockState.user = { id: "admin-1", role: "admin", email: "leila@example.test" };
  const aulaAtual = {
    id: "aula-1",
    alunoId: "aluno-1",
    matriculaId: "matricula-1",
    date: "2026-12-10",
    time: "10:00",
    type: "Primeira Habilitação",
    status: "pendente",
    ...aula,
  };
  __mockState.entities = {
    Aula: {
      get: async (id) => id === "aula-1" ? aulaAtual : null,
      filterFn: async () => reservadas,
      update: async (id, patch) => {
        atualizacoes += 1;
        return { ...aulaAtual, ...patch, id };
      },
    },
    Matricula: {
      get: async (id) => id === "matricula-1" ? {
        id: "matricula-1", alunoId: "aluno-1", status: "ATIVA", quantidadeAulas,
      } : null,
    },
    BloqueioAgenda: {
      filterFn: async () => [],
    },
  };
  return () => atualizacoes;
}

beforeEach(() => __resetMockState());

describe("gerenciarAula — integridade do vínculo na edição", () => {
  it("rejeita tentativa de mover aula para outra matrícula", async () => {
    const totalAtualizacoes = setup();
    const { status, body } = await call({
      acao: "editar",
      aulaId: "aula-1",
      aula: { matriculaId: "matricula-2", status: "confirmada" },
    });
    expect(status).toBe(400);
    expect(body.error).toMatch(/vínculo da matrícula/i);
    expect(totalAtualizacoes()).toBe(0);
  });

  it("rejeita tentativa de trocar o aluno vinculado", async () => {
    const totalAtualizacoes = setup();
    const { status, body } = await call({
      acao: "editar",
      aulaId: "aula-1",
      aula: { alunoId: "aluno-2" },
    });
    expect(status).toBe(400);
    expect(body.error).toMatch(/vínculo do aluno/i);
    expect(totalAtualizacoes()).toBe(0);
  });

  it("rejeita status desconhecido", async () => {
    const totalAtualizacoes = setup();
    const { status, body } = await call({
      acao: "editar",
      aulaId: "aula-1",
      aula: { status: "qualquer_status" },
    });
    expect(status).toBe(400);
    expect(body.error).toMatch(/status.*inválido/i);
    expect(totalAtualizacoes()).toBe(0);
  });


  it("rejeita converter exame ativo em aula regular quando o pacote já está totalmente reservado", async () => {
    const totalAtualizacoes = setup({
      aula: { type: "Exame Prático", status: "confirmada" },
      quantidadeAulas: 2,
      reservadas: [
        { id: "aula-2", type: "Primeira Habilitação", status: "confirmada" },
        { id: "aula-3", type: "Primeira Habilitação", status: "concluida" },
      ],
    });
    const { status, body } = await call({
      acao: "editar",
      aulaId: "aula-1",
      aula: { type: "Primeira Habilitação", notes: "Alteração parcial sem status" },
    });
    expect(status).toBe(409);
    expect(body.error).toMatch(/limite de aulas/i);
    expect(totalAtualizacoes()).toBe(0);
  });

  it("permite converter exame ativo em aula regular quando ainda há vaga no pacote", async () => {
    const totalAtualizacoes = setup({
      aula: { type: "Exame Prático", status: "confirmada" },
      quantidadeAulas: 3,
      reservadas: [
        { id: "aula-2", type: "Primeira Habilitação", status: "confirmada" },
        { id: "aula-3", type: "Primeira Habilitação", status: "concluida" },
      ],
    });
    const { status, body } = await call({
      acao: "editar",
      aulaId: "aula-1",
      aula: { type: "Primeira Habilitação", notes: "Conversão permitida" },
    });
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(totalAtualizacoes()).toBe(1);
  });

  it("permite editar dados operacionais sem alterar os vínculos", async () => {
    const totalAtualizacoes = setup();
    const { status, body } = await call({
      acao: "editar",
      aulaId: "aula-1",
      aula: { notes: "Ajuste de observação", studentName: "Nome atualizado" },
    });
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(totalAtualizacoes()).toBe(1);
  });
});


describe("gerenciarAula — validação de datas reais", () => {
  it("rejeita data inexistente ao editar uma aula", async () => {
    const totalAtualizacoes = setup();
    const { status, body } = await call({
      acao: "editar",
      aulaId: "aula-1",
      aula: { date: "2026-02-31" },
    });
    expect(status).toBe(400);
    expect(body.error).toMatch(/data ou horário inválido/i);
    expect(totalAtualizacoes()).toBe(0);
  });

  it("rejeita data inexistente ao reativar uma aula", async () => {
    const totalAtualizacoes = setup({
      aula: { date: "2026-02-31", status: "cancelada" },
    });
    const { status, body } = await call({
      acao: "atualizar_status",
      aulaId: "aula-1",
      status: "confirmada",
    });
    expect(status).toBe(400);
    expect(body.error).toMatch(/data ou o horário.*inválido/i);
    expect(totalAtualizacoes()).toBe(0);
  });
});
