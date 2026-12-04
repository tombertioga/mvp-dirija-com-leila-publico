import { useRef, useState } from "react";
import {
  Eye,
  PenLine,
  MessageCircle,
  FileUp,
  FileSignature,
  ShieldCheck,
  ClipboardCheck,
  History as HistoryIcon,
  Ban,
  Loader2,
  FileCheck2,
  Layers,
} from "lucide-react";
import { urlContrato, gerarNovaVersaoContrato } from "@/lib/contratoService";
import AceiteEletronicoModal from "./AceiteEletronicoModal";
import ContratoEdicaoModal from "./ContratoEdicaoModal";
import { useAuth } from "@/lib/AuthContext";
import {
  LINK_VALIDADOR_ITI,
  linkWhatsAppAssinatura,
  registrarEnvioAssinatura,
  anexarPdfAssinado,
  urlPdfAssinado,
  registrarValidacao,
  cancelarContratoAssinatura,
  resolveStatusAssinatura,
} from "@/lib/assinaturaContrato";

const ACAO_LABEL = {
  envio_whatsapp: "Enviado por WhatsApp para assinatura",
  recebimento_assinado: "PDF assinado recebido",
  pdf_assinado_substituido: "PDF assinado anterior preservado após invalidação",
  validacao: "Assinatura validada (conferência manual)",
  invalidacao: "Assinatura registrada como inválida",
  cancelamento: "Contrato cancelado",
  aceite_eletronico: "Aceite eletrônico registrado",
  nova_versao: "Nova versão emitida (anterior preservada)",
  edicao_antes_envio: "Contrato editado antes do envio",
};

const fmtDataHora = (iso) => {
  try {
    return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
  } catch {
    return iso || "—";
  }
};
const fmtData = (v) => (v ? new Date(v + "T00:00:00").toLocaleDateString("pt-BR") : null);

const botao =
  "inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-caption font-medium text-foreground transition-colors hover:bg-surface focus-ring disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Barra de ações do fluxo de assinatura no próprio PDF de um contrato:
 * abrir original, enviar por WhatsApp, anexar/abrir PDF assinado, aceitar a
 * assinatura do PDF (ITI opcional), consultar histórico e cancelar.
 *
 * @param {{ contrato: any, onUpdate?: (contrato: any) => any, onAviso?: (msg: string) => void, onErro?: (msg: string) => void }} props
 */
