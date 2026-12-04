import { useMemo, useState } from "react";
import { X, Loader2, FileText, Info } from "lucide-react";
import { Button } from "@/components/ds/index";
import MobileSelect from "@/components/ui/mobile-select";
import { garantirContratoMatricula, urlContrato } from "@/lib/contratoService";

const brl = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });

const CONDICOES = [
  { value: "entrada_40", label: "Entrada de 40% e saldo no início das aulas" },
  { value: "integral", label: "Pagamento integral" },
  { value: "personalizado", label: "Personalizada (entrada e parcelas conforme acordo)" },
];

/**
 * Geração de contrato para uma matrícula pendente, com escolha da condição de
 * pagamento comercial (40% de entrada, integral ou personalizada). A condição
 * NÃO gera pagamento — apenas o registra como acordo no documento.
 *
 * @param {{ matricula: any, onFechar: () => any, onGerado: (contrato: any) => any }} props
 */
export default function ContratoGeracaoModal({ matricula, onFechar, onGerado }) {
  const [condicao, setCondicao] = useState(matricula?.condicaoPagamento || "personalizado");
  const [valorEntrada, setValorEntrada] = useState(String(matricula?.valorEntrada ?? 0));
  const [descricao, setDescricao] = useState(matricula?.condicoesPagamentoDescricao || "");
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState("");

  const valorTotal = Number(matricula?.valorContratado) || 0;
  const entradaSugerida = useMemo(() => Math.round(valorTotal * 0.4 * 100) / 100, [valorTotal]);

  const gerar = async () => {
    setProcessando(true);
    setErro("");
    try {
      const entradaPersonalizada = condicao === "personalizado" && valorEntrada !== "" ? Number(valorEntrada) : undefined;
      const { contrato } = await garantirContratoMatricula(matricula.id, {
        condicaoPagamento: condicao,
        valorEntrada: entradaPersonalizada,
        condicoesDescricao: descricao.trim(),
      });
      // urlContrato já prepara/anexa o PDF uma única vez e devolve o contrato atualizado.
      const { contrato: comPdf, url } = await urlContrato(contrato);
      window.open(url, "_blank", "noopener,noreferrer");
      onGerado(comPdf);
    } catch (err) {
      setErro(err?.response?.data?.error || err?.data?.error || err?.message || "Não foi possível gerar o contrato. Tente novamente.");
    } finally {
      setProcessando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center" onClick={onFechar}>
      <button type="button" aria-label="Fechar" className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onFechar} />
      <section
        role="dialog"
        aria-modal="true"
        aria-label={`Gerar contrato da matrícula ${matricula?.numeroMatricula || ""}`}
        className="relative z-[111] max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-border bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:max-w-xl sm:rounded-2xl sm:p-6 sm:pb-6"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 font-heading text-body font-semibold text-petrol-700">
              <FileText className="h-5 w-5" /> Gerar contrato
            </p>
            <p className="mt-1 text-caption text-muted-foreground">
              Matrícula {matricula?.numeroMatricula} · {matricula?.alunoNome} · {matricula?.pacoteNome || "pacote não identificado"} · {brl(valorTotal)}
            </p>
          </div>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-surface focus-ring">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Condição de pagamento</label>
            <MobileSelect value={condicao} onChange={(e) => setCondicao(e.target.value)} aria-label="Condição de pagamento">
              {CONDICOES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </MobileSelect>
          </div>

          {condicao === "entrada_40" && (
            <p className="rounded-lg border border-border bg-surface/60 p-3 text-body-sm text-muted-foreground">
              A entrada corresponde a <strong className="text-petrol-700">{brl(entradaSugerida)}</strong> (40% de {brl(valorTotal)}), calculada
              automaticamente. O saldo restante fica condicionado ao início das aulas, salvo descrição diferente abaixo.
            </p>
          )}

          {condicao === "integral" && (
            <p className="rounded-lg border border-border bg-surface/60 p-3 text-body-sm text-muted-foreground">
              O contrato só apresentará quitação integral quando houver recebimentos registrados que cubram {brl(valorTotal)}. Nenhum
              pagamento é criado automaticamente.
            </p>
          )}

          {condicao === "personalizado" && (
            <div className="space-y-3">
              <label className="block text-caption font-medium text-muted-foreground">
                Valor da entrada acordada (R$)
                <input
                  type="number"
                  min="0"
                  max={valorTotal}
                  step="0.01"
                  value={valorEntrada}
                  onChange={(e) => setValorEntrada(e.target.value)}
                  placeholder={`Até ${brl(valorTotal)}`}
                  className="mt-1 flex h-11 w-full rounded-lg border border-input bg-background px-3 text-body-sm text-foreground focus-ring"
                />
              </label>
              <p className="text-caption text-muted-foreground">Informe o sinal efetivamente negociado. Se não houver entrada, mantenha R$ 0,00. Descreva as parcelas e os vencimentos acordados.</p>
            </div>
          )}

          <label className="block text-caption font-medium text-muted-foreground">
            Condições do restante (opcional)
            <textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex.: saldo no início das aulas; parcelado em 3x semanais de R$ ..."
              className="mt-1 min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-body-sm text-foreground focus-ring"
            />
          </label>

          {erro && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-body-sm text-destructive">{erro}</p>}

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="subtle" onClick={onFechar} className="min-h-11" disabled={processando}>
              Cancelar
            </Button>
            <Button type="button" onClick={gerar} className="min-h-11" disabled={processando}>
              {processando ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />} Gerar e abrir contrato
            </Button>
          </div>
          <p className="flex items-start gap-1.5 text-caption text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            O contrato usa exclusivamente os dados da matrícula e dos cadastros das partes. Se faltar algum dado obrigatório, a
            geração é bloqueada com a lista do que completar.
          </p>
        </div>
      </section>
    </div>
  );
}