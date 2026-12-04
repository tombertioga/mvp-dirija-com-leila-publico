/**
 * Testes da proteção contra recebimentos de alunos duplicados
 * (base44/functions/registerRecebimentoAluno).
 *
 * O arquivo vive na raiz (fora de src/ e base44/) para importar tanto o vitest
 * quanto o handler. O SDK é substituído pelo mock via alias em vitest.config.js.
 *
 * ESTES TESTES NÃO SUBSTITUEM TESTES REAIS DE AUTORIZAÇÃO NO BACKEND: os mocks
 * verificam o tratamento de erros, não o comportamento do SDK em runtime.
 */

import { describe, it, expect, beforeEach } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import registerRecebimentoAluno from "./base44/functions/registerRecebimentoAluno/entry";

const ADMIN = { id: "admin-1", role: "admin", full_name: "Admin", email: "admin@test.com" };
const NON_ADMIN = { id: "user-1", role: "user", full_name: "User", email: "user@test.com" };

const BASE = {
  alunoId: "aluno-1",
  data: "2026-10-14",
  valor: 120,
  formaPagamento: "pix",
  status: "pago",
};

function makeRequest(body) {
  return new Request("https://app.base44.app/functions/registerRecebimentoAluno", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
}

async function callHandler(body) {
  const resposta = await registerRecebimentoAluno(makeRequest(body));
  return { status: resposta.status, body: await resposta.json() };
}

/** Fake em memória da entidade RecebimentoAluno, com filtro por aluno + data. */
function fakeRecebimentos(iniciais = []) {
  let registros = iniciais.map((registro, indice) => ({
    id: `rec-${indice + 1}`,
    created_date: `2026-10-0${indice + 1}T10:00:00.000Z`,
    ...registro,
  }));
  let contador = registros.length;

  const entity = {
    filterFn: async () => registros,
    create: async (data) => {
      contador += 1;
      const criado = { id: `rec-${contador}`, created_date: "2026-10-20T10:00:00.000Z", ...data };
      registros = [...registros, criado];
      return criado;
    },
    get: async (id) => registros.find((registro) => registro.id === id) || null,
    update: async (id, data) => {
      registros = registros.map((registro) => (registro.id === id ? { ...registro, ...data } : registro));
      return registros.find((registro) => registro.id === id);
    },
    delete: async (id) => {
      registros = registros.filter((registro) => registro.id !== id);
    },
  };

  return { entity, get registros() { return registros; } };
}

beforeEach(() => {
  __resetMockState();
  __mockState.entities.Aluno = {
    get: async (id) => id === "aluno-1" ? { id: "aluno-1", name: "Aluna Teste" } : null,
  };
  __mockState.entities.Matricula = {
    get: async (id) => ["mat-1", "mat-2"].includes(id) ? { id, alunoId: "aluno-1" } : null,
  };
  __mockState.entities.Aula = {
    get: async (id) => ["aula-1", "aula-2"].includes(id)
      ? { id, alunoId: "aluno-1", matriculaId: "mat-1" }
      : null,
  };
});

describe("registerRecebimentoAluno — autorização", () => {
  it("retorna 401 quando auth.me lança exceção", async () => {
    __mockState.authThrows = true;
    const { status, body } = await callHandler(BASE);
    expect(status).toBe(401);
    expect(body.error).toMatch(/não autorizado/i);
  });

  it("retorna 401 quando auth.me retorna null", async () => {
    __mockState.user = null;
    expect((await callHandler(BASE)).status).toBe(401);
  });

  it("retorna 403 para usuário sem perfil administrativo", async () => {
    __mockState.user = NON_ADMIN;
    let criados = 0;
    __mockState.entities.RecebimentoAluno = { create: async () => { criados += 1; } };
    const { status, body } = await callHandler(BASE);
    expect(status).toBe(403);
    expect(body.error).toMatch(/administradores/i);
    expect(criados).toBe(0);
  });
});

describe("registerRecebimentoAluno — validação", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
  });

  it("retorna 400 quando o payload está vazio", async () => {
    const { status, body } = await callHandler({});
    expect(status).toBe(400);
    expect(body.error).toContain("alunoId");
  });

  it("retorna 400 para JSON inválido ou corpo que não é objeto", async () => {
    const malformada = new Request("https://app.base44.app/functions/registerRecebimentoAluno", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{invalid-json",
    });
    const resposta = await registerRecebimentoAluno(malformada);
    expect(resposta.status).toBe(400);
    expect((await resposta.json()).error).toContain("JSON válido");

    for (const corpo of [null, [], "texto"]) {
      expect((await callHandler(corpo)).status).toBe(400);
    }
  });

  it("retorna 400 quando data é inválida", async () => {
    for (const data of ["14/10/2026", "2026-02-30", "2026-10-14T10:00:00.000Z"]) {
      const { status, body } = await callHandler({ ...BASE, data });
      expect(status).toBe(400);
      expect(body.error).toContain("data");
    }
  });

  it("retorna 400 quando valor não é um número positivo", async () => {
    for (const valor of ["120", true, null, 0, -50]) {
      const { status, body } = await callHandler({ ...BASE, valor });
      expect(status).toBe(400);
      expect(body.error).toContain("valor");
    }
  });

  it("retorna 400 quando formaPagamento ou status está fora do domínio", async () => {
    const forma = await callHandler({ ...BASE, formaPagamento: "cheque" });
    expect(forma.status).toBe(400);
    expect(forma.body.error).toContain("formaPagamento");

    const status = await callHandler({ ...BASE, status: "cancelado" });
    expect(status.status).toBe(400);
    expect(status.body.error).toContain("status");
  });

  it("retorna 400 quando campos de texto têm tipo inválido ou tamanho excessivo", async () => {
    for (const campo of ["veiculoId", "aulaId", "alunoNome", "referencia", "observacoes"]) {
      const { status, body } = await callHandler({ ...BASE, [campo]: {} });
      expect(status).toBe(400);
      expect(body.error).toContain(campo);
    }
    expect((await callHandler({ ...BASE, referencia: "r".repeat(201) })).status).toBe(400);
    expect((await callHandler({ ...BASE, observacoes: "o".repeat(1001) })).status).toBe(400);
  });
});

