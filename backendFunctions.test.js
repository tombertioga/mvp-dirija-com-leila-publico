/**
 * Testes unitários para as funções backend registerPayment e syncAlunoLessons.
 *
 * Este arquivo vive na raiz do projeto (fora de src/ e base44/) para poder
 * importar tanto `vitest` quanto os handlers de base44/functions/.
 *
 * O mock do SDK (base44/shared/base44SdkMock.js) é injetado via alias no
 * vitest.config.js, permitindo que os handlers sejam executados em ambiente
 * Node sem o runtime do Base44.
 *
 * ESTES TESTES NÃO SUBSTITUEM TESTES REAIS DE AUTORIZAÇÃO NO BACKEND.
 * Os mocks verificam o tratamento de erros, mas a validação real de 401/403
 * depende do comportamento do SDK em runtime, que só pode ser testado com
 * um cliente HTTP externo não autenticado.
 */

import { describe, it, expect, beforeEach, vi } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import registerPaymentHandler from "./base44/functions/registerPayment/entry";
import syncAlunoLessonsHandler from "./base44/functions/syncAlunoLessons/entry";
import findDuplicatePaymentsHandler from "./base44/functions/findDuplicatePayments/entry";
import registerPartnerVisitHandler from "./base44/functions/registerPartnerVisit/entry";
import googleCalendarEventsHandler from "./base44/functions/googleCalendarEvents/entry";
import googleCalendarAvailabilityHandler from "./base44/functions/googleCalendarAvailability/entry";
import deleteMyAccountHandler from "./base44/functions/deleteMyAccount/entry";

// --- Helpers ---

