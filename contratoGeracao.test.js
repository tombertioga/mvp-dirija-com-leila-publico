/**
 * Testes unitários para a função backend gerarContratoAluno (caminho Matrícula).
 *
 * Valida: autenticação, bloqueio por dados obrigatórios ausentes (contratante
 * e contratada), snapshot, cálculo da entrada de 40%, idempotência por
 * matrícula, e o fluxo de versões (contrato assinado nunca é alterado; nova
 * versão apenas quando a anterior está assinada e é explicitamente forçada).
 */

import { describe, it, expect, beforeEach } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import gerarContratoAlunoHandler from "./base44/functions/gerarContratoAluno/entry";

const ALUNO_COMPLETO = {
  id: "aluno-1",
  name: "Aluna Exemplo",
  cpf: "000.000.000-00",
  whatsapp: "5500000000000",
  endereco: "Rua das Palmeiras",
  numeroEndereco: "120",
  bairro: "Centro",
  cidade: "Bertioga",
  estado: "SP",
  cep: "11200-000",
};

const CONTRATADA_COMPLETA = {
  fullName: "Instrutora Exemplo",
  nomeComercial: "Dirija com Leila",
  cpfContratada: "111.111.111-11",
  whatsappNumber: "5500000000001",
  enderecoContratada: "Rua Exemplo, 10, Centro, Bertioga/SP, 11200-000",
};

const MATRICULA = {
  id: "mat-1",
  numeroMatricula: "DCL-2026-000010",
  alunoId: "aluno-1",
  alunoNome: "Aluna Exemplo",
  pacoteNome: "Pacote de 10 aulas",
  quantidadeAulas: 10,
  duracaoAula: "50 minutos",
  valorContratado: 1000,
  desconto: 100,
  dataMatricula: "2026-11-03",
  modalidade: "CARRO",
};

function makeRequest(body) {
  return new Request("https://app.base44.app/functions/test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
  });
}

async function call(body) {
  const res = await gerarContratoAlunoHandler(makeRequest(body));
  return { status: res.status, body: await res.json() };
}

function setup({ aluno = ALUNO_COMPLETO, contratada = CONTRATADA_COMPLETA, matricula = MATRICULA, pacote = null, contratosIniciais = [] } = {}) {
  const criados = [...contratosIniciais];
  __mockState.user = { id: "u1", role: "admin", full_name: "Instrutora Exemplo", email: "instrutora@example.test" };
  __mockState.entities = {
    Matricula: {
      get: async (id) => (id === matricula.id ? matricula : null),
      update: async (id, patch) => {
        if (id !== matricula.id) throw new Error("Matrícula não encontrada");
        Object.assign(matricula, patch);
        return { ...matricula };
      },
    },
    Aluno: { get: async (id) => (id === aluno.id ? aluno : null) },
    SiteConfig: { list: async () => [contratada] },
    RecebimentoAluno: { filterFn: async () => [] },
    Aula: { filterFn: async () => [] },
    PacoteAulas: { get: async (id) => (pacote && id === pacote.id ? pacote : null) },
    ContratoAluno: {
      filterFn: async (query) =>
        criados.filter((r) => !query?.matricula_id || r.matricula_id === query.matricula_id),
      count: async () => criados.length,
      create: async (data) => {
        const r = { id: `ct-${criados.length + 1}`, ...data };
        criados.push(r);
        return r;
      },
      update: async (id, patch) => {
        const registro = criados.find((r) => r.id === id);
        if (!registro) throw new Error("Contrato não encontrado");
        Object.assign(registro, patch);
        return { ...registro };
      },
      delete: async (id) => {
        const i = criados.findIndex((r) => r.id === id);
        if (i >= 0) criados.splice(i, 1);
      },
    },
  };
  return criados;
}

beforeEach(() => {
  __resetMockState();
});