describe("registerRecebimentoAluno — integridade dos vínculos", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
  });

  it("rejeita aula vinculada a outro aluno", async () => {
    __mockState.entities.Aula.get = async (id) =>
      id === "aula-outro" ? { id, alunoId: "aluno-2", matriculaId: "mat-2" } : null;
    const fake = fakeRecebimentos([]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status, body } = await callHandler({ ...BASE, aulaId: "aula-outro" });
    expect(status).toBe(400);
    expect(body.error).toMatch(/não pertence a este aluno/i);
    expect(fake.registros).toHaveLength(0);
  });

  it("infere a matrícula da aula quando o formulário envia apenas aulaId", async () => {
    const fake = fakeRecebimentos([]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status, body } = await callHandler({ ...BASE, aulaId: "aula-1" });
    expect(status).toBe(200);
    expect(body.recebimento.matriculaId).toBe("mat-1");
    expect(fake.registros[0].matriculaId).toBe("mat-1");
  });

  it("recupera o vínculo da matrícula ao editar recebimento legado ligado a aula", async () => {
    const fake = fakeRecebimentos([{
      id: "rec-1", ...BASE, aulaId: "aula-1",
      // Registro legado sem matriculaId.
    }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status, body } = await callHandler({
      id: "rec-1", alunoId: BASE.alunoId, data: BASE.data, valor: BASE.valor,
    });
    expect(status).toBe(200);
    expect(body.recebimento.matriculaId).toBe("mat-1");
    expect(fake.registros[0].matriculaId).toBe("mat-1");
  });

  it("rejeita aula que pertence a outra matrícula do mesmo aluno", async () => {
    __mockState.entities.Aula.get = async (id) =>
      id === "aula-outra-matricula" ? { id, alunoId: "aluno-1", matriculaId: "mat-2" } : null;
    const fake = fakeRecebimentos([]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status, body } = await callHandler({ ...BASE, aulaId: "aula-outra-matricula", matriculaId: "mat-1" });
    expect(status).toBe(400);
    expect(body.error).toMatch(/não pertence à matrícula/i);
    expect(fake.registros).toHaveLength(0);
  });

  it("preserva vínculos e observações existentes quando a edição não os reenvia", async () => {
    const fake = fakeRecebimentos([{
      id: "rec-1", ...BASE, formaPagamento: "dinheiro", status: "pendente",
      aulaId: "aula-1", matriculaId: "mat-1",
      veiculoId: "veiculo-1", observacoes: "Manter histórico",
    }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status } = await callHandler({
      id: "rec-1",
      alunoId: BASE.alunoId,
      data: BASE.data,
      valor: BASE.valor,
    });
    expect(status).toBe(200);
    expect(fake.registros[0].formaPagamento).toBe("dinheiro");
    expect(fake.registros[0].status).toBe("pendente");
    expect(fake.registros[0].aulaId).toBe("aula-1");
    expect(fake.registros[0].matriculaId).toBe("mat-1");
    expect(fake.registros[0].veiculoId).toBe("veiculo-1");
    expect(fake.registros[0].observacoes).toBe("Manter histórico");
  });
});

