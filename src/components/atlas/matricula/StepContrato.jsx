import { useCallback, useEffect, useState } from "react";
import { garantirContratoMatricula, anexarPdfContrato, urlContrato } from "@/lib/contratoService";
import { Button } from "@/components/ds/index";
import { Loader2, AlertCircle, FileText, ExternalLink, FileSignature, ShieldCheck } from "lucide-react";

/**
 * Etapa 3 do wizard: gera o ContratoAluno vinculado à Matricula
 * (garantirContratoMatricula/anexarPdfContrato, idempotentes) e aponta para
 * a Gestão de Contratos, onde acontece a assinatura no próprio PDF.
 * @param {{ matricula: any, contrato: any, onPronto: (contrato: any) => any, onNavigate: (secao: string) => any }} props
 */
export default function StepContrato({ matricula, contrato, onPronto, onNavigate }) {
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState("");

  const gerar = useCallback(async () => {
    if (!matricula?.id) return;
    setGerando(true);
    setErro("");
    try {
      const { contrato: gerado } = await garantirContratoMatricula(matricula.id);
      const comPdf = await anexarPdfContrato(gerado);
      onPronto(comPdf);
    } catch (err) {
      setErro(err?.message || "Não foi possível gerar o contrato. Tente novamente.");
    } finally {
      setGerando(false);
    }
  }, [matricula?.id, onPronto]);

  useEffect(() => {
    if (!contrato) gerar();
  }, [contrato, gerar]);

  const abrirPdf = async () => {
    setErro("");
    try {
      const { url } = await urlContrato(contrato);
      window.open(url, "_blank", "noopener");
    } catch (err) {
      setErro(err?.message || "Não foi possível abrir o PDF do contrato.");
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div>
        <p className="font-heading text-body font-semibold text-petrol-700">Contrato digital</p>
        <p className="mt-1 text-caption text-muted-foreground">
          O contrato é gerado a partir do snapshot da matrícula{matricula?.numeroMatricula ? ` ${matricula.numeroMatricula}` : ""},
          com o mesmo fluxo da Gestão de Contratos, e fica vinculado a ela. A assinatura é feita no próprio PDF, sem
          provedor pago.
        </p>
      </div>

      {contrato ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/5 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <FileSignature className="h-5 w-5 shrink-0 text-success-700" />
              <div className="min-w-0">
                <p className="font-medium text-petrol-700">Contrato {contrato.numero_contrato} gerado</p>
                <p className="text-caption text-muted-foreground">
                  {contrato.aluno_nome || "Aluno"} · PDF anexado em armazenamento privado
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button size="sm" onClick={abrirPdf} className="min-h-11">
              <FileText className="h-4 w-4" /> Abrir PDF do contrato
            </Button>
            <Button size="sm" variant="subtle" onClick={() => onNavigate?.("contratos")} className="min-h-11">
              <ExternalLink className="h-4 w-4" /> Ir para a Gestão de Contratos
            </Button>
          </div>
          <p className="text-caption text-muted-foreground">
            Na Gestão de Contratos, envie o contrato por WhatsApp, o aluno assina o próprio PDF e devolve o arquivo.
            Anexe o PDF assinado e use "Aceitar assinatura do PDF" — a validação no ITI é opcional.
          </p>
        </>
      ) : erro ? (
        <div className="space-y-3">
          <p role="alert" className="flex items-start gap-1.5 text-body-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{erro}</span>
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button size="sm" onClick={gerar} disabled={gerando} className="min-h-11 w-full sm:w-auto">
              {gerando ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Tentar novamente
            </Button>
            {/configura/i.test(erro) && (
              <Button size="sm" variant="subtle" onClick={() => onNavigate?.("config")} className="min-h-11 w-full sm:w-auto">
                <ExternalLink className="h-4 w-4" /> Abrir Configurações
              </Button>
            )}
          </div>
        </div>
      ) : (
        <p className="flex items-center gap-2 py-4 text-body-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Gerando o contrato digital...
        </p>
      )}
    </section>
  );
}