describe("gerarContratoAluno — autenticação e entrada", () => {
  it("retorna 401 quando não autenticado", async () => {
    const { status } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(401);
  });

  it("retorna 403 quando autenticado sem papel administrativo", async () => {
    __mockState.user = { id: "u2", role: "user" };
    const { status } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(403);
  });

  it("retorna 400 sem matriculaId ou contratacaoId", async () => {
    setup();
    const { status, body } = await call({});
    expect(status).toBe(400);
    expect(body.error).toMatch(/obrigatório/i);
  });

  it("retorna 404 quando a matrícula não existe", async () => {
    setup();
    const { status } = await call({ matriculaId: "mat-inexistente" });
    expect(status).toBe(404);
  });
});

describe("gerarContratoAluno — dados obrigatórios das partes", () => {
  it("bloqueia geração quando o aluno não possui CPF, listando o campo faltante", async () => {
    setup({ aluno: { ...ALUNO_COMPLETO, cpf: "" } });
    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(400);
    expect(body.error).toMatch(/CPF do aluno/);
  });

  it("bloqueia geração quando faltam dados do endereço do contratante", async () => {
    setup({ aluno: { ...ALUNO_COMPLETO, cep: "", bairro: "" } });
    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(400);
    expect(body.error).toMatch(/CEP do aluno/);
    expect(body.error).toMatch(/bairro do aluno/);
  });

  it("bloqueia geração quando a contratada não possui CPF no cadastro central", async () => {
    setup({ contratada: { ...CONTRATADA_COMPLETA, cpfContratada: "" } });
    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(400);
    expect(body.error).toMatch(/CPF da contratada/);
  });

  it("bloqueia geração quando a contratada não possui endereço cadastrado", async () => {
    setup({ contratada: { ...CONTRATADA_COMPLETA, enderecoContratada: "", address: "" } });
    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(400);
    expect(body.error).toMatch(/endereço completo da contratada/);
  });
});

