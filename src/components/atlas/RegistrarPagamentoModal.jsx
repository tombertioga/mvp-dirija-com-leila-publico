import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button, Input, Textarea } from "@/components/ds/index";
import MobileSelect from "@/components/ui/mobile-select";
import { FORMAS_PADRAO, carregarFormasPagamento } from "@/lib/formasPagamento";
import { CreditCard, Loader2, AlertCircle, X } from "lucide-react";

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const money = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });

/**
 * Registra um pagamento (RecebimentoAluno) para a matrícula em contexto,
 * usando a função de backend que valida duplicidade também fora do formulário.
 * @param {{ aluno: any, matricula?: any, saldoAberto?: number, onClose: () => void, onSaved?: (recebimento: any) => void }} props
 */
export default function RegistrarPagamentoModal({ aluno, matricula, saldoAberto = 0, onClose, onSaved }) {
  const [data, setData] = useState(hoje());
  const [valor, setValor] = useState(saldoAberto > 0 ? String(saldoAberto) : "");
  const [formaPagamento, setFormaPagamento] = useState("pix");
  const [status, setStatus] = useState("pago");
  const [referencia, setReferencia] = useState(matricula?.pacoteNome || "");
  const [observacoes, setObservacoes] = useState("");
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState("");
  const [formas, setFormas] = useState(FORMAS_PADRAO);

  useEffect(() => {
    let ativo = true;
    carregarFormasPagamento().then((opcoes) => {
      if (ativo) setFormas(opcoes);
    });
    return () => {
      ativo = false;
    };
  }, []);

  const salvar = async (e) => {
    e.preventDefault();
    const numero = Number(String(valor).replace(",", "."));
    if (!Number.isFinite(numero) || numero <= 0) {
      setErro("Informe um valor maior que zero.");
      return;
    }
    setSaving(true);
    setErro("");
    try {
      const response = await base44.functions.invoke("registerRecebimentoAluno", {
        alunoId: aluno.id,
        matriculaId: matricula?.id || undefined,
        alunoNome: aluno.name || "",
        data,
        valor: numero,
        formaPagamento,
        status,
        referencia: referencia.trim() || undefined,
        observacoes: observacoes.trim() || undefined,
      });
      onSaved?.(response?.data?.recebimento);
    } catch (err) {
      const mensagem = err?.response?.data?.error || err?.data?.error || err?.message;
      setErro(mensagem || "Não foi possível registrar o pagamento. Confira a conexão e tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-2 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-petrol-950/40 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-soft sm:max-h-[90vh] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-heading text-h5 font-semibold text-petrol-700">Registrar pagamento</h2>
            <p className="mt-1 break-words text-caption text-muted-foreground">
              {aluno?.name || "Aluno"}
              {matricula ? ` · Matrícula ${matricula.numeroMatricula || "—"}` : ""} · saldo em aberto {money(saldoAberto)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-surface focus-ring"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={salvar} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Valor recebido (R$) *</label>
              <Input type="number" min="0" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="220.00" />
            </div>
            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Data do recebimento *</label>
              <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Forma de pagamento</label>
              <MobileSelect className={selectClass} value={formaPagamento} onChange={(e) => setFormaPagamento(e.target.value)}>
                {formas.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </MobileSelect>
            </div>
            <div>
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Situação</label>
              <MobileSelect className={selectClass} value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="pago">Recebido</option>
                <option value="pendente">A receber</option>
              </MobileSelect>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Referência</label>
              <Input value={referencia} onChange={(e) => setReferencia(e.target.value)} placeholder="Pacote de 2 aulas, aula avulsa..." />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-caption font-medium text-muted-foreground">Observações</label>
              <Textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} placeholder="Anotações sobre este pagamento..." className="min-h-[70px]" />
            </div>
          </div>

          {erro && (
            <p role="alert" className="flex items-start gap-1.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-body-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {erro}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:gap-3">
            <Button type="submit" size="sm" disabled={saving} className="min-h-11 w-full sm:w-auto">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />} Registrar pagamento
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onClose} className="min-h-11 w-full sm:w-auto">
              Cancelar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}