function makeRequest(body) {
  return new Request("https://app.base44.app/functions/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
}

async function callHandler(handler, body) {
  const res = await handler(makeRequest(body));
  return { status: res.status, body: await res.json() };
}

const ADMIN = { id: "admin-1", role: "admin", full_name: "Admin", email: "admin@test.com" };
const NON_ADMIN = { id: "user-1", role: "user", full_name: "User", email: "user@test.com" };

beforeEach(() => {
  __resetMockState();
});

// =====================================================================
// registerPayment
// =====================================================================

describe("registerPayment — autorização", () => {
  it("retorna 401 quando não autenticado (auth.me lança exceção)", async () => {
    __mockState.authThrows = true;
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(401);
    expect(body.error).toMatch(/não autorizado/i);
  });

  it("retorna 401 quando auth.me retorna null", async () => {
    __mockState.user = null;
    const { status } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(401);
  });

  it("retorna 403 quando autenticado sem permissão administrativa", async () => {
    __mockState.user = NON_ADMIN;
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(403);
    expect(body.error).toMatch(/administrador/i);
  });
});

describe("registerPayment — validação", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
  });

  it("retorna 400 quando payload está vazio", async () => {
    const { status, body } = await callHandler(registerPaymentHandler, {});
    expect(status).toBe(400);
    expect(body.error).toContain("veiculoId");
  });

  it("retorna 400 para JSON inválido, corpo não objeto ou veiculoId vazio", async () => {
    const malformedRequest = new Request("https://app.base44.app/functions/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{invalid-json",
    });
    const malformedResponse = await registerPaymentHandler(malformedRequest);
    expect(malformedResponse.status).toBe(400);
    expect((await malformedResponse.json()).error).toContain("JSON válido");

    for (const body of [null, [], "texto", "   "]) {
      const { status } = await callHandler(registerPaymentHandler, body);
      expect(status).toBe(400);
    }
  });

  it("retorna 400 quando installmentNumber é inválido", async () => {
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: -5,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(400);
    expect(body.error).toContain("installmentNumber");
  });

  it("retorna 400 quando installmentNumber não é um inteiro numérico JSON", async () => {
    for (const installmentNumber of ["1", true, [], {}]) {
      const { status, body } = await callHandler(registerPaymentHandler, {
        veiculoId: "v1",
        installmentNumber,
        paymentDate: "2026-10-14",
        amountPaid: 500,
      });
      expect(status).toBe(400);
      expect(body.error).toContain("installmentNumber");
    }
  });

  it("retorna 400 quando amountPaid não é positivo", async () => {
    for (const amountPaid of [-100, 0]) {
      const { status } = await callHandler(registerPaymentHandler, {
        veiculoId: "v1",
        installmentNumber: 1,
        paymentDate: "2026-10-14",
        amountPaid,
      });
      expect(status).toBe(400);
    }
  });

  it("retorna 400 quando amountPaid não é um número JSON", async () => {
    for (const amountPaid of ["500", true, null, {}, []]) {
      const { status, body } = await callHandler(registerPaymentHandler, {
        veiculoId: "v1",
        installmentNumber: 1,
        paymentDate: "2026-10-14",
        amountPaid,
      });
      expect(status).toBe(400);
      expect(body.error).toContain("amountPaid");
    }
  });

  it("retorna 400 quando bank ou notes têm tipo inválido", async () => {
    for (const [field, value] of [["bank", true], ["notes", {}]]) {
      const { status, body } = await callHandler(registerPaymentHandler, {
        veiculoId: "v1",
        installmentNumber: 1,
        paymentDate: "2026-10-14",
        amountPaid: 500,
        [field]: value,
      });
      expect(status).toBe(400);
      expect(body.error).toContain(field);
    }
  });

  it("retorna 400 quando bank ou notes excedem o limite de caracteres", async () => {
    for (const [field, value] of [["bank", "b".repeat(101)], ["notes", "n".repeat(1001)]]) {
      const { status, body } = await callHandler(registerPaymentHandler, {
        veiculoId: "v1",
        installmentNumber: 1,
        paymentDate: "2026-10-14",
        amountPaid: 500,
        [field]: value,
      });
      expect(status).toBe(400);
      expect(body.error).toContain(field);
    }
  });

  it("retorna 400 quando paymentDate tem formato inválido", async () => {
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 1,
      paymentDate: "14/10/2026",
      amountPaid: 500,
    });
    expect(status).toBe(400);
    expect(body.error).toContain("paymentDate");
  });

  it("retorna 400 quando paymentDate tem formato correto mas data impossível", async () => {
    for (const paymentDate of ["2026-02-30", "2026-99-99"]) {
      const { status, body } = await callHandler(registerPaymentHandler, {
        veiculoId: "v1",
        installmentNumber: 1,
        paymentDate,
        amountPaid: 500,
      });
      expect(status).toBe(400);
      expect(body.error).toContain("paymentDate");
    }
  });

  it("retorna 404 quando veículo não existe", async () => {
    __mockState.entities.Veiculo = { get: async () => null };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "inexistente",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(404);
    expect(body.error).toMatch(/veículo/i);
  });

  it("retorna 404 quando get do veículo lança exceção", async () => {
    __mockState.entities.Veiculo = { get: async () => { throw new Error("not found"); } };
    const { status } = await callHandler(registerPaymentHandler, {
      veiculoId: "inexistente",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(404);
  });

  it("retorna 400 quando veículo não possui financiamento ativo", async () => {
    __mockState.entities.Veiculo = { get: async () => ({ id: "v1", finTotalInstallments: 0 }) };
    const { status } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(400);
  });

  it("retorna 400 quando total de parcelas do veículo não é inteiro", async () => {
    for (const finTotalInstallments of [10.5, 0.5]) {
      __mockState.entities.Veiculo = {
        get: async () => ({ id: "v1", finTotalInstallments }),
      };
      const { status, body } = await callHandler(registerPaymentHandler, {
        veiculoId: "v1",
        installmentNumber: 1,
        paymentDate: "2026-10-14",
        amountPaid: 500,
      });
      expect(status).toBe(400);
      expect(body.error).toMatch(/financiamento ativo/i);
    }
  });

  it("retorna 400 quando parcela excede total", async () => {
    __mockState.entities.Veiculo = { get: async () => ({ id: "v1", finTotalInstallments: 10 }) };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 15,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(400);
    expect(body.error).toMatch(/excede/i);
  });
});

describe("registerPayment — fluxo de sucesso", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
    __mockState.entities.Veiculo = {
      get: async () => ({ id: "v1", finTotalInstallments: 10, finInstallmentValue: 500 }),
    };
  });

  it("registra pagamento válido e retorna 200", async () => {
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => [],
      create: async (data) => ({ id: "pay-1", ...data }),
      get: async () => ({ id: "pay-1", installmentNumber: 1 }),
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.payment.id).toBe("pay-1");
    expect(body.payment.installmentNumber).toBe(1);
  });
});

describe("registerPayment — duplicidade (pre-check)", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
    __mockState.entities.Veiculo = {
      get: async () => ({ id: "v1", finTotalInstallments: 10, finInstallmentValue: 500 }),
    };
  });

  it("retorna 409 quando parcela já foi registrada", async () => {
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => [{ id: "existing", installmentNumber: 1 }],
      create: async (data) => ({ id: "pay-2", ...data }),
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(409);
    expect(body.error).toMatch(/já foi registrada/i);
  });
});