describe("gerarContratoAluno — snapshot e condição de pagamento", () => {
  it("gera contrato com snapshot completo, entrada de 40% calculada e versão 1", async () => {
    const criados = setup();
    const { status, body } = await call({ matriculaId: "mat-1", condicao_pagamento: "entrada_40" });
    expect(status).toBe(200);
    const c = body.contrato;
    expect(c.matricula_id).toBe("mat-1");
    expect(c.numero_matricula).toBe("DCL-2026-000010");
    expect(c.versao).toBe(1);
    expect(c.valor_total).toBe(1000);
    expect(c.valor_desconto).toBe(100);
    expect(c.valor_entrada).toBe(400);
    expect(c.condicao_pagamento).toBe("entrada_40");
    await expect(__mockState.entities.Matricula.get("mat-1")).resolves.toMatchObject({
      condicaoPagamento: "entrada_40",
      valorEntrada: 400,
    });
    expect(c.valor_pago).toBe(0);
    expect(c.saldo_restante).toBe(1000);
    expect(c.contratada_nome).toBe("Instrutora Exemplo");
    expect(c.contratada_cpf).toBe("111.111.111-11");
    expect(c.contratada_nome_comercial).toBe("Dirija com Leila");
    expect(c.contratada_endereco).toContain("Bertioga");
    expect(c.aluno_cpf).toBe("000.000.000-00");
    expect(c.modalidade).toBe("CARRO");
    expect(c.status_assinatura).toBe("gerado");
    expect(c.data_emissao).toBeTruthy();
    expect(c.numero_contrato).toBe(`CT-${c.data_emissao.replace(/-/g, "/")}-01`);
    expect(criados).toHaveLength(1);
  });

  it("calcula a validade a partir dos dias definidos no pacote quando a matrícula não tem validadeAte", async () => {
    const matricula = { ...MATRICULA, pacoteId: "pacote-90" };
    setup({ matricula, pacote: { id: "pacote-90", validadeDias: 90 } });
    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(200);
    expect(body.contrato.prazo_validade).toBe("Válido até 2027-02-01");
  });

  it("usa nome comercial padrão quando o cadastro central não o informa", async () => {
    setup({ contratada: { ...CONTRATADA_COMPLETA, nomeComercial: "" } });
    const { body } = await call({ matriculaId: "mat-1" });
    expect(body.contrato.contratada_nome_comercial).toBe("Dirija com Leila");
  });

  it("condição inválida cai na entrada de 40% (valor calculado no servidor)", async () => {
    setup();
    const { status, body } = await call({ matriculaId: "mat-1", condicao_pagamento: "qualquer_coisa", valor_entrada: 1 });
    expect(status).toBe(200);
    expect(body.contrato.condicao_pagamento).toBe("entrada_40");
    expect(body.contrato.valor_entrada).toBe(400);
  });

  it("inclui recebimento legado sem matriculaId quando a aula confirma a matrícula", async () => {
    setup();
    __mockState.entities.RecebimentoAluno = {
      filterFn: async (query) => query?.alunoId === "aluno-1"
        ? [{
            id: "rec-legado",
            alunoId: "aluno-1",
            aulaId: "aula-legada",
            data: "2026-11-10",
            valor: 250,
            formaPagamento: "pix",
            status: "pago",
            created_date: "2026-11-10T12:00:00.000Z",
          }]
        : [],
    };
    __mockState.entities.Aula.get = async (id) => id === "aula-legada"
      ? { id, alunoId: "aluno-1", matriculaId: "mat-1" }
      : null;

    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(200);
    expect(body.contrato.valor_pago).toBe(250);
    expect(body.contrato.saldo_restante).toBe(750);
  });

  it("condição personalizada registra a entrada informada dentro do limite", async () => {
    setup();
    const { status, body } = await call({
      matriculaId: "mat-1",
      condicao_pagamento: "personalizado",
      valor_entrada: 250,
      condicoes_pagamento_descricao: "entrada de 250 e 3 parcelas de 250",
    });
    expect(status).toBe(200);
    expect(body.contrato.condicao_pagamento).toBe("personalizado");
    expect(body.contrato.valor_entrada).toBe(250);
    expect(body.contrato.condicoes_pagamento_descricao).toContain("parcelas");
  });

  it("condição integral registra o valor total como entrada acordada", async () => {
    setup();
    const { status, body } = await call({ matriculaId: "mat-1", condicao_pagamento: "integral" });
    expect(status).toBe(200);
    expect(body.contrato.condicao_pagamento).toBe("integral");
    expect(body.contrato.valor_entrada).toBe(1000);
  });

  it("condição personalizada rejeita entrada acima do valor contratado", async () => {
    setup();
    const { status } = await call({
      matriculaId: "mat-1",
      condicao_pagamento: "personalizado",
      valor_entrada: 2000,
    });
    expect(status).toBe(400);
  });

  it("não gera pagamento: valor recebido reflete apenas recebimentos registrados", async () => {
    const criados = setup();
    __mockState.entities.RecebimentoAluno = {
      filterFn: async (query) =>
        query?.matriculaId === "mat-1"
          ? [
              { id: "r1", alunoId: "aluno-1", matriculaId: "mat-1", status: "pago", valor: 300, formaPagamento: "pix", data: "2026-11-01" },
              { id: "r2", alunoId: "aluno-1", matriculaId: "mat-1", status: "pendente", valor: 700, formaPagamento: "pix", data: "2026-12-01" },
            ]
          : [],
    };
    const { body } = await call({ matriculaId: "mat-1" });
    expect(body.contrato.valor_pago).toBe(300);
    expect(body.contrato.saldo_restante).toBe(700);
    expect(body.contrato.forma_pagamento).toBe("pix");
    expect(criados).toHaveLength(1);
  });
});


  it("deduplica pagamento espelhado em recebimentos vinculados e legados sem somar duas vezes", async () => {
    setup();
    const pagamentoVinculado = {
      id: "rec-vinculado", alunoId: "aluno-1", matriculaId: "mat-1", aulaId: "aula-1",
      data: "2026-11-10", valor: 250, formaPagamento: "pix", status: "pago",
      created_date: "2026-11-10T12:00:00.000Z",
    };
    const pagamentoLegado = {
      id: "rec-legado", alunoId: "aluno-1", aulaId: "aula-1",
      data: "2026-11-10", valor: 250, formaPagamento: "pix", status: "pago",
      created_date: "2026-11-10T12:00:00.000Z",
    };
    Object.assign(__mockState.entities, {
      RecebimentoAluno: {
        filterFn: async (query) => query.matriculaId
          ? [pagamentoVinculado]
          : [pagamentoVinculado, pagamentoLegado],
      },
      Aula: {
        get: async (id) => id === "aula-1"
          ? { id, alunoId: "aluno-1", matriculaId: "mat-1" }
          : null,
        filterFn: async () => ({ items: [], has_more: false }),
      },
    });

    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(200);
    expect(body.contrato.valor_pago).toBe(250);
    expect(body.contrato.saldo_restante).toBe(750);
  });

