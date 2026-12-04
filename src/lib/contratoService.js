import { base44 } from "@/api/base44Client";
import { gerarPdfContrato } from "./contratoPdf";

/**
 * Integração entre a Matrícula (fonte oficial da contratação) e o contrato digital.
 * - garantirContratoMatricula: cria (ou recupera) o registro do contrato via backend,
 *   que grava o snapshot, valida os dados das partes e impede duplicatas.
 * - gerarNovaVersaoContrato: após assinatura, alterações geram nova versão,
 *   preservando a versão assinada anterior.
 * - anexarPdfContrato: gera o PDF a partir do snapshot e o anexa ao registro
 *   (armazenamento privado do app; acesso sempre por link assinado).
 */

/** Limite máximo aceito pela plataforma para links assinados (60 a 3600 segundos). */
export const EXPIRACAO_LINK_SEGUNDOS = 3600;
export const EXPIRACAO_LINK_TEXTO = "1 hora";

/**
 * Garante o contrato de uma Matricula (fonte de verdade), sem duplicar geração.
 * A condição de pagamento é o acordo comercial registrado no contrato —
 * nenhum pagamento é criado automaticamente por ela.
 */
/** Mensagem real devolvida pelo backend (ex.: campos obrigatórios ausentes). */
function mensagemDoBackend(err, padrao) {
  return err?.response?.data?.error || err?.message || padrao;
}

export async function garantirContratoMatricula(
  matriculaId,
  { condicaoPagamento = "personalizado", valorEntrada = 0, condicoesDescricao = "" } = {},
) {
  let resposta;
  try {
    resposta = await base44.functions.invoke("gerarContratoAluno", {
      matriculaId,
      condicao_pagamento: condicaoPagamento,
      valor_entrada: valorEntrada,
      condicoes_pagamento_descricao: condicoesDescricao,
    });
  } catch (err) {
    throw new Error(mensagemDoBackend(err, "Não foi possível gerar o contrato."));
  }
  const contrato = resposta?.data?.contrato;
  if (!contrato?.id) throw new Error(resposta?.data?.error || "Contrato não gerado.");
  return { contrato, jaExistia: Boolean(resposta?.data?.ja_existia) };
}

/**
 * Gera nova versão de um contrato já assinado: a versão anterior permanece
 * intacta e a nova começa pendente de assinatura.
 */
export async function salvarEdicaoContratoPendente(contrato, campos) {
  if (!contrato?.id) throw new Error("Contrato inválido.");
  if (
    contrato.status_contrato !== "pendente" ||
    (contrato.status_assinatura || "gerado") !== "gerado" ||
    contrato.substituido_por_id
  ) {
    throw new Error("Este contrato já foi enviado, assinado ou substituído e não pode mais ser editado.");
  }
  const permitidos = ["dias_aulas", "horarios_aulas", "observacoes"];
  const dados = Object.fromEntries(permitidos.filter((k) => campos?.[k] !== undefined).map((k) => [k, campos[k]]));
  let resposta;
  try {
    resposta = await base44.functions.invoke("gerenciarContratoPendente", {
      contratoId: contrato.id,
      acao: "editar_complementos",
      dados,
    });
  } catch (err) {
    throw new Error(mensagemDoBackend(err, "Não foi possível salvar a edição do contrato."));
  }
  const atualizado = resposta?.data?.contrato;
  if (!atualizado?.id) throw new Error(resposta?.data?.error || "O backend não confirmou a edição do contrato.");
  if (typeof window !== "undefined") window.dispatchEvent(new Event("atlas:ContratoAluno-alterados"));
  return atualizado;
}

/** Gera nova versão de um contrato já assinado, preservando a versão anterior. */
export async function gerarNovaVersaoContrato(contrato) {
  if (!contrato?.matricula_id) throw new Error("Este contrato não possui matrícula vinculada.");
  let resposta;
  try {
    resposta = await base44.functions.invoke("gerarContratoAluno", {
      matriculaId: contrato.matricula_id,
      forcar_nova_versao: true,
    });
  } catch (err) {
    throw new Error(mensagemDoBackend(err, "Não foi possível gerar a nova versão do contrato."));
  }
  const novo = resposta?.data?.contrato;
  if (!novo?.id) throw new Error(resposta?.data?.error || "Não foi possível gerar a nova versão.");
  return { contrato: novo, criada: resposta?.data?.ja_existia === false };
}

