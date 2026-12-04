import { base44 } from "@/api/base44Client";
import { gerarPdfContrato } from "./contratoPdf";
import { calcularSha256Blob, conferirIdentidadeContratante } from "./aceiteEletronico";

/**
 * FLUXO DE ASSINATURA NO PRÓPRIO PDF (sem provedor pago).
 *
 * O aluno recebe o contrato por WhatsApp, assina o PDF (assinatura digital no
 * celular/computador ou impresso, assinado e digitalizado) e devolve o arquivo.
 * A instrutora anexa o PDF assinado e aceita a assinatura com base no próprio
 * documento. A conferência no validador do ITI fica opcional, apenas para quem
 * assinar pelo gov.br (https://validar.iti.gov.br/).
 *
 * O PDF assinado é guardado em armazenamento privado e o PDF original nunca
 * é substituído. Cada ação registra usuário, data e hora em historico_assinatura.
 */

export const LINK_ASSINADOR_ITI = "https://assinador.iti.br/";
export const LINK_VALIDADOR_ITI = "https://validar.iti.gov.br/";

export const STATUS_ASSINATURA = {
  gerado: { label: "Gerado", tone: "neutral" },
  aguardando_assinatura: { label: "Aguardando assinatura", tone: "warning" },
  assinado_recebido: { label: "Assinado recebido", tone: "petrol" },
  assinatura_validada: { label: "Assinatura aceita", tone: "success" },
  assinatura_invalida: { label: "Assinatura inválida", tone: "danger" },
  cancelado: { label: "Cancelado", tone: "neutral" },
  assinado_legado: { label: "Assinado (registro antigo)", tone: "petrol" },
};

export function statusAssinaturaInfo(chave) {
  return STATUS_ASSINATURA[chave] || { label: chave || "—", tone: "neutral" };
}

/** Status de assinatura resolvido: contratos antigos sem o campo novo continuam legíveis. */
export function resolveStatusAssinatura(contrato) {
  if (contrato?.status_assinatura) return contrato.status_assinatura;
  if (contrato?.status_contrato === "cancelado") return "cancelado";
  if (contrato?.status_contrato === "assinado") return "assinado_legado";
  return "gerado";
}

async function executarTransicao(contrato, acao, dados = {}) {
  if (!contrato?.id) throw new Error("Contrato inválido.");
  let resposta;
  try {
    resposta = await base44.functions.invoke("gerenciarAssinaturaContrato", {
      contratoId: contrato.id,
      acao,
      dados,
    });
  } catch (err) {
    throw new Error(err?.response?.data?.error || err?.message || "Não foi possível atualizar a assinatura.");
  }
  const atualizado = resposta?.data?.contrato;
  if (!atualizado?.id) throw new Error(resposta?.data?.error || "O servidor não confirmou a alteração da assinatura.");
  if (typeof window !== "undefined") window.dispatchEvent(new Event("atlas:ContratoAluno-alterados"));
  return atualizado;
}

/** Link do WhatsApp com o contrato e as orientações de assinatura gratuita pelo gov.br. */
export function linkWhatsAppAssinatura(contrato, url) {
  const digitos = String(contrato.aluno_telefone || "").replace(/\D/g, "");
  if (!digitos) return null;
  const fone = digitos.startsWith("55") ? digitos : `55${digitos}`;
  const mensagem =
    `Olá, ${contrato.aluno_nome}! Segue o link do seu contrato ${contrato.numero_contrato} com a Dirija com Leila. ` +
    `Para assinar: 1) baixe o contrato; 2) assine o próprio PDF pelo celular ou computador (ou imprima, assine à mão, escaneie e salve em PDF); ` +
    `3) me devolva o PDF assinado por aqui. Depois eu confirmo a assinatura. ` +
    `Se preferir assinar pelo gov.br (${LINK_ASSINADOR_ITI}) também vale. Link do contrato (vale por 1 hora; se expirar, me peça um novo): ${url}`;
  return `https://wa.me/${fone}?text=${encodeURIComponent(mensagem)}`;
}

/** Compartilhamento por WhatsApp: estado e auditoria gravados no backend. */
export async function registrarEnvioAssinatura(contrato) {
  return executarTransicao(contrato, "enviar");
}

/** Anexo do PDF assinado devolvido pelo aluno (armazenamento privado). */
const LIMITE_PDF_ASSINADO_BYTES = 10 * 1024 * 1024;

async function validarPdfAssinado(file) {
  if (!file) throw new Error("Selecione o PDF assinado.");
  if (file.size > LIMITE_PDF_ASSINADO_BYTES) throw new Error("O PDF assinado excede 10 MB. Reduza o arquivo antes de anexar.");
  const cabecalho = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  const ePdf = "%PDF-".split("").every((caractere, indice) => cabecalho[indice] === caractere.charCodeAt(0));
  if (!ePdf) throw new Error("O conteúdo do arquivo não começa com a assinatura de PDF. Anexe o PDF assinado devolvido pelo aluno.");
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function anexarPdfAssinado(contrato, file) {
  const hash = await validarPdfAssinado(file);
  const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
  return executarTransicao(contrato, "anexar_pdf", { file_uri, hash });
}

/** Link temporário para visualizar, baixar ou imprimir o PDF assinado. */
export async function urlPdfAssinado(contrato) {
  if (!contrato.pdf_assinado_url) throw new Error("Este contrato ainda não possui PDF assinado anexado.");
  const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
    file_uri: contrato.pdf_assinado_url,
    expires_in: 3600,
  });
  return signed_url;
}

/** Registro da conferência do PDF assinado anexado (o ITI fica opcional). */
export async function registrarValidacao(contrato, valida) {
  return executarTransicao(contrato, valida ? "validar" : "invalidar");
}

export async function registrarAceiteEletronico(contrato, { nome, cpf }) {
  const conferencia = conferirIdentidadeContratante(contrato, { nome, cpf });
  if (!conferencia.ok) throw new Error(conferencia.erros.join(" "));

  const dataHora = new Date().toISOString();
  const doc = await gerarPdfContrato(contrato, { aceite: { nome, cpf, dataHora } });
  const blob = doc.output("blob");
  const hash = await calcularSha256Blob(blob);
  const nomeArquivo = `contrato-${(contrato.numero_contrato || "aluno").replace(/[^\\w-]/g, "")}-aceite.pdf`;
  const file = new File([blob], nomeArquivo, { type: "application/pdf" });
  const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
  return executarTransicao(contrato, "aceite_eletronico", { nome, cpf, file_uri, hash });
}

/** Cancelamento controlado pelo backend; documentos anteriores são preservados. */
export async function cancelarContratoAssinatura(contrato) {
  return executarTransicao(contrato, "cancelar");
}