describe("gerarContratoAluno — idempotência e versões", () => {
  it("segunda chamada devolve o contrato existente sem duplicar", async () => {
    const criados = setup();
    const primeira = await call({ matriculaId: "mat-1" });
    const segunda = await call({ matriculaId: "mat-1" });
    expect(primeira.body.ja_existia).toBe(false);
    expect(segunda.body.ja_existia).toBe(true);
    expect(segunda.body.contrato.id).toBe(primeira.body.contrato.id);
    expect(criados).toHaveLength(1);
  });

  it("recupera a data de emissão pela numeração em contrato pendente antigo", async () => {
    const criados = setup({
      contratosIniciais: [{
        id: "ct-antigo",
        matricula_id: "mat-1",
        numero_contrato: "CT-2026/12/04-01",
        versao: 1,
        data_contratacao: "2026-12-03",
        status_contrato: "pendente",
        status_assinatura: "gerado",
        valor_total: 1000,
        pdf_url: "private://pdf-antigo.pdf",
        hash_pdf_original: "hash-antigo",
        historico_assinatura: [{ acao: "pdf_original_anexado", usuario: "Teste", data_hora: "2026-12-04T12:00:00.000Z", detalhe: "PDF antigo" }],
      }],
    });
    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(200);
    expect(body.ja_existia).toBe(true);
    expect(body.contrato.data_emissao).toBe("2026-12-04");
    expect(body.contrato.pdf_url).toBe("");
    expect(body.contrato.hash_pdf_original).toBe("");
    expect(body.contrato.historico_assinatura.at(-1)).toMatchObject({
      acao: "pdf_original_substituido",
      detalhe: expect.stringContaining("private://pdf-antigo.pdf"),
    });
    expect(body.contrato.historico_assinatura.at(-1).detalhe).toContain("hash-antigo");
    expect(criados).toHaveLength(1);
  });

  it("contrato pendente nunca é reemitido, mesmo com forçar nova versão", async () => {
    const criados = setup();
    await call({ matriculaId: "mat-1" });
    const { body } = await call({ matriculaId: "mat-1", forcar_nova_versao: true });
    expect(body.ja_existia).toBe(true);
    expect(body.nova_versao).toBe(false);
    expect(criados).toHaveLength(1);
  });

  it("contrato assinado é devolvido sem alteração quando não se força nova versão", async () => {
    const criados = setup({
      contratosIniciais: [
        {
          id: "ct-assinado",
          matricula_id: "mat-1",
          numero_contrato: "CT-2026-0001",
          versao: 1,
          status_assinatura: "assinatura_validada",
          status_contrato: "assinado",
          aluno_nome: "Aluna Exemplo",
        },
      ],
    });
    const { body } = await call({ matriculaId: "mat-1" });
    expect(body.ja_existia).toBe(true);
    expect(body.contrato.id).toBe("ct-assinado");
    expect(criados).toHaveLength(1);
  });

  it("nova versão apenas quando a anterior está assinada e é explicitamente forçada", async () => {
    const criados = setup({
      contratosIniciais: [
        {
          id: "ct-assinado",
          matricula_id: "mat-1",
          numero_contrato: "CT-2026-0001",
          versao: 1,
          status_assinatura: "assinatura_validada",
          status_contrato: "assinado",
          aluno_nome: "Aluna Exemplo",
          hash_pdf_assinado: "abc",
        },
      ],
    });
    const anteriorAntes = structuredClone(criados[0]);
    let atualizacoesContrato = 0;
    __mockState.entities.ContratoAluno.update = async (id, patch) => {
      atualizacoesContrato += 1;
      const registro = criados.find((r) => r.id === id);
      Object.assign(registro, patch);
      return { ...registro };
    };

    const { status, body } = await call({ matriculaId: "mat-1", forcar_nova_versao: true });
    expect(status).toBe(200);
    expect(body.nova_versao).toBe(true);
    expect(body.contrato.versao).toBe(2);
    expect(body.contrato.versao_anterior_id).toBe("ct-assinado");
    expect(body.contrato.status_contrato).toBe("pendente");
    expect(body.contrato.status_assinatura).toBe("gerado");
    expect(body.contrato.historico_assinatura[0].acao).toBe("nova_versao");

    // Nem os metadados nem o histórico do documento assinado são regravados.
    const anterior = criados.find((r) => r.id === "ct-assinado");
    expect(atualizacoesContrato).toBe(0);
    expect(anterior).toEqual(anteriorAntes);
    expect(anterior.status_contrato).toBe("assinado");
    expect(anterior.hash_pdf_assinado).toBe("abc");
    expect(criados).toHaveLength(2);
  });
});