export default function ContratoAssinaturaToolbar({ contrato, onUpdate, onAviso, onErro }) {
  const { user } = useAuth();
  const [processando, setProcessando] = useState(false);
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [modalAceiteAberto, setModalAceiteAberto] = useState(false);
  const [modalEdicaoAberto, setModalEdicaoAberto] = useState(false);
  const inputArquivoRef = useRef(null);

  const status = resolveStatusAssinatura(contrato);
  const bloqueado = status === "cancelado";
  const recebido = Boolean(contrato.pdf_assinado_url);
  const validada = status === "assinatura_validada";
  const assinado = status === "assinado_recebido" || status === "assinatura_validada" || status === "assinado_legado";

  /** @param {() => Promise<any>} fn @param {{ aviso?: string, atualizar?: boolean }} [options] */
  const executar = async (fn, { aviso, atualizar = false } = {}) => {
    setProcessando(true);
    try {
      const resultado = await fn();
      if (resultado === null) return false;
      if (aviso) onAviso?.(aviso);
      if (atualizar && onUpdate) await onUpdate(resultado);
      return true;
    } catch (err) {
      onErro?.(err?.message || "Não foi possível concluir a ação. Tente novamente.");
      return false;
    } finally {
      setProcessando(false);
    }
  };

  const abrirOriginal = () =>
    executar(async () => {
      const { url } = await urlContrato(contrato);
      window.open(url, "_blank", "noopener");
      return contrato;
    });

  const enviarWhatsApp = () =>
    executar(
      async () => {
        const { url } = await urlContrato(contrato);
        const link = linkWhatsAppAssinatura(contrato, url);
        if (!link) throw new Error("Este aluno não possui telefone ou WhatsApp no cadastro.");
        window.open(link, "_blank", "noopener");
        return registrarEnvioAssinatura(contrato);
      },
      {
        aviso: "Mensagem preparada no WhatsApp com o link do contrato e as orientações para assinar o próprio PDF.",
        atualizar: true,
      },
    );

  const aoEscolherArquivo = async (evento) => {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;
    if (
      !window.confirm(
        `Anexar o PDF assinado do contrato ${contrato.numero_contrato}? O arquivo substituirá o PDF assinado atual, se houver.`,
      )
    )
      return;
    await executar(() => anexarPdfAssinado(contrato, arquivo), {
      aviso: "PDF assinado anexado e guardado em local privado. Confira o documento e use \"Aceitar assinatura do PDF\".",
      atualizar: true,
    });
  };

  const abrirAssinado = () =>
    executar(async () => {
      const url = await urlPdfAssinado(contrato);
      window.open(url, "_blank", "noopener");
      return contrato;
    });

  const registrarValidacaoManual = async () => {
    const valida = window.confirm(
      `Confirmar a assinatura do contrato ${contrato.numero_contrato} pelo próprio PDF anexado? A assinatura será aceita sem exigir validação no ITI.`,
    );
    if (!valida) {
      const invalida = window.confirm(
        "Registrar esta assinatura como INVÁLIDA? O contrato voltará a ficar pendente e o PDF assinado permanece no histórico.",
      );
      if (!invalida) return;
    }
    await executar(() => registrarValidacao(contrato, valida), {
      aviso: valida
        ? "Assinatura aceita pelo PDF: conferência registrada com usuário, data e hora."
        : "Assinatura registrada como inválida: conferência registrada com usuário, data e hora.",
      atualizar: true,
    });
  };

  const cancelar = async () => {
    if (!window.confirm(`Cancelar o contrato ${contrato.numero_contrato}? Os documentos permanecem no histórico.`)) return;
    await executar(() => cancelarContratoAssinatura(contrato), {
      aviso: "Contrato cancelado. O PDF original e o assinado permanecem no histórico.",
      atualizar: true,
    });
  };

  const gerarNovaVersao = () =>
    executar(
      async () => {
        if (
          !window.confirm(
            `Gerar nova versão do contrato da matrícula ${contrato.numero_matricula || "deste aluno"}? A versão assinada ${contrato.numero_contrato} permanece preservada, sem qualquer alteração, e a nova versão começa pendente de assinatura.`,
          )
        )
          return null;
        const { contrato: novo } = await gerarNovaVersaoContrato(contrato);
        return novo;
      },
      {
        aviso: "Nova versão emitida. A versão anterior assinada permanece preservada no histórico.",
        atualizar: true,
      },
    );

  const historico = contrato.historico_assinatura || [];

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        {status === "gerado" && !contrato.substituido_por_id && (
          <button type="button" className={botao} onClick={() => setModalEdicaoAberto(true)} disabled={processando}>
            <PenLine className="h-4 w-4" /> Editar antes do envio
          </button>
        )}
        <button type="button" className={botao} onClick={abrirOriginal} disabled={processando}>
          {processando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />} Abrir original
        </button>
        <button
          type="button"
          className={botao}
          onClick={enviarWhatsApp}
          disabled={processando || bloqueado || assinado || !contrato.aluno_telefone}
        >
          <MessageCircle className="h-4 w-4" /> Enviar pelo WhatsApp
        </button>
        <button
          type="button"
          className={botao}
          onClick={() => inputArquivoRef.current?.click()}
          disabled={processando || bloqueado || assinado}
          title={validada ? "Assinatura já validada: o PDF assinado não pode ser substituído" : undefined}
        >
          <FileUp className="h-4 w-4" /> Anexar PDF assinado
        </button>
        <button type="button" className={botao} onClick={abrirAssinado} disabled={processando || !recebido}>
          <FileSignature className="h-4 w-4" /> Abrir PDF assinado
        </button>
        <button
          type="button"
          className={botao}
          onClick={() => window.open(LINK_VALIDADOR_ITI, "_blank", "noopener")}
          disabled={!recebido}
          title="Opcional: abre o validador oficial do ITI em nova aba, para contratos assinados pelo gov.br"
        >
          <ShieldCheck className="h-4 w-4" /> Conferir no ITI (opcional)
        </button>
        <button
          type="button"
          className={botao}
          onClick={registrarValidacaoManual}
          disabled={processando || bloqueado || !recebido || validada}
        >
          <ClipboardCheck className="h-4 w-4" /> Aceitar assinatura do PDF
        </button>
        <button
          type="button"
          className={botao}
          onClick={() => setHistoricoAberto((aberto) => !aberto)}
          aria-expanded={historicoAberto}
        >
          <HistoryIcon className="h-4 w-4" /> {historicoAberto ? "Ocultar histórico" : "Histórico"}
        </button>
        {!assinado && (
          <button
            type="button"
            className={botao}
            onClick={() => setModalAceiteAberto(true)}
            disabled={processando || bloqueado}
            title="Tela de leitura com concordância expressa, identificação do contratante e hash do PDF final"
          >
            <FileCheck2 className="h-4 w-4" /> Aceite eletrônico
          </button>
        )}
        {assinado && contrato.matricula_id && !contrato.substituido_por_id && (
          <button type="button" className={botao} onClick={gerarNovaVersao} disabled={processando}>
            <Layers className="h-4 w-4" /> Nova versão
          </button>
        )}
        <button type="button" className={botao} onClick={cancelar} disabled={processando || bloqueado}>
          <Ban className="h-4 w-4" /> Cancelar
        </button>
        {modalEdicaoAberto && (
          <ContratoEdicaoModal
            contrato={contrato}
            onFechar={() => setModalEdicaoAberto(false)}
            onSalvo={async () => {
              setModalEdicaoAberto(false);
              onAviso?.("Contrato atualizado. Abra o original para conferir o novo PDF antes de enviar ao aluno.");
              await onUpdate?.(contrato);
            }}
          />
        )}
        {modalAceiteAberto && (
          <AceiteEletronicoModal
            contrato={contrato}
            onFechar={() => setModalAceiteAberto(false)}
            onConcluido={(atualizado) => {
              setModalAceiteAberto(false);
              onAviso?.("Aceite eletrônico registrado com identificação, data, hora e hash SHA-256 do PDF final.");
              onUpdate?.(atualizado);
            }}
          />
        )}
        <input
          ref={inputArquivoRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          aria-label={`Anexar PDF assinado do contrato ${contrato.numero_contrato}`}
          onChange={aoEscolherArquivo}
        />
      </div>

      {historicoAberto && (
        <div className="mt-3 min-w-0 rounded-xl border border-border bg-surface/50 p-3 sm:p-4">
          <p className="font-heading text-body font-semibold text-petrol-700">Histórico da assinatura</p>
          <p className="mt-1 text-caption text-muted-foreground">
            Cada ação fica registrada com usuário, data e hora. A assinatura é aceita pelo próprio PDF assinado anexado; a conferência no ITI é opcional.
          </p>
          {(contrato.recebido_assinatura_em || contrato.validado_em) && (
            <p className="mt-2 text-caption text-muted-foreground">
              {contrato.recebido_assinatura_em && <>PDF assinado recebido em {fmtData(contrato.recebido_assinatura_em)}.</>}{" "}
              {contrato.validado_em && <>Conferência registrada em {fmtData(contrato.validado_em)} por {contrato.validado_por}.</>}
            </p>
          )}
          {historico.length === 0 ? (
            <p className="mt-2 text-body-sm text-muted-foreground">Nenhuma ação de assinatura registrada ainda.</p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {[...historico].reverse().map((entrada, indice) => (
                <li key={`${entrada.data_hora}-${indice}`} className="flex flex-wrap items-start justify-between gap-2 py-2">
                  <span className="text-body-sm text-foreground">{ACAO_LABEL[entrada.acao] || entrada.acao}</span>
                  <span className="text-caption text-muted-foreground">
                    {entrada.usuario} · {fmtDataHora(entrada.data_hora)}
                  </span>
                  {entrada.detalhe && (
                    <p className="w-full break-all text-caption text-muted-foreground">{entrada.detalhe}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}