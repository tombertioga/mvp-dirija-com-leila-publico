import { describe, it, expect, beforeEach } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import ajustarCondicoes from "./base44/functions/ajustarCondicoesMatricula/entry";

const ADMIN = { id: "admin-1", role: "admin", full_name: "Admin", email: "admin@example.test" };
const BASE = {
  matriculaId: "mat-1",
  operacaoId: "ajuste-001",
  quantidadeAulas: 10,
  valorContratado: 900,
  valorEntrada: 360,
  formaPagamento: "pix",
  condicaoPagamento: "entrada_40",
  condicoesPagamentoDescricao: "Entrada e parcelas combinadas",
  validadeAte: "2027-06-30",
  observacoes: "Ajuste negociado",
};

function request(body) {
  return new Request("https://app.base44.app/functions/ajustarCondicoesMatricula", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
async function call(body) {
  const response = await ajustarCondicoes(request(body));
  return { status: response.status, body: await response.json() };
}
function setup(initial = {}) {
  let matricula = {
    id: "mat-1", status: "ATIVA", quantidadeAulas: 10, valorReferencia: 1200,
    valorContratado: 1000, historicoAjustesContratuais: [], ...initial,
  };
  __mockState.entities.Matricula = {
    get: async (id) => id === matricula.id ? { ...matricula } : null,
    update: async (_id, patch) => { matricula = { ...matricula, ...patch }; return { ...matricula }; },
  };
  __mockState.entities.RecebimentoAluno = {
    filterFn: async () => ({ items: initial.recebimentos || [], has_more: false }),
  };
  return { get atual() { return matricula; } };
}

beforeEach(() => { __resetMockState(); __mockState.user = ADMIN; });

describe("ajustarCondicoesMatricula", () => {
  it("exige autenticação e perfil administrativo", async () => {
    __mockState.user = null;
    expect((await call(BASE)).status).toBe(401);
    __mockState.user = { id: "u1", role: "user" };
    expect((await call(BASE)).status).toBe(403);
  });

  it("altera condições financeiras sem alterar quantidade e registra histórico", async () => {
    const fake = setup();
    const result = await call(BASE);
    expect(result.status).toBe(200);
    expect(fake.atual.quantidadeAulas).toBe(10);
    expect(fake.atual.valorContratado).toBe(900);
    expect(fake.atual.desconto).toBe(300);
    expect(fake.atual.valorEntrada).toBe(360);
    expect(fake.atual.historicoAjustesContratuais).toHaveLength(1);
    expect(fake.atual.historicoAjustesContratuais[0].operacaoId).toBe("ajuste-001");
  });

  it("bloqueia tentativa de alterar quantidade por este endpoint", async () => {
    const fake = setup();
    const result = await call({ ...BASE, quantidadeAulas: 12 });
    expect(result.status).toBe(409);
    expect(fake.atual.quantidadeAulas).toBe(10);
  });

  it("repete a mesma operação sem aplicar o ajuste duas vezes", async () => {
    const fake = setup();
    await call(BASE);
    const second = await call(BASE);
    expect(second.status).toBe(200);
    expect(second.body.repetida).toBe(true);
    expect(fake.atual.historicoAjustesContratuais).toHaveLength(1);
    expect(fake.atual.valorContratado).toBe(900);
  });


  it("rejeita reutilizar a mesma chave idempotente com condições comerciais diferentes", async () => {
    const fake = setup();
    expect((await call(BASE)).status).toBe(200);
    const result = await call({ ...BASE, valorContratado: 850, valorEntrada: 340 });
    expect(result.status).toBe(409);
    expect(result.body.error).toMatch(/identificador de operação já foi utilizado/i);
    expect(fake.atual.valorContratado).toBe(900);
    expect(fake.atual.historicoAjustesContratuais).toHaveLength(1);
  });

  it("rejeita valor de entrada acima do contratado", async () => {
    const fake = setup();
    const result = await call({ ...BASE, valorEntrada: 901, condicaoPagamento: "personalizado" });
    expect(result.status).toBe(400);
    expect(fake.atual.valorContratado).toBe(1000);
  });

  it("impede reduzir o valor contratado abaixo do total já recebido", async () => {
    const fake = setup({ recebimentos: [
      { id: "rec-1", alunoId: "aluno-1", matriculaId: "mat-1", data: "2026-11-01", valor: 500, formaPagamento: "pix", status: "pago", aulaId: "aula-1" },
      { id: "rec-2", alunoId: "aluno-1", matriculaId: "mat-1", data: "2026-11-02", valor: 450, formaPagamento: "pix", status: "pago", aulaId: "aula-2" },
    ] });
    const result = await call(BASE);
    expect(result.status).toBe(409);
    expect(result.body.error).toContain("inferior ao total já recebido");
    expect(fake.atual.valorContratado).toBe(1000);
  });

  it("não soma recebimentos duplicados ao validar o valor contratado", async () => {
    const duplicado = { id: "rec-1", alunoId: "aluno-1", matriculaId: "mat-1", data: "2026-11-01", valor: 500, formaPagamento: "pix", status: "pago", aulaId: "aula-1" };
    const fake = setup({ recebimentos: [duplicado, { ...duplicado, id: "rec-duplicado" }] });
    const result = await call(BASE);
    expect(result.status).toBe(200);
    expect(fake.atual.valorContratado).toBe(900);
  });

  it("rejeita matrícula não ativa", async () => {
    setup({ status: "PAUSADA" });
    expect((await call(BASE)).status).toBe(409);
  });

  it("mantém a sincronização pendente até o contrato ser atualizado", async () => {
    const fake = setup();
    const saved = await call(BASE);
    expect(saved.status).toBe(200);
    expect(fake.atual.statusSincronizacaoContrato).toBe("pendente");
    expect(fake.atual.contratoSincronizacaoOperacaoId).toBe(BASE.operacaoId);
    const done = await call({
      acao: "finalizar_sincronizacao",
      matriculaId: "mat-1",
      operacaoId: BASE.operacaoId,
    });
    expect(done.status).toBe(200);
    expect(fake.atual.statusSincronizacaoContrato).toBe("sincronizado");
    expect(fake.atual.contratoSincronizacaoErro).toBe("");
  });

  it("registra falha de sincronização e exige a operação pendente correta", async () => {
    const fake = setup();
    await call(BASE);
    const failed = await call({
      acao: "falha_sincronizacao",
      matriculaId: "mat-1",
      operacaoId: BASE.operacaoId,
      erro: "Falha simulada ao gerar nova versão",
    });
    expect(failed.status).toBe(200);
    expect(fake.atual.statusSincronizacaoContrato).toBe("pendente");
    expect(fake.atual.contratoSincronizacaoErro).toContain("Falha simulada");
    const wrong = await call({
      acao: "finalizar_sincronizacao",
      matriculaId: "mat-1",
      operacaoId: "outro-ajuste",
    });
    expect(wrong.status).toBe(409);
    expect(fake.atual.statusSincronizacaoContrato).toBe("pendente");
  });

  it("rejeita forma de pagamento inválida", async () => {
    setup();
    expect((await call({ ...BASE, formaPagamento: "bitcoin" })).status).toBe(400);
  });
});
