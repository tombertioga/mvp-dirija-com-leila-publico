import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button, Input } from "@/components/ds/index";
import MobileSelect from "@/components/ui/mobile-select";
import { FORMAS_PADRAO, carregarFormasPagamento } from "@/lib/formasPagamento";

import { Loader2, AlertCircle, Plus, CheckCircle2, Wallet } from "lucide-react";
import { Pill } from "@/components/atlas/atlasPrimitives";

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

const fmtBRL = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
const fmtData = (v) => (v ? new Date(v + "T00:00:00").toLocaleDateString("pt-BR") : "—");
const hoje = () => new Date().toISOString().slice(0, 10);

/**
 * Etapa 4 do wizard: registra os recebimentos reais da matrícula pela função
 * de backend oficial (com proteção de duplicidade). Nenhum valor pendente é
 * contabilizado como recebido; o saldo é sempre contratado - recebido.
 * @param {{ aluno: any, matricula: any, financeiro?: any, financeiroLoading?: boolean, financeiroError?: string, onReload: () => Promise<any> }} props
 */
export default function StepPagamento({ aluno, matricula, financeiro = null, financeiroLoading = false, financeiroError = "", onReload }) {
  const contratado = financeiro?.valorContratado ?? 0;
  const pago = financeiro?.valorPago ?? 0;
  const saldo = financeiro?.saldo ?? 0;
  const [formas, setFormas] = useState(FORMAS_PADRAO);
  const [valor, setValor] = useState("");
  const [formaPagamento, setFormaPagamento] = useState("pix");
  const [data, setData] = useState(hoje());
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  useEffect(() => {
    let ativo = true;
    carregarFormasPagamento().then((opcoes) => {
      if (ativo) setFormas(opcoes);
    });
    return () => {
      ativo = false;
    };
  }, []);

  const registrar = async (e) => {
    e.preventDefault();
    const numero = Number(String(valor).replace(",", "."));
    if (!Number.isFinite(numero) || numero <= 0) {
      setErro("Informe um valor recebido maior que zero.");
      return;
    }
    setSalvando(true);
    setErro("");
    setSucesso("");
    try {
      await base44.functions.invoke("registerRecebimentoAluno", {
        alunoId: aluno.id,
        matriculaId: matricula.id,
        alunoNome: aluno.name || "",
        data,
        valor: numero,
        formaPagamento,
        status: "pago",
        referencia: matricula.pacoteNome || undefined,
      });
      setSucesso(`Recebimento de ${fmtBRL(numero)} registrado.`);
      setValor("");
      await onReload();
    } catch (err) {
      const mensagem = err?.response?.data?.error || err?.data?.error || err?.message;
      setErro(mensagem || "Não foi possível registrar o recebimento.");
    } finally {
      setSalvando(false);
    }
  };

  const recebidos = (financeiro?.recebimentos || []).filter((r) => r.status === "pago");
  const totalRecebido = pago;

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <p className="font-heading text-body font-semibold text-petrol-700">Recebimentos da matrícula</p>
        <p className="mt-1 text-caption text-muted-foreground">
          O valor contratado vem da matrícula e não é editado aqui. Registre cada valor efetivamente recebido, integral
          ou em parcelas, conforme o pagamento acontecer.
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-surface/60 p-3">
            <p className="text-caption text-muted-foreground">Contratado</p>
            <p className="font-heading text-body font-semibold text-petrol-700">{financeiroLoading ? "Consultando…" : financeiroError ? "Indisponível" : fmtBRL(contratado)}</p>
          </div>
          <div className="rounded-xl border border-success/30 bg-success/5 p-3">
            <p className="text-caption text-muted-foreground">Recebido</p>
            <p className="font-heading text-body font-semibold text-success-700">{financeiroLoading ? "Consultando…" : financeiroError ? "Indisponível" : fmtBRL(totalRecebido)}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-3">
            <p className="text-caption text-muted-foreground">Saldo devedor</p>
            <p className="font-heading text-body font-semibold text-petrol-700">{financeiroLoading ? "Consultando…" : financeiroError ? "Indisponível" : fmtBRL(saldo)}</p>
          </div>
        </div>
      </div>

      <form onSubmit={registrar} className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <p className="flex items-center gap-2 font-heading text-body-sm font-semibold text-petrol-700">
          <Wallet className="h-4 w-4" /> Registrar recebimento
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block text-caption font-medium text-muted-foreground">Valor recebido (R$)
            <Input
              className="mt-1"
              type="number"
              min="0"
              step="0.01"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder="0,00"
            />
          </label>
          <label className="block text-caption font-medium text-muted-foreground">Forma de pagamento
            <MobileSelect className={`${selectClass} mt-1`} value={formaPagamento} onChange={(e) => setFormaPagamento(e.target.value)}>
              {formas.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </MobileSelect>
          </label>
          <label className="block text-caption font-medium text-muted-foreground">Data do recebimento
            <Input className="mt-1" type="date" value={data} onChange={(e) => setData(e.target.value)} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {saldo > 0 && (
            <Button type="button" size="sm" variant="subtle" onClick={() => setValor(String(saldo))} disabled={salvando || financeiroLoading || Boolean(financeiroError) || !financeiro}>
              Usar saldo ({fmtBRL(saldo)})
            </Button>
          )}
          <Button type="submit" size="sm" disabled={salvando || !matricula?.id || financeiroLoading || Boolean(financeiroError) || !financeiro}>
            {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Registrar recebimento
          </Button>
        </div>
        {erro && (
          <p role="alert" className="mt-3 flex items-start gap-1.5 text-body-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{erro}</span>
          </p>
        )}
        {sucesso && (
          <p role="status" className="mt-3 flex items-center gap-1.5 text-body-sm text-success-700">
            <CheckCircle2 className="h-4 w-4" /> {sucesso}
          </p>
        )}
      </form>

      {financeiroLoading ? (
        <p role="status" className="rounded-2xl border border-border bg-surface/40 p-4 text-body-sm text-muted-foreground">
          Consultando o histórico financeiro completo…
        </p>
      ) : financeiroError ? (
        <div role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-body-sm text-destructive">
          <span>O histórico de recebimentos não pôde ser confirmado. Tente novamente antes de registrar ou conferir pagamentos.</span>
          <Button type="button" size="sm" variant="subtle" className="mt-2" onClick={onReload}>Tentar novamente</Button>
        </div>
      ) : recebidos.length > 0 ? (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
          <p className="font-heading text-body-sm font-semibold text-petrol-700">Recebimentos registrados</p>
          <ul className="mt-2 divide-y divide-border">
            {recebidos.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="text-caption text-foreground">
                  {fmtData(r.data)} · {r.formaPagamento || "—"}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-caption font-medium text-petrol-700">{fmtBRL(r.valor)}</span>
                  <Pill tone="success">Recebido</Pill>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-caption text-muted-foreground">
            Para corrigir ou cancelar um recebimento, edite o registro no Financeiro: o histórico é mantido e o valor
            deixa de ser contado como recebido.
          </p>
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-border bg-surface/40 p-4 text-body-sm text-muted-foreground">
          Nenhum recebimento registrado ainda. Você pode continuar e registrar o pagamento depois, pela ficha do aluno
          ou pelo Financeiro.
        </p>
      )}
    </section>
  );
}