describe("registerPayment — reconciliação pós-criação (simulação de race condition)", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
    __mockState.entities.Veiculo = {
      get: async () => ({ id: "v1", finTotalInstallments: 10, finInstallmentValue: 500 }),
    };
  });

  it("detecta duplicata concorrente e remove o registro atual (409)", async () => {
    let filterCallCount = 0;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return { items: [], has_more: false }; // pre-check: sem duplicata
        // post-create: dois registros, o atual NÃO é o mais antigo
        return { items: [
          { id: "pay-older", created_date: "2026-10-01" },
          { id: "pay-current", created_date: "2026-10-14" },
        ], has_more: false };
      },
      create: async (data) => ({ id: "pay-current", ...data }),
      delete: async () => {},
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(409);
    expect(body.error).toMatch(/já foi registrada/i);
  });

  it("reconcilia registros encontrados em páginas posteriores", async () => {
    let filterCallCount = 0;
    const deletedIds = [];
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return { items: [], has_more: false };
        if (filterCallCount === 2) return {
          items: [{ id: "pay-current", created_date: "2026-10-14" }],
          has_more: true,
          next_cursor: "next-page",
        };
        return { items: [{ id: "pay-older", created_date: "2026-10-01" }], has_more: false };
      },
      create: async (data) => ({ id: "pay-current", ...data }),
      delete: async (id) => { deletedIds.push(id); },
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(409);
    expect(body.error).toMatch(/já foi registrada/i);
    expect(deletedIds).toEqual(["pay-current"]);
  });

  it("mantém o registro atual quando ele é o mais antigo (200)", async () => {
    let filterCallCount = 0;
    const deletedIds = [];
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return []; // pre-check: sem duplicata
        if (filterCallCount === 2) return [
          { id: "pay-current", created_date: "2026-10-01" },
          { id: "pay-newer", created_date: "2026-10-14" },
        ];
        return [{ id: "pay-current", created_date: "2026-10-01" }];
      },
      create: async (data) => ({ id: "pay-current", ...data }),
      delete: async (id) => { deletedIds.push(id); },
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.payment.id).toBe("pay-current");
    // A duplicata concorrente deve ter sido removida
    expect(deletedIds).toContain("pay-newer");
  });

  it("empate em created_date: vencedor por id menor (atual perdedor → 409)", async () => {
    let filterCallCount = 0;
    const deletedIds = [];
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return [];
        return [
          { id: "pay-aaa", created_date: "2026-10-14T10:00:00.000Z" },
          { id: "pay-zzz", created_date: "2026-10-14T10:00:00.000Z" },
        ];
      },
      create: async (data) => ({ id: "pay-zzz", ...data }),
      delete: async (id) => { deletedIds.push(id); },
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(409);
    expect(body.error).toMatch(/já foi registrada/i);
    expect(deletedIds).toContain("pay-zzz");
    expect(deletedIds).not.toContain("pay-aaa");
  });

  it("empate em created_date: vencedor por id menor (atual vencedor → 200)", async () => {
    let filterCallCount = 0;
    const deletedIds = [];
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return [];
        if (filterCallCount === 2) return [
          { id: "pay-aaa", created_date: "2026-10-14T10:00:00.000Z" },
          { id: "pay-zzz", created_date: "2026-10-14T10:00:00.000Z" },
        ];
        return [{ id: "pay-aaa", created_date: "2026-10-14T10:00:00.000Z" }];
      },
      create: async (data) => ({ id: "pay-aaa", ...data }),
      delete: async (id) => { deletedIds.push(id); },
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(200);
    expect(body.payment.id).toBe("pay-aaa");
    expect(deletedIds).toContain("pay-zzz");
    expect(deletedIds).not.toContain("pay-aaa");
  });

  it("registro atual não está no resultado (removido por outra requisição → 409)", async () => {
    let filterCallCount = 0;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return [];
        return [{ id: "pay-other", created_date: "2026-10-01" }];
      },
      create: async (data) => ({ id: "pay-current", ...data }),
      delete: async () => {},
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(409);
    expect(body.error).toMatch(/já foi registrada/i);
  });

  it("retorna 500 quando falha a exclusão de uma duplicata concorrente", async () => {
    let filterCallCount = 0;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return [];
        return [
          { id: "pay-current", created_date: "2026-10-01T00:00:00.000Z" },
          { id: "pay-duplicate", created_date: "2026-10-02T00:00:00.000Z" },
        ];
      },
      create: async (data) => ({ id: "pay-current", ...data }),
      delete: async () => { throw new Error("DELETE_FAILED_SECRET"); },
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
    expect(JSON.stringify(body)).not.toContain("DELETE_FAILED_SECRET");
  });

  it("três registros concorrentes: atual é vencedor → 200 e remove os outros dois", async () => {
    let filterCallCount = 0;
    const deletedIds = [];
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return [];
        if (filterCallCount === 2) return [
          { id: "pay-bbb", created_date: "2026-10-14T10:00:01.000Z" },
          { id: "pay-aaa", created_date: "2026-10-14T10:00:00.000Z" },
          { id: "pay-ccc", created_date: "2026-10-14T10:00:02.000Z" },
        ];
        return [{ id: "pay-aaa", created_date: "2026-10-14T10:00:00.000Z" }];
      },
      create: async (data) => ({ id: "pay-aaa", ...data }),
      delete: async (id) => { deletedIds.push(id); },
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(200);
    expect(body.payment.id).toBe("pay-aaa");
    expect(deletedIds).toContain("pay-bbb");
    expect(deletedIds).toContain("pay-ccc");
    expect(deletedIds).not.toContain("pay-aaa");
  });

  it("três registros concorrentes: atual é perdedor → 409 e remove apenas a si", async () => {
    let filterCallCount = 0;
    const deletedIds = [];
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return [];
        return [
          { id: "pay-bbb", created_date: "2026-10-14T10:00:01.000Z" },
          { id: "pay-aaa", created_date: "2026-10-14T10:00:00.000Z" },
          { id: "pay-ccc", created_date: "2026-10-14T10:00:02.000Z" },
        ];
      },
      create: async (data) => ({ id: "pay-ccc", ...data }),
      delete: async (id) => { deletedIds.push(id); },
    };
    const { status } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(409);
    expect(deletedIds).toContain("pay-ccc");
    expect(deletedIds).not.toContain("pay-aaa");
    expect(deletedIds).not.toContain("pay-bbb");
  });

  it("ordenação determinística independe da ordem retornada pelo banco", async () => {
    let filterCallCount = 0;
    const deletedIds = [];
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return [];
        if (filterCallCount === 2) {
          // Banco retorna em ordem reversa (mais novo primeiro)
          return [
            { id: "pay-zzz", created_date: "2026-10-14T10:00:02.000Z" },
            { id: "pay-aaa", created_date: "2026-10-14T10:00:00.000Z" },
            { id: "pay-mmm", created_date: "2026-10-14T10:00:01.000Z" },
          ];
        }
        return [{ id: "pay-aaa", created_date: "2026-10-14T10:00:00.000Z" }];
      },
      create: async (data) => ({ id: "pay-aaa", ...data }),
      delete: async (id) => { deletedIds.push(id); },
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(200);
    expect(body.payment.id).toBe("pay-aaa");
    expect(deletedIds).toContain("pay-zzz");
    expect(deletedIds).toContain("pay-mmm");
    expect(deletedIds).not.toContain("pay-aaa");
  });

  it("falha na exclusão da duplicata impede retorno de sucesso", async () => {
    let filterCallCount = 0;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return [];
        return [
          { id: "pay-current", created_date: "2026-10-01" },
          { id: "pay-dup", created_date: "2026-10-14" },
        ];
      },
      create: async (data) => ({ id: "pay-current", ...data }),
      delete: async () => { throw new Error("delete failed"); },
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
  });

  it("falha na auto-exclusão é best-effort (perdedor ainda retorna 409)", async () => {
    let filterCallCount = 0;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        if (filterCallCount === 1) return [];
        return [
          { id: "pay-older", created_date: "2026-10-01" },
          { id: "pay-current", created_date: "2026-10-14" },
        ];
      },
      create: async (data) => ({ id: "pay-current", ...data }),
      delete: async () => { throw new Error("delete failed"); },
    };
    const { status } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(409);
  });

  it("post-create filter vazio mas get confirma registro → 200", async () => {
    let filterCallCount = 0;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        filterCallCount++;
        return [];
      },
      create: async (data) => ({ id: "pay-1", ...data }),
      get: async () => ({ id: "pay-1", installmentNumber: 1 }),
      delete: async () => {},
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
  });

  it("post-create filter vazio e get retorna null → 500", async () => {
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => [],
      create: async (data) => ({ id: "pay-1", ...data }),
      get: async () => null,
      delete: async () => {},
    };
    const { status } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(500);
  });

  it("post-create filter vazio e get lança exceção → 500", async () => {
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => [],
      create: async (data) => ({ id: "pay-1", ...data }),
      get: async () => { throw new Error("connection error"); },
      delete: async () => {},
    };
    const { status } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1", installmentNumber: 1, paymentDate: "2026-10-14", amountPaid: 500,
    });
    expect(status).toBe(500);
  });
});