/** Caminho legado (contratações antigas, somente leitura no histórico). */
export async function garantirContrato(contratacaoId) {
  const resposta = await base44.functions.invoke("gerarContratoAluno", { contratacaoId });
  const contrato = resposta?.data?.contrato;
  if (!contrato?.id) throw new Error("Contrato não gerado.");
  return { contrato, jaExistia: Boolean(resposta?.data?.ja_existia) };
}

const ASSINADO = ["assinado_recebido", "assinatura_validada"];

const LIMITE_PDF_ORIGINAL_BYTES = 10 * 1024 * 1024;

async function calcularSha256Blob(blob) {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function anexarPdfContrato(contrato) {
  if (!contrato?.id) throw new Error("Contrato inválido.");
  const assinado = contrato.status_contrato === "assinado" || ASSINADO.includes(contrato.status_assinatura);
  const naoEditavel =
    assinado ||
    contrato.status_assinatura === "aguardando_assinatura" ||
    contrato.status_assinatura === "cancelado" ||
    contrato.status_contrato === "cancelado" ||
    Boolean(contrato.substituido_por_id);
  if (naoEditavel) {
    if (!contrato.pdf_url) throw new Error("Este contrato não pode gerar ou substituir o PDF original neste estado.");
    return contrato;
  }
  // O PDF é produzido a partir do snapshot persistido e aprovado pelo backend.
  // Sincronizamos antes de reutilizar um arquivo existente: se o snapshot pendente
  // mudou, o backend preserva o PDF anterior no histórico e limpa o ponteiro atual.
  let base = contrato;
  if (contrato.matricula_id) {
    let resposta;
    try {
      resposta = await base44.functions.invoke("gerarContratoAluno", { matriculaId: contrato.matricula_id });
    } catch (err) {
      throw new Error(mensagemDoBackend(err, "Não foi possível sincronizar o contrato antes de gerar o PDF."));
    }
    base = resposta?.data?.contrato;
    if (!base?.id || base.id !== contrato.id) {
      throw new Error(resposta?.data?.error || "O backend não confirmou o mesmo contrato antes de gerar o PDF.");
    }
  }
  if (typeof base.pdf_url === "string" && base.pdf_url.trim()) return base;

  const doc = await gerarPdfContrato(base);
  const blob = doc.output("blob");
  if (!blob || blob.size === 0 || blob.size > LIMITE_PDF_ORIGINAL_BYTES) {
    throw new Error("O PDF original deve ter conteúdo e até 10 MB.");
  }
  const cabecalho = new Uint8Array(await blob.slice(0, 5).arrayBuffer());
  if (!"%PDF-".split("").every((c, i) => cabecalho[i] === c.charCodeAt(0))) {
    throw new Error("O documento gerado não possui cabeçalho PDF válido.");
  }
  const hash = await calcularSha256Blob(blob);
  const nomeArquivo = `contrato-${(base.numero_contrato || "aluno").replace(/[^\\w-]/g, "")}.pdf`;
  const file = new File([blob], nomeArquivo, { type: "application/pdf" });
  const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });

  let resposta;
  try {
    resposta = await base44.functions.invoke("gerenciarContratoPendente", {
      contratoId: base.id,
      acao: "anexar_pdf_original",
      dados: { file_uri, hash },
    });
  } catch (err) {
    throw new Error(mensagemDoBackend(err, "Não foi possível anexar o PDF original ao contrato."));
  }
  const atualizado = resposta?.data?.contrato;
  if (!atualizado?.id || !atualizado.pdf_url) {
    throw new Error(resposta?.data?.error || "O backend não confirmou a anexação do PDF original.");
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event("atlas:ContratoAluno-alterados"));
  return atualizado;
}

/** Link temporário (assinado) para visualização, download e impressão. */
export async function urlContrato(contrato) {
  const comPdf = await anexarPdfContrato(contrato);
  const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
    file_uri: comPdf.pdf_url,
    expires_in: EXPIRACAO_LINK_SEGUNDOS,
  });
  return { contrato: comPdf, url: signed_url };
}

/** Link do WhatsApp com a mensagem de reenvio do contrato para o aluno. */
export function linkWhatsAppContrato(contrato, url) {
  const digitos = String(contrato.aluno_telefone || "").replace(/\D/g, "");
  if (!digitos) return null;
  const fone = digitos.startsWith("55") ? digitos : `55${digitos}`;
  const mensagem =
    `Olá, ${contrato.aluno_nome}! Segue o link do seu contrato ${contrato.numero_contrato} ` +
    `com a Dirija com Leila. O link vale por ${EXPIRACAO_LINK_TEXTO}: ${url}`;
  return `https://wa.me/${fone}?text=${encodeURIComponent(mensagem)}`;
}