describe("registerRecebimentoAluno — duplicata exata", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
  });

  it("retorna 409 sem criar nenhuma entidade quando o recebimento é idêntico", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE }]);
    let criados = 0;
    __mockState.entities.RecebimentoAluno = {
      ...fake.entity,
      create: async (data) => { criados += 1; return fake.entity.create(data); },
    };

    const { status, body } = await callHandler(BASE);
    expect(status).toBe(409);
    expect(body.error).toMatch(/duplicado/i);
    expect(criados).toBe(0);
    expect(fake.registros).toHaveLength(1);
  });

  it("trata diferenças de caixa e espaços como o mesmo pagamento", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE, formaPagamento: "PIX", status: "PAGO" }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status } = await callHandler(BASE);
    expect(status).toBe(409);
    expect(fake.registros).toHaveLength(1);
  });

  it("considera duplicata o mesmo recebimento vinculado à mesma aula", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE, aulaId: "aula-1" }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    expect((await callHandler({ ...BASE, aulaId: "aula-1" })).status).toBe(409);
    expect(fake.registros).toHaveLength(1);
  });
});

describe("registerRecebimentoAluno — pagamentos legítimos distintos", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
  });

  it("permite o mesmo aluno no mesmo dia com valor diferente", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status, body } = await callHandler({ ...BASE, valor: 150 });
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(fake.registros).toHaveLength(2);
  });

  it("permite valores iguais no mesmo dia quando pertencem a matrículas diferentes", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE, matriculaId: "mat-1" }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status, body } = await callHandler({ ...BASE, matriculaId: "mat-2" });
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(fake.registros).toHaveLength(2);
  });
  it("permite valores iguais com forma de pagamento diferente", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    expect((await callHandler({ ...BASE, formaPagamento: "dinheiro" })).status).toBe(200);
    expect(fake.registros).toHaveLength(2);
  });

  it("permite o mesmo aluno, data e valor em aulas diferentes", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE, aulaId: "aula-1" }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    expect((await callHandler({ ...BASE, aulaId: "aula-2" })).status).toBe(200);
    expect(fake.registros).toHaveLength(2);
  });

  it("permite recebimentos sem aula quando a referência difere", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE, referencia: "Pacote de 10 aulas" }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    expect((await callHandler({ ...BASE, referencia: "Pacote de 15 aulas" })).status).toBe(200);
    expect(fake.registros).toHaveLength(2);
  });
});

describe("registerRecebimentoAluno — isolamento por veículo", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
  });

  it("não bloqueia o mesmo pagamento em veículos diferentes", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE, veiculoId: "veiculo-1" }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status } = await callHandler({ ...BASE, veiculoId: "veiculo-2" });
    expect(status).toBe(200);
    expect(fake.registros).toHaveLength(2);
  });

  it("não confunde veículos cujos identificadores contêm separadores", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE, veiculoId: "a|b" }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    expect((await callHandler({ ...BASE, veiculoId: "a" })).status).toBe(200);
    expect(fake.registros).toHaveLength(2);
  });

  it("bloqueia o mesmo pagamento no mesmo veículo", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE, veiculoId: "veiculo-1" }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    expect((await callHandler({ ...BASE, veiculoId: "veiculo-1" })).status).toBe(409);
    expect(fake.registros).toHaveLength(1);
  });
});