describe("registerPayment — erro interno", () => {
  it("retorna 500 com mensagem genérica (sem expor detalhes)", async () => {
    __mockState.user = ADMIN;
    __mockState.entities.Veiculo = {
      get: async () => ({ id: "v1", finTotalInstallments: 10, finInstallmentValue: 500 }),
    };
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => { throw new Error("INTERNAL_SECRET_TOKEN_12345"); },
    };
    const { status, body } = await callHandler(registerPaymentHandler, {
      veiculoId: "v1",
      installmentNumber: 1,
      paymentDate: "2026-10-14",
      amountPaid: 500,
    });
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
    expect(body.error).not.toContain("SECRET");
  });
});

// =====================================================================
// syncAlunoLessons
// =====================================================================

describe("findDuplicatePayments — autorização e paginação", () => {
  it("retorna 401 quando auth.me lança exceção", async () => {
    __mockState.authThrows = true;
    const { status } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(401);
  });

  it("retorna 401 quando não existe usuário autenticado", async () => {
    const { status } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(401);
  });

  it("retorna 403 para usuário sem perfil admin", async () => {
    __mockState.user = NON_ADMIN;
    const { status } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(403);
  });

  it("percorre todas as páginas e agrupa duplicatas", async () => {
    __mockState.user = ADMIN;
    const calls = [];
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async (_query, options) => {
        calls.push(options.cursor);
        if (!options.cursor) {
          return { items: [{ id: "p1", veiculoId: "v1", installmentNumber: 2, amountPaid: 100 }], has_more: true, next_cursor: "cursor-2" };
        }
        return { items: [{ id: "p2", veiculoId: "v1", installmentNumber: 2, amountPaid: 100 }], has_more: false, next_cursor: null };
      },
    };
    const { status, body } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(200);
    expect(body.totalRecords).toBe(2);
    expect(body.duplicateGroups).toBe(1);
    expect(body.duplicates[0].count).toBe(2);
    expect(calls).toEqual([undefined, "cursor-2"]);
  });

  it("retorna 500 genérico se has_more não tiver cursor válido", async () => {
    __mockState.user = ADMIN;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => ({ items: [{ id: "p1", veiculoId: "v1", installmentNumber: 1 }], has_more: true, next_cursor: null }),
    };
    const { status, body } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
  });

  it("retorna 500 genérico se o cursor se repetir", async () => {
    __mockState.user = ADMIN;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => ({ items: [], has_more: true, next_cursor: "cursor-1" }),
    };
    const { status, body } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
  });

  it("falha fechado ao exceder 1.000 páginas", async () => {
    __mockState.user = ADMIN;
    let calls = 0;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => {
        calls += 1;
        return { items: [], has_more: true, next_cursor: `cursor-${calls}` };
      },
    };
    const { status, body } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
    expect(calls).toBe(1000);
  });

  it("retorna 500 genérico se a resposta de paginação for inválida", async () => {
    __mockState.user = ADMIN;
    __mockState.entities.PagamentoFinanciamento = { filterFn: async () => ({ has_more: false }) };
    const { status, body } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
  });

  it("retorna 500 genérico se a consulta de pagamentos falhar", async () => {
    __mockState.user = ADMIN;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => { throw new Error("DATABASE_SECRET_QUERY"); },
    };
    const { status, body } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
    expect(JSON.stringify(body)).not.toContain("DATABASE_SECRET_QUERY");
  });

  it("retorna relatório vazio sem mutações quando não há pagamentos", async () => {
    __mockState.user = ADMIN;
    let mutationCalls = 0;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => [],
      create: async () => { mutationCalls++; throw new Error("create should not run"); },
      update: async () => { mutationCalls++; throw new Error("update should not run"); },
      delete: async () => { mutationCalls++; throw new Error("delete should not run"); },
    };
    const { status, body } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(200);
    expect(body.totalRecords).toBe(0);
    expect(body.duplicateGroups).toBe(0);
    expect(body.totalDuplicateRecords).toBe(0);
    expect(body.duplicates).toEqual([]);
    expect(mutationCalls).toBe(0);
  });

  it("não mistura chaves de veículo/parcela que contêm o delimitador antigo", async () => {
    __mockState.user = ADMIN;
    __mockState.entities.PagamentoFinanciamento = {
      filterFn: async () => [
        { id: "p1", veiculoId: "a::b", installmentNumber: 1 },
        { id: "p2", veiculoId: "a", installmentNumber: "b::1" },
      ],
    };
    const { status, body } = await callHandler(findDuplicatePaymentsHandler, {});
    expect(status).toBe(200);
    expect(body.totalRecords).toBe(2);
    expect(body.duplicateGroups).toBe(0);
  });
});

