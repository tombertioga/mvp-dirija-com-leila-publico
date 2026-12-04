import { beforeEach, describe, expect, it } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import consultarResumoFinanceiroMatricula from "./base44/functions/consultarResumoFinanceiroMatricula/entry";

function request(body = { matriculaId: "mat-1" }) {
  return new Request("https://app.base44.app/functions/consultarResumoFinanceiroMatricula", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function setup({ user = { id: "u1", role: "admin" }, matricula = { id: "mat-1", alunoId: "aluno-1", valorContratado: 300 }, recebimentos = [], aulas = {} } = {}) {
  __resetMockState();
  __mockState.user = user;
  Object.assign(__mockState.entities, {
    Matricula: { get: async (id) => id === matricula.id ? matricula : null },
    RecebimentoAluno: {
      filterFn: async (query) => recebimentos.filter((r) =>
        query?.matriculaId ? r.matriculaId === query.matriculaId : query?.alunoId ? r.alunoId === query.alunoId : false
      ),
    },
    Aula: { get: async (id) => aulas[id] || null },
  });
}

describe("consultarResumoFinanceiroMatricula", () => {
  beforeEach(() => __resetMockState());

  it("exige autenticação e perfil administrador", async () => {
    setup({ user: null });
    expect((await consultarResumoFinanceiroMatricula(request())).status).toBe(401);
    setup({ user: { id: "u2", role: "user" } });
    expect((await consultarResumoFinanceiroMatricula(request())).status).toBe(403);
  });

  it("consolida recebimento direto e legado comprovado sem duplicar e separa pendentes", async () => {
    const compartilhado = {
      alunoId: "aluno-1", data: "2026-12-01", valor: 100,
      formaPagamento: "pix", status: "pago", aulaId: "aula-1",
    };
    setup({
      recebimentos: [
        { id: "rec-1", ...compartilhado, matriculaId: "mat-1", created_date: "2026-12-01T10:00:00Z" },
        { id: "rec-legado", ...compartilhado, created_date: "2026-12-01T10:01:00Z" },
        { id: "rec-pendente", alunoId: "aluno-1", matriculaId: "mat-1", data: "2026-12-02", valor: 50, formaPagamento: "dinheiro", status: "pendente" },
        { id: "rec-outro-aluno", alunoId: "aluno-2", matriculaId: "mat-1", data: "2026-12-02", valor: 700, formaPagamento: "pix", status: "pago" },
        { id: "rec-outra", alunoId: "aluno-1", data: "2026-12-03", valor: 900, formaPagamento: "pix", status: "pago", aulaId: "aula-outra" },
      ],
      aulas: {
        "aula-1": { id: "aula-1", alunoId: "aluno-1", matriculaId: "mat-1" },
        "aula-outra": { id: "aula-outra", alunoId: "aluno-1", matriculaId: "mat-2" },
      },
    });

    const response = await consultarResumoFinanceiroMatricula(request());
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.resumo).toMatchObject({
      matriculaId: "mat-1",
      valorContratado: 300,
      valorPago: 100,
      totalPendente: 50,
      saldo: 200,
    });
    expect(body.resumo.recebimentos).toHaveLength(2);
    expect(body.resumo.recebimentos.some((r) => r.id === "rec-outra")).toBe(false);
  });

  it("não atribui recebimento legado sem aula que comprove o vínculo", async () => {
    setup({
      recebimentos: [
        { id: "rec-sem-prova", alunoId: "aluno-1", data: "2026-12-01", valor: 80, formaPagamento: "pix", status: "pago" },
      ],
    });
    const response = await consultarResumoFinanceiroMatricula(request());
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.resumo.valorPago).toBe(0);
    expect(body.resumo.saldo).toBe(300);
  });

  it("falha de forma segura quando a paginação do histórico é incompleta", async () => {
    setup();
    __mockState.entities.RecebimentoAluno.filterFn = async () => ({
      items: [],
      has_more: true,
    });
    const response = await consultarResumoFinanceiroMatricula(request());
    expect(response.status).toBe(503);
  });

  it("retorna 404 para matrícula inexistente", async () => {
    setup();
    const response = await consultarResumoFinanceiroMatricula(request({ matriculaId: "inexistente" }));
    expect(response.status).toBe(404);
  });
});