describe("registerRecebimentoAluno — edição do próprio registro", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
  });

  it("salva o próprio registro sem marcá-lo como duplicata", async () => {
    const fake = fakeRecebimentos([{ id: "rec-1", ...BASE, observacoes: "antigo" }]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status, body } = await callHandler({ id: "rec-1", ...BASE, observacoes: "ajustado" });
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(fake.registros).toHaveLength(1);
    expect(fake.registros[0].observacoes).toBe("ajustado");
  });

  it("bloqueia a edição que criaria duplicata com outro registro", async () => {
    const fake = fakeRecebimentos([
      { id: "rec-1", ...BASE, observacoes: "antigo" },
      { id: "rec-2", ...BASE, observacoes: "outro" },
    ]);
    __mockState.entities.RecebimentoAluno = fake.entity;

    const { status, body } = await callHandler({ id: "rec-1", ...BASE, observacoes: "terceiro" });
    expect(status).toBe(409);
    expect(body.error).toMatch(/duplicado/i);
    expect(fake.registros).toHaveLength(2);
  });

  it("retorna 404 quando o registro editado não existe", async () => {
    __mockState.entities.RecebimentoAluno = fakeRecebimentos([]).entity;
    const { status, body } = await callHandler({ id: "rec-inexistente", ...BASE });
    expect(status).toBe(404);
    expect(body.error).toMatch(/não encontrado/i);
  });
});

describe("registerRecebimentoAluno — concorrência", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
  });

  it("remove apenas o registro criado nesta chamada quando perde a corrida (409)", async () => {
    const antigo = { id: "rec-antigo", created_date: "2026-10-01T00:00:00.000Z", ...BASE };
    let registros = [antigo];
    const apagados = [];
    let chamadas = 0;

    __mockState.entities.RecebimentoAluno = {
      filterFn: async () => {
        chamadas += 1;
        // 1ª chamada (pré-criação): o concorrente ainda não "apareceu".
        return chamadas === 1 ? [] : registros;
      },
      create: async (data) => {
        const criado = { id: "rec-novo", created_date: "2026-10-20T00:00:00.000Z", ...data };
        registros = [...registros, criado];
        return criado;
      },
      get: async (id) => registros.find((registro) => registro.id === id) || null,
      delete: async (id) => {
        apagados.push(id);
        registros = registros.filter((registro) => registro.id !== id);
      },
    };

    const { status, body } = await callHandler(BASE);
    expect(status).toBe(409);
    expect(body.error).toMatch(/duplicado/i);
    expect(apagados).toEqual(["rec-novo"]);
    // Nenhum registro pré-existente foi apagado.
    expect(registros.map((registro) => registro.id)).toEqual(["rec-antigo"]);
  });

  it("não apaga o registro concorrente quando o novo registro vence a corrida (200)", async () => {
    const criado = { id: "rec-novo", created_date: "2026-10-01T00:00:00.000Z", ...BASE };
    const concorrente = { id: "rec-concorrente", created_date: "2026-10-20T00:00:00.000Z", ...BASE };
    const apagados = [];
    let chamadas = 0;

    __mockState.entities.RecebimentoAluno = {
      filterFn: async () => {
        chamadas += 1;
        return chamadas === 1 ? [] : [criado, concorrente];
      },
      create: async (data) => ({ ...criado, ...data }),
      get: async () => criado,
      delete: async (id) => { apagados.push(id); },
    };

    const { status, body } = await callHandler(BASE);
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(apagados).toEqual([]);
  });

  it("retorna 500 quando a persistência do novo registro não pode ser confirmada", async () => {
    __mockState.entities.RecebimentoAluno = {
      filterFn: async () => [],
      create: async (data) => ({ id: "rec-1", ...data }),
      get: async () => null,
      delete: async () => {},
    };

    const { status, body } = await callHandler(BASE);
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
  });

  it("retorna 500 genérico sem expor exceção do banco", async () => {
    __mockState.entities.RecebimentoAluno = {
      filterFn: async () => { throw new Error("DATABASE_SECRET_RECEBIMENTO"); },
    };

    const { status, body } = await callHandler(BASE);
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
    expect(JSON.stringify(body)).not.toContain("DATABASE_SECRET_RECEBIMENTO");
  });
});