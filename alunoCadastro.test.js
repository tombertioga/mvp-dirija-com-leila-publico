import { beforeEach, describe, expect, it } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import cadastrarAluno from "./base44/functions/cadastrarAluno/entry";
import atualizarDadosAluno from "./base44/functions/atualizarDadosAluno/entry";

const ADMIN = { id: "admin-1", role: "admin", full_name: "Admin" };
const CPF_VALIDO = "52998224725";

function request(url, body) {
  return new Request(`https://app.base44.app/functions/${url}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
async function chamar(handler, url, body) {
  const response = await handler(request(url, body));
  return { status: response.status, body: await response.json() };
}
function paginada(registros) {
  return {
    filterFn: async (_query, options) => options
      ? { items: registros, next_cursor: null, has_more: false }
      : registros,
  };
}

beforeEach(() => {
  __resetMockState();
  __mockState.user = ADMIN;
});

describe("cadastrarAluno", () => {
  it("cria aluno com CPF válido e número sequencial", async () => {
    const criados = [];
    __mockState.entities.Aluno = {
      ...paginada([]),
      create: async (data) => {
        const aluno = { id: "aluno-1", ...data };
        criados.push(aluno);
        return aluno;
      },
    };
    const result = await chamar(cadastrarAluno, "cadastrarAluno", { name: "Pessoa Teste", cpf: CPF_VALIDO });
    expect(result.status).toBe(200);
    expect(result.body.aluno.cpf).toBe("529.982.247-25");
    expect(result.body.aluno.numeroCadastro).toBe("001");
    expect(criados).toHaveLength(1);
  });

  it("rejeita CPF já cadastrado após consultar a coleção paginada", async () => {
    const antigo = { id: "aluno-antigo", name: "Pessoa Existente", cpf: "529.982.247-25" };
    __mockState.entities.Aluno = {
      ...paginada([antigo]),
      create: async () => { throw new Error("não deveria criar"); },
    };
    const result = await chamar(cadastrarAluno, "cadastrarAluno", { name: "Pessoa Nova", cpf: CPF_VALIDO });
    expect(result.status).toBe(409);
    expect(result.body.error).toContain("CPF já cadastrado");
  });

  it("recusa CPF inválido e usuário não administrador", async () => {
    expect((await chamar(cadastrarAluno, "cadastrarAluno", { name: "Teste", cpf: "11111111111" })).status).toBe(400);
    __mockState.user = { id: "user-1", role: "user" };
    expect((await chamar(cadastrarAluno, "cadastrarAluno", { name: "Teste", cpf: CPF_VALIDO })).status).toBe(403);
  });
});

describe("atualizarDadosAluno", () => {
  function configurarAluno(alunos = []) {
    let atual = { id: "aluno-1", name: "Nome Antigo", cpf: "529.982.247-25", phone: "1111" };
    __mockState.entities.Aluno = {
      get: async (id) => id === atual.id ? { ...atual } : null,
      ...paginada(alunos),
      update: async (_id, patch) => { atual = { ...atual, ...patch }; return { ...atual }; },
    };
    return { get atual() { return atual; } };
  }

  it("atualiza dados pessoais mantendo o CPF do próprio aluno", async () => {
    const fake = configurarAluno([]);
    const result = await chamar(atualizarDadosAluno, "atualizarDadosAluno", {
      alunoId: "aluno-1", name: "Nome Corrigido", cpf: CPF_VALIDO, phone: "2222",
    });
    expect(result.status).toBe(200);
    expect(fake.atual.name).toBe("Nome Corrigido");
    expect(fake.atual.phone).toBe("2222");
    expect(fake.atual.cpf).toBe("529.982.247-25");
  });

  it("rejeita CPF pertencente a outro aluno sem alterar os dados", async () => {
    const fake = configurarAluno([{ id: "aluno-2", name: "Outra Pessoa", cpf: "529.982.247-25" }]);
    const result = await chamar(atualizarDadosAluno, "atualizarDadosAluno", {
      alunoId: "aluno-1", name: "Tentativa", cpf: CPF_VALIDO, phone: "9999",
    });
    expect(result.status).toBe(409);
    expect(fake.atual.phone).toBe("1111");
  });

  it("não permite alterar campos de matrícula ou status do aluno", async () => {
    const fake = configurarAluno([]);
    const result = await chamar(atualizarDadosAluno, "atualizarDadosAluno", {
      alunoId: "aluno-1", name: "Nome Corrigido", cpf: CPF_VALIDO,
      status: "inativo", numeroCadastro: "999", matriculaId: "outra",
    });
    expect(result.status).toBe(200);
    expect(fake.atual.status).toBeUndefined();
    expect(fake.atual.numeroCadastro).toBeUndefined();
    expect(fake.atual.matriculaId).toBeUndefined();
  });

  it("exige perfil administrativo e aluno existente", async () => {
    __mockState.user = { id: "user-1", role: "user" };
    expect((await chamar(atualizarDadosAluno, "atualizarDadosAluno", { alunoId: "aluno-1", name: "Teste" })).status).toBe(403);
    __mockState.user = ADMIN;
    configurarAluno([]);
    expect((await chamar(atualizarDadosAluno, "atualizarDadosAluno", { alunoId: "inexistente", name: "Teste" })).status).toBe(404);
  });
});