describe("registerPartnerVisit — validação e erros", () => {
  it("retorna 400 para refCode vazio ou excessivamente longo", async () => {
    const empty = await callHandler(registerPartnerVisitHandler, { refCode: "  " });
    const long = await callHandler(registerPartnerVisitHandler, { refCode: "x".repeat(101) });
    expect(empty.status).toBe(400);
    expect(long.status).toBe(400);
  });

  it("remove espaços externos do código antes de consultar o parceiro", async () => {
    let filterPayload;
    __mockState.entities.Parceiro = {
      filterFn: async (filter) => {
        filterPayload = filter;
        return [{ id: "partner-1", refCode: "abc", totalVisits: 0 }];
      },
      update: async () => ({}),
    };
    const { status, body } = await callHandler(registerPartnerVisitHandler, { refCode: "  abc  " });
    expect(status).toBe(200);
    expect(filterPayload).toEqual({ refCode: "abc" });
    expect(body.refCode).toBe("abc");
  });

  it("não contabiliza visita quando o parceiro está inativo", async () => {
    let updateCalls = 0;
    __mockState.entities.Parceiro = {
      filterFn: async () => [{ id: "partner-1", refCode: "abc", active: false, totalVisits: 3 }],
      update: async () => { updateCalls++; },
    };
    const { status, body } = await callHandler(registerPartnerVisitHandler, { refCode: "abc" });
    expect(status).toBe(410);
    expect(body.error).toBe("Parceiro inativo");
    expect(updateCalls).toBe(0);
  });

  it("recusa código duplicado sem escolher um parceiro arbitrariamente", async () => {
    let updateCalls = 0;
    __mockState.entities.Parceiro = {
      filterFn: async () => [
        { id: "partner-1", refCode: "abc", totalVisits: 3 },
        { id: "partner-2", refCode: "abc", totalVisits: 8 },
      ],
      update: async () => { updateCalls++; },
    };
    const { status, body } = await callHandler(registerPartnerVisitHandler, { refCode: "abc" });
    expect(status).toBe(409);
    expect(body.error).toBe("Código de parceiro ambíguo");
    expect(updateCalls).toBe(0);
  });

  it("incrementa contador numérico sem concatenação de strings", async () => {
    let updatePayload;
    __mockState.entities.Parceiro = {
      filterFn: async () => [{ id: "partner-1", refCode: "abc", totalVisits: "4" }],
      update: async (_id, data) => { updatePayload = data; return data; },
    };
    const { status, body } = await callHandler(registerPartnerVisitHandler, { refCode: "abc" });
    expect(status).toBe(200);
    expect(updatePayload.totalVisits).toBe(5);
    expect(body.totalVisits).toBe(5);
  });

  it("retorna 404 quando o código não corresponde a parceiro", async () => {
    let updateCalls = 0;
    __mockState.entities.Parceiro = {
      filterFn: async () => [],
      update: async () => { updateCalls++; },
    };
    const { status, body } = await callHandler(registerPartnerVisitHandler, { refCode: "inexistente" });
    expect(status).toBe(404);
    expect(body.error).toBe("Parceiro não encontrado");
    expect(updateCalls).toBe(0);
  });

  it("rejeita contador inválido sem atualizar o parceiro", async () => {
    let updateCalls = 0;
    __mockState.entities.Parceiro = {
      filterFn: async () => [{ id: "partner-1", refCode: "abc", totalVisits: -1 }],
      update: async () => { updateCalls++; },
    };
    const { status, body } = await callHandler(registerPartnerVisitHandler, { refCode: "abc" });
    expect(status).toBe(500);
    expect(body.error).toBe("Contador de visitas inválido");
    expect(updateCalls).toBe(0);
  });

  it("retorna erro genérico sem expor exceção do banco", async () => {
    __mockState.entities.Parceiro = {
      filterFn: async () => { throw new Error("DATABASE_SECRET_PARTNER"); },
    };
    const { status, body } = await callHandler(registerPartnerVisitHandler, { refCode: "abc" });
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
    expect(JSON.stringify(body)).not.toContain("DATABASE_SECRET_PARTNER");
  });
});