describe("gerarContratoAluno — sincronização de contrato pendente", () => {
  it("retorna erro quando não consegue persistir a sincronização do contrato", async () => {
    setup({
      contratosIniciais: [{
        id: "ct-pendente",
        matricula_id: "mat-1",
        versao: 1,
        status_contrato: "pendente",
        status_assinatura: "gerado",
        valor_total: 1000,
        valor_pago: 0,
        saldo_restante: 1000,
      }],
    });
    __mockState.entities.ContratoAluno.update = async () => {
      throw new Error("Falha simulada de persistência");
    };

    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(500);
    expect(body.error).toBe("Erro interno do servidor");
  });
});

describe("gerarContratoAluno — numeração do contrato", () => {
  it("gera número no padrão CT-ANO/MES/DIA-01, sequencial por dia de emissão", async () => {
    const criados = setup();
    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(200);
    expect(body.contrato.numero_contrato).toMatch(/^CT-\d{4}\/\d{2}\/\d{2}-01$/);
    expect(criados).toHaveLength(1);
  });

  it("avança a sequência do dia a partir do maior número já emitido", async () => {
    const [ano, mes, dia] = new Date()
      .toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" })
      .split("-");
    const criados = setup({
      contratosIniciais: [
        { id: "ct-a", matricula_id: "mat-outro", numero_contrato: `CT-${ano}/${mes}/${dia}-01` },
        { id: "ct-b", matricula_id: "mat-outro2", numero_contrato: `CT-${ano}/${mes}/${dia}-03` },
      ],
    });
    const { status, body } = await call({ matriculaId: "mat-1" });
    expect(status).toBe(200);
    expect(body.contrato.numero_contrato).toBe(`CT-${ano}/${mes}/${dia}-04`);
    expect(criados).toHaveLength(3);
  });
});

describe("gerarContratoAluno — preservação de snapshots em fluxo de assinatura", () => {
  it.each([
    ["aguardando_assinatura", "pendente", ""],
    ["assinatura_invalida", "pendente", ""],
    ["cancelado", "cancelado", ""],
    ["gerado", "pendente", "ct-versao-nova"],
  ])("não sincroniza nem altera snapshot no estado %s", async (status_assinatura, status_contrato, substituido_por_id) => {
    const original = {
      id: "ct-protegido",
      matricula_id: "mat-1",
      numero_contrato: "CT-ORIGINAL",
      versao: 1,
      status_contrato,
      status_assinatura,
      substituido_por_id,
      valor_total: 1000,
      observacoes: "Snapshot original",
      dias_aulas: "Segunda-feira",
      pdf_url: "private://pdf-original",
    };
    setup({ contratosIniciais: [original] });
    let atualizacoes = 0;
    __mockState.entities.ContratoAluno.update = async () => {
      atualizacoes += 1;
      throw new Error("Snapshot protegido não pode ser atualizado");
    };

    const { status, body } = await call({ matriculaId: "mat-1" });

    expect(status).toBe(200);
    expect(body.ja_existia).toBe(true);
    expect(body.contrato).toMatchObject({
      id: "ct-protegido",
      valor_total: 1000,
      observacoes: "Snapshot original",
      dias_aulas: "Segunda-feira",
      pdf_url: "private://pdf-original",
    });
    expect(atualizacoes).toBe(0);
  });
});
