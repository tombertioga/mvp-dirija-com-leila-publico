import { useMemo, useState } from "react";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { base44 } from "@/api/base44Client";
import { Button, Input, Textarea } from "@/components/ds/index";
import MobileSelect from "@/components/ui/mobile-select";
import { Loader2, AlertCircle, Package, CheckCircle2 } from "lucide-react";
import { PROGRAMA_PACOTE, TIPO_VEICULO_LABEL } from "@/lib/matriculaWizard";
import { FORMAS_PADRAO } from "@/lib/formasPagamento";
import { PROGRAMS } from "@/components/atlas/JornadaPanel";

const selectClass =
  "flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground focus-ring";

const fmtBRL = (v) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
const hoje = () => new Date().toISOString().slice(0, 10);

/**
 * Etapa 2 do wizard: escolhe o PacoteAulas ativo compatível com o programa,
 * define a modalidade (carro, moto ou ambos) e as condições, e cria a
 * Matricula — a fonte de verdade de cada contratação — com número próprio
 * sequencial gerado no backend (DCL-AAAA-NNNNNN).
 * @param {{ aluno: any, matricula: any, onCriada: (matricula: any) => any }} props
 */
export default function StepPacote({ aluno, matricula, onCriada }) {
  const { items: pacotes, loading, error } = useEntityCollection("PacoteAulas", { sort: "ordem", limit: 500, cursorPagination: true });
  const [form, setForm] = useState({
    pacoteId: "",
    modalidade: "",
    programa: aluno?.program || PROGRAMS[0],
    quantidadeAulas: "",
    valorReferencia: "",
    valorContratado: "",
    formaPagamento: "",
    dataMatricula: hoje(),
    validadeAte: "",
    observacoes: "",
  });
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);

  const mapaPrograma = PROGRAMA_PACOTE[aluno?.program] || "OUTRO";
  const { compativeis, fallback } = useMemo(() => {
    const ativos = pacotes.filter((p) => p.status !== "inativo");
    const compativeis = ativos.filter((p) => p.programa === "TODOS" || p.programa === mapaPrograma);
    return { compativeis, fallback: compativeis.length === 0 ? ativos : [] };
  }, [pacotes, mapaPrograma]);
  const opcoes = [...compativeis, ...fallback];
  const pacoteSelecionado = pacotes.find((p) => p.id === form.pacoteId);

  const escolherPacote = (pacoteId) => {
    const pacote = pacotes.find((p) => p.id === pacoteId);
    setErro("");
    if (!pacote) {
      setForm((s) => ({ ...s, pacoteId: "" }));
      return;
    }
    setForm((s) => ({
      ...s,
      pacoteId,
      quantidadeAulas: String(pacote.quantidadeAulas ?? ""),
      valorReferencia: pacote.valorReferencia != null ? String(pacote.valorReferencia) : "",
      valorContratado: pacote.valorReferencia != null ? String(pacote.valorReferencia) : s.valorContratado,
    }));
  };

  const referencia = Number(form.valorReferencia) || 0;
  const contratado = Number(form.valorContratado) || 0;
  const percentualDesconto = referencia > 0 ? (Math.max(0, referencia - contratado) / referencia) * 100 : 0;

  const salvar = async (e) => {
    e.preventDefault();
    if (!form.pacoteId) {
      setErro("Selecione um pacote.");
      return;
    }
    if (!form.modalidade) {
      setErro("Selecione a modalidade: carro, moto ou carro e moto.");
      return;
    }
    if (!form.quantidadeAulas || Number(form.quantidadeAulas) <= 0) {
      setErro("Informe a quantidade de aulas.");
      return;
    }
    if (form.valorContratado === "" || Number(form.valorContratado) < 0) {
      setErro("Informe o valor negociado (maior ou igual a zero).");
      return;
    }
    if (!form.dataMatricula) {
      setErro("Informe a data da matrícula.");
      return;
    }
    setSalvando(true);
    setErro("");
    try {
      const resposta = await base44.functions.invoke("gerarMatricula", {
        alunoId: aluno.id,
        pacoteId: form.pacoteId,
        modalidade: form.modalidade,
        programa: form.programa,
        quantidadeAulas: Number(form.quantidadeAulas),
        valorContratado: Number(form.valorContratado),
        formaPagamento: form.formaPagamento || undefined,
        dataMatricula: form.dataMatricula,
        validadeAte: form.validadeAte || undefined,
        observacoes: form.observacoes || undefined,
      });
      const nova = resposta?.data?.matricula;
      if (!nova?.id) throw new Error("Matrícula não registrada.");
      onCriada(nova);
    } catch (err) {
      const detalhe = err?.response?.data?.error || err?.message || "Não foi possível registrar a matrícula. Tente novamente.";
      setErro(detalhe);
    } finally {
      setSalvando(false);
    }
  };

  if (matricula) {
    return (
      <div className="flex flex-wrap items-start gap-3 rounded-2xl border border-success/30 bg-success/5 p-4">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-success-700" />
        <div className="min-w-0">
          <p className="font-heading text-body font-semibold text-petrol-700">
            Matrícula {matricula.numeroMatricula || ""} registrada
          </p>
          <p className="mt-1 text-caption text-muted-foreground">
            {matricula.pacoteNome || "Pacote"} · {Number(matricula.quantidadeAulas) || 0} aulas ·{" "}
            {TIPO_VEICULO_LABEL[matricula.modalidade] || matricula.modalidade} · Negociado{" "}
            {fmtBRL(matricula.valorContratado)} · {matricula.dataMatricula || "sem data"}
          </p>
          <p className="mt-1 text-caption text-muted-foreground">
            Contrato, pagamentos e aulas se vinculam a este número. Para vender aulas depois, use "Vender mais
            aulas" na ficha do aluno — não é preciso criar outra matrícula.
          </p>
        </div>
      </div>
    );
  }

  const label = "mb-1.5 block text-caption font-medium text-muted-foreground";

  return (
    <form onSubmit={salvar} className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div>
        <p className="font-heading text-body font-semibold text-petrol-700">Pacote, modalidade e condições</p>
        <p className="mt-1 text-caption text-muted-foreground">
          Pacotes ativos compatíveis com o programa <strong>{aluno?.program || "não definido"}</strong>. A matrícula
          recebe número próprio (DCL-AAAA-NNNNNN) gerado no backend e guarda o snapshot do pacote contratado.
        </p>
      </div>
      {loading ? (
        <p className="flex items-center gap-2 py-4 text-body-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando pacotes...
        </p>
      ) : error ? (
        <p className="flex items-center gap-1.5 py-4 text-body-sm text-destructive">
          <AlertCircle className="h-4 w-4" /> {error}
        </p>
      ) : opcoes.length === 0 ? (
        <p className="py-4 text-body-sm text-muted-foreground">
          Nenhum pacote ativo cadastrado. Crie pacotes em Cadastros antes de continuar.
        </p>
      ) : (
        <>
          {fallback.length > 0 && (
            <p className="text-caption text-warning">
              Não há pacote específico para este programa; exibindo todos os pacotes ativos.
            </p>
          )}
          <div>
            <label className={label}>Pacote *</label>
            <MobileSelect className={selectClass} value={form.pacoteId} onChange={(e) => escolherPacote(e.target.value)} aria-label="Selecionar pacote">
              <option value="">Selecione o pacote</option>
              {opcoes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome} — {p.quantidadeAulas} aulas · {fmtBRL(p.valorReferencia)}
                </option>
              ))}
            </MobileSelect>
          </div>
          {pacoteSelecionado && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl border border-border bg-surface/50 p-3 text-body-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Package className="h-4 w-4" /> {pacoteSelecionado.quantidadeAulas} aulas de{" "}
                {pacoteSelecionado.duracaoAulaMinutos || 60} min
              </span>
              {pacoteSelecionado.validadeDias && <span>Validade sugerida: {pacoteSelecionado.validadeDias} dias</span>}
              <span>Referência: {fmtBRL(pacoteSelecionado.valorReferencia)}</span>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={label}>Modalidade *</label>
              <MobileSelect className={selectClass} value={form.modalidade} onChange={(e) => setForm((s) => ({ ...s, modalidade: e.target.value }))} aria-label="Modalidade das aulas">
                <option value="">Selecione</option>
                <option value="CARRO">Somente carro</option>
                <option value="MOTO">Somente moto</option>
                <option value="CARRO_E_MOTO">Carro e moto</option>
              </MobileSelect>
            </div>
            <div>
              <label className={label}>Programa / serviço</label>
              <MobileSelect className={selectClass} value={form.programa} onChange={(e) => setForm((s) => ({ ...s, programa: e.target.value }))}>
                {PROGRAMS.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </MobileSelect>
            </div>
            <div>
              <label className={label}>Quantidade de aulas *</label>
              <Input type="number" min="1" value={form.quantidadeAulas} onChange={(e) => setForm((s) => ({ ...s, quantidadeAulas: e.target.value }))} placeholder="10" />
            </div>
            <div>
              <label className={label}>Preço de referência (R$)</label>
              <Input type="number" step="0.01" min="0" value={form.valorReferencia} onChange={(e) => setForm((s) => ({ ...s, valorReferencia: e.target.value }))} />
            </div>
            <div>
              <label className={label}>Valor final negociado (R$) *</label>
              <Input type="number" step="0.01" min="0" value={form.valorContratado} onChange={(e) => setForm((s) => ({ ...s, valorContratado: e.target.value }))} placeholder="900.00" />
            </div>
            <div>
              <label className={label}>Forma de pagamento</label>
              <MobileSelect className={selectClass} value={form.formaPagamento} onChange={(e) => setForm((s) => ({ ...s, formaPagamento: e.target.value }))} aria-label="Forma de pagamento combinada">
                <option value="">A combinar</option>
                {FORMAS_PADRAO.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </MobileSelect>
            </div>
            <div>
              <label className={label}>Data da matrícula *</label>
              <Input type="date" value={form.dataMatricula} onChange={(e) => setForm((s) => ({ ...s, dataMatricula: e.target.value }))} />
            </div>
            <div>
              <label className={label}>Validade até</label>
              <Input type="date" value={form.validadeAte} min={form.dataMatricula || undefined} onChange={(e) => setForm((s) => ({ ...s, validadeAte: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Observações / condições negociadas</label>
              <Textarea value={form.observacoes} onChange={(e) => setForm((s) => ({ ...s, observacoes: e.target.value }))} placeholder="Condições combinadas com o aluno..." className="min-h-[70px]" />
            </div>
          </div>
          {referencia > 0 && contratado !== referencia && (
            <p className={`text-caption ${contratado < referencia ? "text-success-700" : "text-warning"}`}>
              {contratado < referencia
                ? `Desconto de ${fmtBRL(referencia - contratado)} (${percentualDesconto.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%) sobre a referência.`
                : `Valor negociado ${fmtBRL(contratado - referencia)} acima da referência.`}
            </p>
          )}
          {erro && (
            <p className="flex items-center gap-1.5 text-body-sm text-destructive">
              <AlertCircle className="h-4 w-4" /> {erro}
            </p>
          )}
          <Button type="submit" size="sm" disabled={salvando} className="min-h-11 w-full sm:w-auto">
            {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Registrar matrícula
          </Button>
        </>
      )}
    </form>
  );
}