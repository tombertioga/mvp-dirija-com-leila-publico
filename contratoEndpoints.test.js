import { beforeEach, describe, expect, it, vi } from "vitest";
import { __mockState, __resetMockState } from "./base44/shared/base44SdkMock";
import gerenciarContratoPendente from "./base44/functions/gerenciarContratoPendente/entry";
import gerenciarAssinaturaContrato from "./base44/functions/gerenciarAssinaturaContrato/entry";

const ADMIN = { id: "admin-1", role: "admin", full_name: "Admin autenticado", email: "admin@test.invalid" };
const NAO_ADMIN = { id: "user-1", role: "user", full_name: "Usuário" };
const PDF_BYTES = new TextEncoder().encode("%PDF-1.7\nconteudo de teste\n%%EOF\n");
const HASH = "a".repeat(64);

function request(endpoint, body) {
  return new Request(`https://app.base44.app/functions/${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function call(handler, endpoint, body) {
  const response = await handler(request(endpoint, body));
  return { status: response.status, body: await response.json() };
}

async function hashDoPdf() {
  const digest = await crypto.subtle.digest("SHA-256", PDF_BYTES);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function configurar({ contrato: inicial = {}, uriAceito = "private://contrato-1.pdf", outrosContratos = [] } = {}) {
  let contrato = {
    id: "contrato-1",
    status_contrato: "pendente",
    status_assinatura: "gerado",
    pdf_url: "private://contrato-original.pdf",
    aluno_nome: "Maria da Silva",
    aluno_cpf: "123.456.789-00",
    historico_assinatura: [],
    ...inicial,
  };
  const atualizacoes = [];
  __mockState.entities.ContratoAluno = {
    get: async (id) => id === contrato.id ? { ...contrato } : null,
    update: async (id, patch) => {
      if (id !== contrato.id) throw new Error("ID inesperado");
      atualizacoes.push({ ...patch });
      contrato = { ...contrato, ...patch };
      return { ...contrato };
    },
    filterFn: async (query) => {
      const [campo, valor] = Object.entries(query)[0] || [];
      if (!campo) return [contrato, ...outrosContratos];
      return outrosContratos.filter((registro) => registro[campo] === valor);
    },
  };
  __mockState.files.resolveSignedUrl = async (uri) => {
    if (uri !== uriAceito) throw new Error("URI não autorizada no mock");
    return { signed_url: "https://storage.test/private.pdf" };
  };
  vi.stubGlobal("fetch", vi.fn(async () => new Response(PDF_BYTES, { status: 200 })));
  return {
    get contrato() { return contrato; },
    atualizacoes,
    permitirUri(uri) {
      __mockState.files.resolveSignedUrl = async (recebida) => {
        if (recebida !== uri) throw new Error("URI não autorizada no mock");
        return { signed_url: "https://storage.test/private.pdf" };
      };
    },
  };
}

beforeEach(() => {
  __resetMockState();
  __mockState.user = ADMIN;
  vi.unstubAllGlobals();
});

describe("gerenciarContratoPendente — endpoint backend", () => {
  it("exige administrador autenticado", async () => {
    configurar();
    __mockState.user = null;
    expect((await call(gerenciarContratoPendente, "gerenciarContratoPendente", {
      contratoId: "contrato-1", acao: "editar_complementos", dados: { observacoes: "x" },
    })).status).toBe(401);
    __mockState.user = NAO_ADMIN;
    expect((await call(gerenciarContratoPendente, "gerenciarContratoPendente", {
      contratoId: "contrato-1", acao: "editar_complementos", dados: { observacoes: "x" },
    })).status).toBe(403);
  });

  it("edita somente campos complementares e gera auditoria usando a sessão", async () => {
    const fake = configurar();
    const result = await call(gerenciarContratoPendente, "gerenciarContratoPendente", {
      contratoId: "contrato-1",
      acao: "editar_complementos",
      dados: { observacoes: "Recesso escolar", status_assinatura: "assinatura_validada", valor_total: 1 },
    });
    expect(result.status).toBe(409);
    expect(fake.atualizacoes).toHaveLength(0);

    const permitido = await call(gerenciarContratoPendente, "gerenciarContratoPendente", {
      contratoId: "contrato-1",
      acao: "editar_complementos",
      dados: { observacoes: "Recesso escolar" },
    });
    expect(permitido.status).toBe(200);
    expect(fake.contrato.observacoes).toBe("Recesso escolar");
    expect(fake.contrato.historico_assinatura[0].usuario).toBe("Admin autenticado");
  });

  it.each(["aguardando_assinatura", "assinado_recebido", "assinatura_validada", "cancelado"])(
    "rejeita edição no estado %s", async (status_assinatura) => {
      const fake = configurar({ contrato: { status_assinatura } });
      const result = await call(gerenciarContratoPendente, "gerenciarContratoPendente", {
        contratoId: "contrato-1", acao: "editar_complementos", dados: { observacoes: "alteração" },
      });
      expect(result.status).toBe(409);
      expect(fake.atualizacoes).toHaveLength(0);
    },
  );

  it("valida PDF privado e grava hash/histórico do lado servidor", async () => {
    const fake = configurar({ contrato: { pdf_url: "" } });
    const digest = await crypto.subtle.digest("SHA-256", PDF_BYTES);
    const hashReal = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    const result = await call(gerenciarContratoPendente, "gerenciarContratoPendente", {
      contratoId: "contrato-1",
      acao: "anexar_pdf_original",
      dados: { file_uri: "private://contrato-1.pdf", hash: hashReal },
    });
    expect(result.status).toBe(200);
    expect(fake.contrato.pdf_url).toBe("private://contrato-1.pdf");
    expect(fake.contrato.historico_assinatura[0]).toMatchObject({
      acao: "pdf_original_anexado",
      usuario: "Admin autenticado",
    });
  });

  it("impede reutilizar PDF já associado a outro contrato", async () => {
    const fake = configurar({
      contrato: { pdf_url: "" },
      outrosContratos: [{ id: "contrato-2", pdf_url: "private://contrato-1.pdf" }],
    });
    const digest = await crypto.subtle.digest("SHA-256", PDF_BYTES);
    const hashReal = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    const result = await call(gerenciarContratoPendente, "gerenciarContratoPendente", {
      contratoId: "contrato-1",
      acao: "anexar_pdf_original",
      dados: { file_uri: "private://contrato-1.pdf", hash: hashReal },
    });
    expect(result.status).toBe(409);
    expect(fake.atualizacoes).toHaveLength(0);
  });

  it("rejeita PDF quando o SHA-256 enviado não corresponde ao objeto privado", async () => {
    const fake = configurar();
    const result = await call(gerenciarContratoPendente, "gerenciarContratoPendente", {
      contratoId: "contrato-1",
      acao: "anexar_pdf_original",
      dados: { file_uri: "private://contrato-1.pdf", hash: HASH },
    });
    expect(result.status).toBe(400);
    expect(fake.atualizacoes).toHaveLength(0);
  });

  it("rejeita arquivo com cabeçalho PDF mas sem marcador final de documento", async () => {
    const fake = configurar({ contrato: { pdf_url: "" } });
    const bytesTruncados = new TextEncoder().encode("%PDF-1.7\\nconteudo sem EOF");
    const digest = await crypto.subtle.digest("SHA-256", bytesTruncados);
    const hashReal = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(bytesTruncados, { status: 200 })));

    const result = await call(gerenciarContratoPendente, "gerenciarContratoPendente", {
      contratoId: "contrato-1",
      acao: "anexar_pdf_original",
      dados: { file_uri: "private://contrato-1.pdf", hash: hashReal },
    });

    expect(result.status).toBe(400);
    expect(result.body.error).toContain("%%EOF");
    expect(fake.atualizacoes).toHaveLength(0);
  });

  it("não anexa PDF original depois do envio", async () => {
    const fake = configurar({ contrato: { status_assinatura: "aguardando_assinatura" } });
    const digest = await crypto.subtle.digest("SHA-256", PDF_BYTES);
    const hashReal = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    const result = await call(gerenciarContratoPendente, "gerenciarContratoPendente", {
      contratoId: "contrato-1", acao: "anexar_pdf_original",
      dados: { file_uri: "private://contrato-1.pdf", hash: hashReal },
    });
    expect(result.status).toBe(409);
    expect(fake.atualizacoes).toHaveLength(0);
  });
});

describe("gerenciarAssinaturaContrato — endpoint backend", () => {
  it("exige administrador autenticado", async () => {
    configurar();
    __mockState.user = null;
    expect((await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1", acao: "enviar",
    })).status).toBe(401);
    __mockState.user = NAO_ADMIN;
    expect((await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1", acao: "enviar",
    })).status).toBe(403);
  });

  it("bloqueia envio quando o PDF original não está anexado", async () => {
    const fake = configurar({ contrato: { pdf_url: "" } });
    const result = await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1", acao: "enviar",
    });
    expect(result.status).toBe(409);
    expect(fake.atualizacoes).toHaveLength(0);
  });

  it("registra envio e identidade da sessão sem aceitar usuário do cliente", async () => {
    const fake = configurar();
    const result = await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1", acao: "enviar", dados: { usuario: "Atacante" },
    });
    expect(result.status).toBe(200);
    expect(fake.contrato.status_assinatura).toBe("aguardando_assinatura");
    expect(fake.contrato.historico_assinatura[0].usuario).toBe("Admin autenticado");
  });

  it("não substitui PDF assinado depois de recebido", async () => {
    const uri = "private://novo-pdf-assinado.pdf";
    const fake = configurar({ uriAceito: uri, contrato: {
      status_assinatura: "assinado_recebido",
      status_contrato: "pendente",
      pdf_assinado_url: "private://pdf-assinado-anterior.pdf",
    } });
    const result = await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1",
      acao: "anexar_pdf",
      dados: { file_uri: uri, hash: await hashDoPdf() },
    });
    expect(result.status).toBe(409);
    expect(fake.atualizacoes).toHaveLength(0);
  });

  it("revalida o hash do PDF armazenado antes de aceitar a assinatura", async () => {
    const uri = "private://pdf-assinado-recebido.pdf";
    const fake = configurar({ uriAceito: uri, contrato: {
      status_assinatura: "assinado_recebido",
      status_contrato: "pendente",
      pdf_assinado_url: uri,
      hash_pdf_assinado: await hashDoPdf(),
    } });
    const bytesAlterados = new TextEncoder().encode("%PDF-1.7\\nconteudo adulterado\\n%%EOF\\n");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(bytesAlterados, { status: 200 })));

    const result = await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1",
      acao: "validar",
    });

    expect(result.status).toBe(409);
    expect(result.body.error).toContain("integridade do PDF");
    expect(fake.atualizacoes).toHaveLength(0);
  });

  it("impede reutilizar PDF original ou assinado de outro contrato", async () => {
    const uri = "private://arquivo-de-outro-contrato.pdf";
    const fake = configurar({
      uriAceito: uri,
      outrosContratos: [{ id: "contrato-2", pdf_assinado_url: uri }],
    });
    const result = await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1",
      acao: "anexar_pdf",
      dados: { file_uri: uri, hash: await hashDoPdf() },
    });
    expect(result.status).toBe(409);
    expect(fake.atualizacoes).toHaveLength(0);
  });

  it("impede reutilizar URI preservada apenas no histórico de substituições", async () => {
    const uri = "private://pdf-assinado-ja-invalidado.pdf";
    const fake = configurar({
      uriAceito: uri,
      contrato: {
        status_assinatura: "assinatura_invalida",
        pdf_assinado_url: "private://pdf-assinado-mais-recente.pdf",
        historico_assinatura: [{
          acao: "pdf_assinado_substituido",
          usuario: "Admin autenticado",
          data_hora: "2026-12-04T10:00:00.000Z",
          detalhe: `PDF assinado anteriormente marcado como inválido e preservado no armazenamento privado. URI: ${uri}; SHA-256: ${"b".repeat(64)}.`,
        }],
      },
    });
    const result = await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1",
      acao: "anexar_pdf",
      dados: { file_uri: uri, hash: await hashDoPdf() },
    });
    expect(result.status).toBe(409);
    expect(fake.atualizacoes).toHaveLength(0);
  });

  it("não aceita o PDF original como se fosse o documento assinado", async () => {
    const uri = "private://contrato-original.pdf";
    const fake = configurar({ uriAceito: uri });
    const result = await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1",
      acao: "anexar_pdf",
      dados: { file_uri: uri, hash: await hashDoPdf() },
    });
    expect(result.status).toBe(409);
    expect(fake.atualizacoes).toHaveLength(0);
  });

  it("confere arquivo privado, hash e identidade do aceite no servidor", async () => {
    const fake = configurar();
    const digest = await crypto.subtle.digest("SHA-256", PDF_BYTES);
    const hashReal = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    const identidadeInvalida = await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1", acao: "aceite_eletronico",
      dados: { nome: "Outra Pessoa", cpf: "12345678900", file_uri: "private://contrato-1.pdf", hash: hashReal },
    });
    expect(identidadeInvalida.status).toBe(409);
    expect(fake.atualizacoes).toHaveLength(0);

    const aceita = await call(gerenciarAssinaturaContrato, "gerenciarAssinaturaContrato", {
      contratoId: "contrato-1", acao: "aceite_eletronico",
      dados: { nome: "Maria da Silva", cpf: "12345678900", file_uri: "private://contrato-1.pdf", hash: hashReal },
    });
    expect(aceita.status).toBe(200);
    expect(fake.contrato.status_assinatura).toBe("assinado_recebido");
    expect(fake.contrato.historico_assinatura[0].usuario).toBe("Admin autenticado");
    expect(fake.contrato.historico_assinatura[0].detalhe).not.toContain("12345678900");
  });
});