describe("googleCalendarEvents — paginação e erros", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
  });

  it("combina eventos de todas as páginas", async () => {
    const requestedUrls = [];
    vi.stubGlobal("fetch", vi.fn(async (url) => {
      requestedUrls.push(String(url));
      if (String(url).includes("/users/me/calendarList")) {
        return new Response(JSON.stringify({ items: [{ id: "primary", summary: "Principal", primary: true }] }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (String(url).includes("pageToken=page-2")) {
        return new Response(JSON.stringify({
          items: [{ id: "event-2", summary: "Aula 2", start: { dateTime: "2026-10-15T10:00:00-03:00" }, end: { dateTime: "2026-10-15T11:00:00-03:00" } }],
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({
        items: [{ id: "event-1", summary: "Aula 1", start: { dateTime: "2026-10-15T09:00:00-03:00" }, end: { dateTime: "2026-10-15T10:00:00-03:00" } }],
        nextPageToken: "page-2",
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }));
    try {
      const { status, body } = await callHandler(googleCalendarEventsHandler, {});
      expect(status).toBe(200);
      expect(body.events.map((event) => event.id)).toEqual(["primary:event-1", "primary:event-2"]);
      expect(requestedUrls).toHaveLength(3);
      expect(requestedUrls[1]).toContain("/calendars/primary/events");
      expect(requestedUrls[2]).toContain("pageToken=page-2");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("disponibilidade consulta todas as páginas do calendário", async () => {
    const requestedUrls = [];
    vi.stubGlobal("fetch", vi.fn(async (url) => {
      requestedUrls.push(String(url));
      const payload = requestedUrls.length === 1
        ? { items: [], nextPageToken: "availability-page-2" }
        : { items: [] };
      return new Response(JSON.stringify(payload), {
        status: 200, headers: { "Content-Type": "application/json" },
      });
    }));
    try {
      const { status, body } = await callHandler(googleCalendarAvailabilityHandler, {});
      expect(status).toBe(200);
      expect(Array.isArray(body.days)).toBe(true);
      expect(requestedUrls).toHaveLength(2);
      expect(requestedUrls[1]).toContain("pageToken=availability-page-2");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("retorna 502 se a paginação do Google repetir um token", async () => {
    let calls = 0;
    vi.stubGlobal("fetch", vi.fn(async (url) => {
      calls++;
      const payload = String(url).includes("/users/me/calendarList")
        ? { items: [{ id: "primary", primary: true }] }
        : { items: [], nextPageToken: "same-token" };
      return new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } });
    }));
    try {
      const { status, body } = await callHandler(googleCalendarEventsHandler, {});
      expect(status).toBe(502);
      expect(body.error).toBe("Paginação inválida da agenda");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("não expõe mensagem do Google quando a API falha", async () => {
    let calls = 0;
    vi.stubGlobal("fetch", vi.fn(async (url) => {
      calls++;
      if (String(url).includes("/users/me/calendarList")) {
        return new Response(JSON.stringify({ items: [{ id: "primary", primary: true }] }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({ error: { message: "PRIVATE_GOOGLE_ERROR" } }), { status: 500, headers: { "Content-Type": "application/json" } });
    }));
    try {
      const { status, body } = await callHandler(googleCalendarEventsHandler, {});
      expect(status).toBe(502);
      expect(JSON.stringify(body)).not.toContain("PRIVATE_GOOGLE_ERROR");
      expect(body.error).toBe("Falha ao consultar agenda");
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("syncAlunoLessons — autorização", () => {
  it("retorna 401 quando não autenticado (auth.me lança exceção)", async () => {
    __mockState.authThrows = true;
    const { status, body } = await callHandler(syncAlunoLessonsHandler, { alunoId: "a1" });
    expect(status).toBe(401);
    expect(body.error).toMatch(/não autorizado/i);
  });

  it("retorna 403 quando autenticado sem permissão administrativa", async () => {
    __mockState.user = NON_ADMIN;
    const { status, body } = await callHandler(syncAlunoLessonsHandler, { alunoId: "a1" });
    expect(status).toBe(403);
    expect(body.error).toMatch(/administrador/i);
  });
});

describe("syncAlunoLessons — validação", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
  });

  it("retorna 400 quando alunoId está ausente", async () => {
    const { status, body } = await callHandler(syncAlunoLessonsHandler, {});
    expect(status).toBe(400);
    expect(body.error).toContain("alunoId");
  });

  it("retorna 400 quando alunoId não é string", async () => {
    const { status } = await callHandler(syncAlunoLessonsHandler, { alunoId: 123 });
    expect(status).toBe(400);
  });

  it("retorna 400 para JSON malformado, corpo que não é objeto ou alunoId em branco", async () => {
    const malformedRequest = new Request("https://app.base44.app/functions/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{invalid-json",
    });
    const malformedResponse = await syncAlunoLessonsHandler(malformedRequest);
    expect(malformedResponse.status).toBe(400);
    expect((await malformedResponse.json()).error).toContain("JSON válido");

    for (const body of [null, [], "texto", { alunoId: "   " }]) {
      const { status } = await callHandler(syncAlunoLessonsHandler, body);
      expect(status).toBe(400);
    }
  });

  it("retorna 404 quando aluno não existe (get retorna null)", async () => {
    __mockState.entities.Aluno = { get: async () => null };
    const { status, body } = await callHandler(syncAlunoLessonsHandler, { alunoId: "inexistente" });
    expect(status).toBe(404);
    expect(body.error).toMatch(/aluno/i);
  });

  it("retorna 404 quando get do aluno lança exceção", async () => {
    __mockState.entities.Aluno = { get: async () => { throw new Error("not found"); } };
    const { status } = await callHandler(syncAlunoLessonsHandler, { alunoId: "inexistente" });
    expect(status).toBe(404);
  });
});

describe("syncAlunoLessons — sincronização", () => {
  beforeEach(() => {
    __mockState.user = ADMIN;
    __mockState.entities.Aluno = {
      get: async () => ({ id: "a1", name: "João", lessonsDone: 0 }),
      update: async (id, data) => ({ id, ...data }),
    };
  });

  it("sincroniza aulas concluídas e retorna 200", async () => {
    __mockState.entities.Aula = { count: async () => 5 };
    const { status, body } = await callHandler(syncAlunoLessonsHandler, { alunoId: "a1" });
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.lessonsDone).toBe(5);
  });

  it("retorna 0 quando não há aulas concluídas", async () => {
    __mockState.entities.Aula = { count: async () => 0 };
    const { status, body } = await callHandler(syncAlunoLessonsHandler, { alunoId: "a1" });
    expect(status).toBe(200);
    expect(body.lessonsDone).toBe(0);
  });

  it("retorna 500 genérico se update do aluno falhar", async () => {
    __mockState.entities.Aluno = {
      get: async () => ({ id: "a1", lessonsDone: 0 }),
      update: async () => { throw new Error("DATABASE_SECRET_UPDATE"); },
    };
    __mockState.entities.Aula = { count: async () => 3 };
    const { status, body } = await callHandler(syncAlunoLessonsHandler, { alunoId: "a1" });
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
    expect(JSON.stringify(body)).not.toContain("DATABASE_SECRET_UPDATE");
  });
});

describe("syncAlunoLessons — erro interno", () => {
  it("retorna 500 com mensagem genérica quando count lança exceção", async () => {
    __mockState.user = ADMIN;
    __mockState.entities.Aluno = {
      get: async () => ({ id: "a1", name: "João" }),
    };
    __mockState.entities.Aula = { count: async () => { throw new Error("DB_CONNECTION_SECRET"); } };
    const { status, body } = await callHandler(syncAlunoLessonsHandler, { alunoId: "a1" });
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
    expect(body.error).not.toContain("SECRET");
  });
});

// =====================================================================
// deleteMyAccount — exclusão própria e confirmação
// =====================================================================
describe("deleteMyAccount — segurança", () => {
  it("retorna 401 sem sessão autenticada", async () => {
    __mockState.authThrows = true;
    const { status } = await callHandler(deleteMyAccountHandler, { confirmation: "EXCLUIR" });
    expect(status).toBe(401);
  });

  it("impede que contas administrativas usem a exclusão de autoatendimento", async () => {
    __mockState.user = ADMIN;
    const { status } = await callHandler(deleteMyAccountHandler, { confirmation: "EXCLUIR" });
    expect(status).toBe(403);
  });

  it("exige confirmação explícita antes de excluir qualquer dado", async () => {
    __mockState.user = NON_ADMIN;
    const deleted = vi.fn();
    __mockState.entities.User = { delete: deleted };
    const { status } = await callHandler(deleteMyAccountHandler, {});
    expect(status).toBe(400);
    expect(deleted).not.toHaveBeenCalled();
  });

  it("remove apenas os registros de CNH e usuário do próprio titular", async () => {
    __mockState.user = NON_ADMIN;
    const deleted = [];
    const makeEntity = (records = []) => ({
      filterFn: async (query) => records.filter((record) => {
        if (query.created_by_id) return record.created_by_id === query.created_by_id;
        if (query.processo_id) return record.processo_id === query.processo_id;
        return false;
      }),
      delete: async (id) => deleted.push(id),
    });
    __mockState.entities.ProcessoCNH = makeEntity([{ id: "proc-1", created_by_id: "user-1" }]);
    __mockState.entities.ProgressoEtapa = makeEntity([
      { id: "prog-1", processo_id: "proc-1", created_by_id: "user-1" },
      { id: "prog-other", processo_id: "proc-other", created_by_id: "other-user" },
    ]);
    __mockState.entities.ProgressoFormacaoPratica = makeEntity([
      { id: "pratica-1", processo_id: "proc-1", created_by_id: "user-1" },
      { id: "pratica-other", processo_id: "proc-other", created_by_id: "other-user" },
    ]);
    __mockState.entities.FeedbackConteudo = makeEntity([
      { id: "feedback-1", created_by_id: "user-1" },
      { id: "feedback-other", created_by_id: "other-user" },
    ]);
    __mockState.entities.UserProfile = makeEntity([{ id: "profile-1", created_by_id: "user-1" }]);
    __mockState.entities.User = { delete: async (id) => deleted.push(id) };

    const { status, body } = await callHandler(deleteMyAccountHandler, { confirmation: "EXCLUIR" });
    expect(status).toBe(200);
    expect(body.ok).toBe(true);
    expect(deleted).toEqual([
      "prog-1", "pratica-1", "feedback-1", "proc-1", "profile-1", "user-1",
    ]);
    expect(deleted).not.toContain("prog-other");
    expect(deleted).not.toContain("pratica-other");
    expect(deleted).not.toContain("feedback-other");
  });

  it("aceita apenas POST", async () => {
    const request = new Request("https://app.base44.app/functions/deleteMyAccount", { method: "GET" });
    const response = await deleteMyAccountHandler(request);
    expect(response.status).toBe(405);
  });
});
