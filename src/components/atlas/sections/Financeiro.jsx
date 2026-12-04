import { useEffect, useMemo, useState } from "react";
import EntityCrud from "@/components/atlas/EntityCrud";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { base44 } from "@/api/base44Client";
import { dedupeRecebimentos } from "@/lib/recebimentosDuplicados";
import { formaPagamentoOptions, formaPagamentoLabel } from "@/lib/formasPagamento";
import { garantirContrato, anexarPdfContrato, urlContrato } from "@/lib/contratoService";
import { Pill, AtlasStat } from "../atlasPrimitives";
import { TrendingUp, TrendingDown, PiggyBank, Wallet, Fuel, Receipt, CarFront, CalendarDays, FileText, Loader2 } from "lucide-react";

const TYPES = ["receita", "despesa"];
const STATUS = ["pago", "pendente"];

const fields = [
  { key: "date", label: "Data", type: "date", required: true },
  { key: "description", label: "Descrição", required: true, placeholder: "Aula — Marina Souza" },
  { key: "type", label: "Tipo", type: "select", options: TYPES },
  { key: "value", label: "Valor (R$)", type: "number", required: true, placeholder: "120" },
  { key: "category", label: "Categoria", placeholder: "Aula, Combustível, Manutenção" },
  { key: "status", label: "Status", type: "select", options: STATUS },
  { key: "veiculoId", label: "Veículo relacionado", type: "select", options: [{ value: "", label: "Geral / sem veículo" }], },
  { key: "notes", label: "Observações", type: "textarea", full: true },
];

const fmt = (v) => (v == null || v === "" ? "—" : "R$ " + Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
const fmtDate = (v) => (v ? new Date(v + "T00:00").toLocaleDateString("pt-BR") : "—");

const columns = [
  { key: "date", className: "min-w-[90px]", render: (v) => <span className="text-body-sm text-muted-foreground">{fmtDate(v)}</span> },
  { key: "description", className: "min-w-[160px] flex-1", render: (v) => <span className="font-medium text-petrol-700">{v || "—"}</span> },
  { key: "type", className: "min-w-[90px]", render: (v) => <Pill tone={v === "receita" ? "success" : "danger"}>{v || "—"}</Pill> },
  { key: "value", className: "min-w-[110px] text-right", render: (v, rec) => (
    <span className={`font-heading text-body font-semibold ${rec.type === "receita" ? "text-success-700" : "text-destructive"}`}>{fmt(v)}</span>
  ) },
];

function stats(items, recebimentos = []) {
  const receitaLancamentos = items.filter((i) => i.type === "receita" && i.status === "pago").reduce((s, i) => s + (Number(i.value) || 0), 0);
  const receitaAlunos = recebimentos.filter((r) => r.status === "pago").reduce((s, r) => s + (Number(r.valor) || 0), 0);
  const receita = receitaLancamentos + receitaAlunos;
  const despesa = items.filter((i) => i.type === "despesa" && i.status === "pago").reduce((s, i) => s + (Number(i.value) || 0), 0);
  const receberLancamentos = items.filter((i) => i.type === "receita" && i.status === "pendente").reduce((s, i) => s + (Number(i.value) || 0), 0);
  const receberAlunos = recebimentos.filter((r) => r.status === "pendente").reduce((s, r) => s + (Number(r.valor) || 0), 0);
  const receber = receberLancamentos + receberAlunos;
  return [
    { label: "Receita", value: fmt(receita), icon: TrendingUp, tone: "success" },
    { label: "Despesas", value: fmt(despesa), icon: TrendingDown, tone: "neutral" },
    { label: "Saldo", value: fmt(receita - despesa), icon: PiggyBank },
    { label: "A receber", value: fmt(receber), icon: Wallet, tone: "neutral" },
  ];
}

function FinanceDashboard({ veiculos }) {
  const now = new Date();
  const [month, setMonth] = useState(String(now.getMonth() + 1).padStart(2, "0"));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [vehicleId, setVehicleId] = useState("todos");
  const { items: lancamentos, loading: loadingLancamentos, error: errorLancamentos } = useEntityCollection("Lancamento", { sort: "-date", limit: 500, cursorPagination: true });
  const { items: recebimentos, loading: loadingRecebimentos, error: errorRecebimentos } = useEntityCollection("RecebimentoAluno", { sort: "-data", limit: 500, cursorPagination: true });
  const { items: previsoes, loading: loadingPrevisoes, error: errorPrevisoes } = useEntityCollection("PrevisaoRecebimento", { sort: "dataVencimento", limit: 500, cursorPagination: true });
  const { items: matriculasFinanceiro, loading: loadingMatriculasFinanceiro, error: errorMatriculasFinanceiro } = useEntityCollection("Matricula", { sort: "-dataMatricula", limit: 500, cursorPagination: true });
  const { items: manutencoes, loading: loadingManutencoes, error: errorManutencoes } = useEntityCollection("Manutencao", { sort: "-date", limit: 500, cursorPagination: true });
  const { items: servicos, loading: loadingServicos, error: errorServicos } = useEntityCollection("DespesaVeiculo", { sort: "-data", limit: 500, cursorPagination: true });
  const { items: abastecimentos, loading: loadingAbastecimentos, error: errorAbastecimentos } = useEntityCollection("Abastecimento", { sort: "-date", limit: 500, cursorPagination: true });
  const { items: pagamentos, loading: loadingPagamentos, error: errorPagamentos } = useEntityCollection("PagamentoFinanciamento", { sort: "-paymentDate", limit: 500, cursorPagination: true });
  const loading = loadingLancamentos || loadingRecebimentos || loadingPrevisoes || loadingMatriculasFinanceiro || loadingManutencoes || loadingServicos || loadingAbastecimentos || loadingPagamentos;
  const error = errorLancamentos || errorRecebimentos || errorPrevisoes || errorMatriculasFinanceiro || errorManutencoes || errorServicos || errorAbastecimentos || errorPagamentos;
  const prefix = `${year}-${month}`;
  const inMonth = (date) => typeof date === "string" && date.startsWith(prefix);
  const matchesVehicle = (record) => vehicleId === "todos" ? true : record.veiculoId === vehicleId;
  // Recebimentos idênticos são o mesmo pagamento e não podem ser contabilizados
  // duas vezes; os registros originais permanecem intactos no histórico.
  const recebimentosUnicos = useMemo(() => dedupeRecebimentos(recebimentos), [recebimentos]);
  const data = useMemo(() => {
    const legacyRevenues = lancamentos.filter((r) => r.type === "receita" && r.status === "pago" && inMonth(r.date) && (vehicleId === "todos" ? true : r.veiculoId === vehicleId));
    const studentReceipts = recebimentosUnicos.filter((r) => r.status === "pago" && inMonth(r.data) && (vehicleId === "todos" ? true : r.veiculoId === vehicleId));
      const generalExpenses = lancamentos.filter((r) => r.type === "despesa" && r.status === "pago" && inMonth(r.date) && (vehicleId === "todos" ? !r.veiculoId : r.veiculoId === vehicleId));
    const maintenance = manutencoes.filter((r) => matchesVehicle(r) && inMonth(r.date) && r.statusPagamento === "pago");
    const service = servicos.filter((r) => matchesVehicle(r) && inMonth(r.data) && r.status === "pago");
    const fuel = abastecimentos.filter((r) => matchesVehicle(r) && inMonth(r.date));
    const financing = pagamentos.filter((r) => matchesVehicle(r) && inMonth(r.paymentDate));
    const sum = (items, field) => items.reduce((total, item) => total + (Number(item[field]) || 0), 0);
    const revenue = legacyRevenues.reduce((total, r) => total + (Number(r.value) || 0), 0)
      + studentReceipts.reduce((total, r) => total + (Number(r.valor) || 0), 0);
    const general = sum(generalExpenses, "value");
    const maintenanceTotal = sum(maintenance, "valor");
    const serviceTotal = sum(service, "valor");
    const fuelTotal = sum(fuel, "totalValue");
    const financingTotal = sum(financing, "amountPaid");
    const expenses = general + maintenanceTotal + serviceTotal + fuelTotal + financingTotal;
    const receivable = lancamentos.filter((r) => r.type === "receita" && r.status === "pendente" && inMonth(r.date) && (vehicleId === "todos" ? true : r.veiculoId === vehicleId)).reduce((total, r) => total + (Number(r.value) || 0), 0)
      + recebimentosUnicos.filter((r) => r.status === "pendente" && inMonth(r.data) && (vehicleId === "todos" ? true : r.veiculoId === vehicleId)).reduce((total, r) => total + (Number(r.valor) || 0), 0);
    const forecast = previsoes.filter((r) => r.status === "pendente" && inMonth(r.dataVencimento) && (vehicleId === "todos" || !r.veiculoId || r.veiculoId === vehicleId)).reduce((total, r) => total + (Number(r.valor) || 0), 0);
    const forecastAll = previsoes.filter((r) => r.status === "pendente" && r.dataVencimento >= `${year}-${month}-01`).reduce((total, r) => total + (Number(r.valor) || 0), 0);
    const legacyOpen = matriculasFinanceiro.reduce((total, matricula) => {
      if (matricula.status === "CANCELADA") return total;
      const contratado = Number(matricula.valorContratado) || 0;
      const pago = recebimentosUnicos
        .filter((r) => r.matriculaId === matricula.id && r.status === "pago")
        .reduce((sum, r) => sum + (Number(r.valor) || 0), 0);
      const previstoPendente = previsoes
        .filter((p) => p.matriculaId === matricula.id && p.status === "pendente")
        .reduce((sum, p) => sum + (Number(p.valor) || 0), 0);
      return total + Math.max(0, contratado - pago - previstoPendente);
    }, 0);
    const payable = lancamentos.filter((r) => r.type === "despesa" && r.status === "pendente" && inMonth(r.date) && (vehicleId === "todos" ? !r.veiculoId : r.veiculoId === vehicleId)).reduce((total, r) => total + (Number(r.value) || 0), 0)
      + manutencoes.filter((r) => matchesVehicle(r) && inMonth(r.date) && r.statusPagamento === "pendente").reduce((total, r) => total + (Number(r.valor) || 0), 0)
      + servicos.filter((r) => matchesVehicle(r) && inMonth(r.data) && r.status === "pendente").reduce((total, r) => total + (Number(r.valor) || 0), 0);
    return { revenue, expenses, balance: revenue - expenses, receivable: receivable + legacyOpen, payable, forecast, forecastAll, legacyOpen, projectedBalance: revenue - expenses + forecast, general, maintenanceTotal, serviceTotal, fuelTotal, financingTotal };
  }, [lancamentos, recebimentosUnicos, previsoes, matriculasFinanceiro, manutencoes, servicos, abastecimentos, pagamentos, prefix, vehicleId, year, month]);
  const money = (value) => Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const months = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1).padStart(2, "0"), label: new Date(2020, i, 1).toLocaleDateString("pt-BR", { month: "long" }) }));
  const years = Array.from(new Set([String(now.getFullYear()), ...lancamentos.map((r) => r.date?.slice(0, 4)).filter(Boolean), ...recebimentosUnicos.map((r) => r.data?.slice(0, 4)).filter(Boolean), ...manutencoes.map((r) => r.date?.slice(0, 4)).filter(Boolean), ...servicos.map((r) => r.data?.slice(0, 4)).filter(Boolean)])).sort((a, b) => Number(b) - Number(a));
  const maxBar = Math.max(data.revenue, data.expenses, 1);
  const selectedVehicle = veiculos.find((v) => v.id === vehicleId);
  return (
    <section className="min-w-0 space-y-5 rounded-2xl border border-border bg-card p-3 sm:p-5 lg:p-6">
      <div className="flex min-w-0 flex-col gap-4 2xl:flex-row 2xl:items-end 2xl:justify-between">
        <div><p className="text-overline font-medium uppercase tracking-[0.18em] text-petrol-700/70">Visão gerencial</p><h2 className="mt-1 font-heading text-h3 font-semibold text-petrol-700">Receitas × Despesas</h2><p className="mt-1 text-body-sm text-muted-foreground">Fluxo de caixa por período e veículo.</p></div>
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3 2xl:w-[58%]">
          <label className="text-caption text-muted-foreground">Mês<select value={month} onChange={(e) => setMonth(e.target.value)} className="mt-1 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground">{months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select></label>
          <label className="text-caption text-muted-foreground">Ano<select value={year} onChange={(e) => setYear(e.target.value)} className="mt-1 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground">{years.map((y) => <option key={y} value={y}>{y}</option>)}</select></label>
          <label className="text-caption text-muted-foreground">Veículo<select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className="mt-1 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground"><option value="todos">Todos os veículos</option>{veiculos.map((v) => <option key={v.id} value={v.id}>{v.model}{v.plate ? ` — ${v.plate}` : ""}</option>)}</select></label>
        </div>
      </div>
      {loading ? <div role="status" className="py-8 text-center text-body-sm text-muted-foreground">Carregando dados financeiros...</div> : error ? <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-body-sm text-destructive">Não foi possível carregar todas as fontes financeiras. Indicadores ocultos para evitar um resultado incompleto.</div> : <>
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          <AtlasStat label="Receitas recebidas" value={money(data.revenue)} icon={TrendingUp} tone="success" />
          <AtlasStat label="Despesas pagas" value={money(data.expenses)} icon={TrendingDown} tone="neutral" />
          <AtlasStat label="Saldo do período" value={money(data.balance)} icon={PiggyBank} tone={data.balance >= 0 ? "success" : "warning"} hint="Receitas menos saídas pagas" />
          <AtlasStat label="Contas pendentes" value={money(data.receivable + data.payable)} icon={Wallet} tone="neutral" hint={`A receber ${money(data.receivable)} · A pagar ${money(data.payable)}`} />
          <AtlasStat label="Previsão de recebimentos" value={money(data.forecast)} icon={CalendarDays} tone="success" hint="Somente previsões com vencimento no mês; não é caixa realizado" />
          <AtlasStat label="Saldos de matrículas sem vencimento" value={money(data.legacyOpen)} icon={Wallet} tone={data.legacyOpen > 0 ? "warning" : "neutral"} hint="Saldo contratado em matrículas que ainda não têm previsão datada" />
          <AtlasStat label="Saldo + previsão" value={money(data.projectedBalance)} icon={PiggyBank} tone={data.projectedBalance >= 0 ? "success" : "warning"} hint="Saldo realizado do mês somado às previsões pendentes do mês" />
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-border p-3 sm:p-4"><h3 className="break-words font-heading text-body font-semibold text-petrol-700">Comparativo do mês</h3><p className="mb-4 mt-1 text-caption text-muted-foreground">{months.find((m) => m.value === month)?.label} de {year}{selectedVehicle ? ` · ${selectedVehicle.model}` : ""}</p>
            {[{ label: "Receitas", value: data.revenue, className: "bg-emerald-600" }, { label: "Despesas", value: data.expenses, className: "bg-rose-600" }].map((bar) => <div key={bar.label} className="mb-4 last:mb-0"><div className="mb-1 flex justify-between gap-2 text-body-sm"><span>{bar.label}</span><strong>{money(bar.value)}</strong></div><div className="h-3 overflow-hidden rounded-full bg-surface"><div className={`h-full rounded-full ${bar.className}`} style={{ width: `${(bar.value / maxBar) * 100}%` }} /></div></div>)}
          </div>
          <div className="min-w-0 rounded-xl border border-border p-3 sm:p-4"><h3 className="break-words font-heading text-body font-semibold text-petrol-700">Despesas por categoria</h3>
            {[["Combustível", data.fuelTotal, Fuel], ["Manutenção", data.maintenanceTotal, Receipt], ["Serviços e despesas", data.serviceTotal, Receipt], ["Financiamento", data.financingTotal, CarFront], ["Despesas gerais", data.general, CalendarDays]].map(([label, value, Icon]) => <div key={label} className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-0"><span className="flex items-center gap-2 text-body-sm text-muted-foreground"><Icon className="h-4 w-4" />{label}</span><strong className="text-body-sm text-petrol-700">{money(value)}</strong></div>)}
          </div>
        </div>
        <p className="text-caption text-muted-foreground">Receitas e despesas mostram valores realizados; a previsão é exibida separadamente e não entra no caixa recebido. “Saldo + previsão” é uma estimativa simples, não uma garantia de saldo bancário. Para evitar duplicidade, despesas gerais vinculadas a veículo não são somadas às fontes específicas. Registre combustível, manutenção, serviços e parcelas nos respectivos módulos. A previsão por aluno é agregada por vencimento e não exige selecionar cada aluno.</p>
      </>}
    </section>
  );
}

function PacotesEContratacoes() {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [periodStart, setPeriodStart] = useState(`${currentMonth}-01`);
  const [periodEnd, setPeriodEnd] = useState(now.toISOString().slice(0, 10));
  const { items: alunos } = useEntityCollection("Aluno", { sort: "name", limit: 500, cursorPagination: true });
  const { items: pacotes } = useEntityCollection("PacoteAulas", { sort: "nome", limit: 500, cursorPagination: true });
  const { items: contratacoesRelatorio, loading: loadingContratacoesRelatorio, error: errorContratacoesRelatorio, reload: reloadContratacoes } = useEntityCollection("ContratacaoAluno", { sort: "-dataContratacao", limit: 500, cursorPagination: true });
  useEffect(() => {
    const refresh = () => reloadContratacoes();
    window.addEventListener("atlas:ContratacaoAluno-alterados", refresh);
    return () => window.removeEventListener("atlas:ContratacaoAluno-alterados", refresh);
  }, [reloadContratacoes]);
  const { items: contratos } = useEntityCollection("ContratoAluno", { sort: "-data_contratacao", limit: 500, cursorPagination: true });
  const [contratoAcao, setContratoAcao] = useState({ id: null, carregando: false, erro: "" });
  const abrirContratoDaContratacao = async (contratacao) => {
    setContratoAcao({ id: contratacao.id, carregando: true, erro: "" });
    try {
      const { contrato } = await garantirContrato(contratacao.id);
      const { url } = await urlContrato(contrato);
      window.open(url, "_blank", "noopener");
      setContratoAcao({ id: null, carregando: false, erro: "" });
    } catch (err) {
      setContratoAcao({ id: contratacao.id, carregando: false, erro: err?.message || "Não foi possível gerar o contrato." });
    }
  };
  const contratacoesPeriodo = useMemo(() => contratacoesRelatorio.filter((r) =>
    r.status !== "cancelada" &&
    typeof r.dataContratacao === "string" &&
    r.dataContratacao >= periodStart &&
    r.dataContratacao <= periodEnd
  ), [contratacoesRelatorio, periodStart, periodEnd]);
  const resumoDescontos = useMemo(() => {
    const validas = contratacoesPeriodo.filter((r) => Number(r.valorReferencia) > 0 && Number.isFinite(Number(r.valorContratado)));
    const descontos = validas.map((r) => ({ ...r, referencia: Number(r.valorReferencia), negociado: Number(r.valorContratado) }))
      .map((r) => ({ ...r, diferenca: r.referencia - r.negociado, percentual: (r.referencia - r.negociado) / r.referencia * 100 }));
    const comDesconto = descontos.filter((r) => r.diferenca > 0);
    const comAcrescimo = descontos.filter((r) => r.diferenca < 0);
    const totalDescontos = comDesconto.reduce((s, r) => s + r.diferenca, 0);
    const totalAcrescimos = comAcrescimo.reduce((s, r) => s + Math.abs(r.diferenca), 0);
    const mediaPercentual = comDesconto.length ? comDesconto.reduce((s, r) => s + r.percentual, 0) / comDesconto.length : 0;
    const alunosComDesconto = new Set(comDesconto.map((r) => r.alunoId).filter(Boolean)).size;
    const porPacote = new Map();
    for (const r of comDesconto) {
      const nome = r.descricao || pacotes.find((p) => p.id === r.pacoteId)?.nome || (r.tipoContratacao === "avulsa" ? "Aula avulsa" : "Personalizada");
      const atual = porPacote.get(nome) || { nome, total: 0, quantidade: 0 };
      atual.total += r.diferenca;
      atual.quantidade += 1;
      porPacote.set(nome, atual);
    }
    return { totalDescontos, totalAcrescimos, mediaPercentual, alunosComDesconto, quantidadeDescontos: comDesconto.length, quantidadeAcrescimos: comAcrescimo.length, saldoNegociacao: totalAcrescimos - totalDescontos, porPacote: [...porPacote.values()].sort((a, b) => b.total - a.total) };
  }, [contratacoesPeriodo, pacotes]);
  const contratacaoFields = [
    { key: "alunoId", label: "Aluno", type: "select", options: alunos.map((a) => ({ value: a.id, label: a.name })), required: true, full: true },
    { key: "tipoContratacao", label: "Tipo", type: "select", options: [{ value: "pacote", label: "Pacote" }, { value: "avulsa", label: "Aula avulsa" }, { value: "personalizada", label: "Quantidade personalizada" }], required: true },
    { key: "pacoteId", label: "Modelo de pacote (opcional)", type: "select", options: [{ value: "", label: "Sem modelo / avulsa" }, ...pacotes.filter((p) => p.status !== "inativo").map((p) => ({ value: p.id, label: p.nome + " — " + p.quantidadeAulas + " aulas" }))] },
    { key: "descricao", label: "Descrição da contratação", placeholder: "Pacote negociado, aula avulsa..." },
    { key: "quantidadeAulas", label: "Quantidade de aulas", type: "number", required: true, placeholder: "10" },
    { key: "valorReferencia", label: "Preço de referência na contratação (R$)", type: "number", required: true, placeholder: "1000.00" },
    { key: "valorContratado", label: "Preço final negociado (R$)", type: "number", required: true, placeholder: "900.00" },
    { key: "dataContratacao", label: "Data da contratação", type: "date", required: true },
    { key: "validadeAte", label: "Validade até (opcional)", type: "date" },
    { key: "status", label: "Status", type: "select", options: [{ value: "ativa", label: "Ativa" }, { value: "concluida", label: "Concluída" }, { value: "cancelada", label: "Cancelada" }] },
    { key: "observacoes", label: "Condições negociadas", type: "textarea", full: true },
  ];
  const contratacaoColumns = [
    { key: "alunoId", className: "min-w-[150px] flex-1", render: (v, r) => <div><p className="font-medium text-petrol-700">{alunos.find((a) => a.id === v)?.name || r.alunoNome || "Aluno"}</p><p className="text-caption text-muted-foreground">{r.descricao || (r.tipoContratacao === "avulsa" ? "Aula avulsa" : r.tipoContratacao === "pacote" ? "Pacote" : "Personalizada")} · {Number(r.quantidadeAulas) || 0} aulas</p><button type="button" onClick={() => abrirContratoDaContratacao(r)} disabled={contratoAcao.id === r.id && contratoAcao.carregando} className="mt-1 inline-flex min-h-8 items-center gap-1 rounded-md text-caption font-medium text-primary underline-offset-2 transition-colors hover:underline focus-ring disabled:opacity-50">{contratoAcao.id === r.id && contratoAcao.carregando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}{contratos.some((c) => c.contratacao_id === r.id) ? "Ver contrato" : "Gerar contrato"}</button>{contratoAcao.id === r.id && !contratoAcao.carregando && contratoAcao.erro && <p role="alert" className="mt-1 text-caption text-destructive">{contratoAcao.erro}</p>}</div> },
    { key: "valorContratado", className: "min-w-[130px]", render: (v, r) => {
      const referencia = Number(r.valorReferencia) || 0;
      const negociado = Number(v) || 0;
      const diferenca = referencia - negociado;
      const percentual = referencia > 0 ? Math.abs(diferenca) / referencia * 100 : null;
      const label = referencia <= 0 ? "Sem referência" : diferenca > 0 ? `Desconto ${percentual.toFixed(1)}%` : diferenca < 0 ? `Acréscimo ${percentual.toFixed(1)}%` : "Preço de tabela";
      return <div><span className="font-medium">{fmt(v)}</span><p className={`text-caption ${diferenca > 0 ? "text-success-700" : diferenca < 0 ? "text-warning" : "text-muted-foreground"}`}>{label}{referencia > 0 && diferenca !== 0 ? ` · ${fmt(Math.abs(diferenca))}` : ""}</p></div>;
    } },
    { key: "dataContratacao", className: "min-w-[100px]", render: (v) => <span className="text-body-sm text-muted-foreground">{fmtDate(v)}</span> },
    { key: "status", className: "min-w-[90px]", render: (v) => <Pill tone={v === "ativa" ? "success" : v === "cancelada" ? "danger" : "neutral"}>{v || "ativa"}</Pill> },
  ];
  return <>
    <section className="min-w-0 space-y-5 rounded-2xl border border-border bg-card p-3 sm:p-5 lg:p-6">
      <div className="flex min-w-0 flex-col gap-4 2xl:flex-row 2xl:items-end 2xl:justify-between">
        <div>
          <p className="text-overline font-medium uppercase tracking-[0.18em] text-petrol-700/70">Análise comercial</p>
          <h2 className="mt-1 font-heading text-h3 font-semibold text-petrol-700">Relatório de descontos e acréscimos</h2>
          <p className="mt-1 text-body-sm text-muted-foreground">Considera a data da contratação e o preço de referência salvo nela. Contratações canceladas são excluídas.</p>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 2xl:w-[360px]">
          <label className="text-caption text-muted-foreground">De<input type="date" value={periodStart} max={periodEnd || undefined} onChange={(e) => setPeriodStart(e.target.value)} className="mt-1 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground" /></label>
          <label className="text-caption text-muted-foreground">Até<input type="date" value={periodEnd} min={periodStart || undefined} onChange={(e) => setPeriodEnd(e.target.value)} className="mt-1 flex h-10 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground" /></label>
        </div>
      </div>
      {loadingContratacoesRelatorio ? <p role="status" className="py-6 text-center text-body-sm text-muted-foreground">Carregando contratações...</p> : errorContratacoesRelatorio ? <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-body-sm text-destructive">Não foi possível carregar o relatório. Tente atualizar a página.</p> : <>
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <AtlasStat label="Descontos concedidos" value={fmt(resumoDescontos.totalDescontos)} icon={TrendingDown} tone="warning" hint={`${resumoDescontos.quantidadeDescontos} contratações com desconto`} />
          <AtlasStat label="Desconto médio" value={`${resumoDescontos.mediaPercentual.toLocaleString("pt-BR", { maximumFractionDigits: 1, minimumFractionDigits: 1 })}%`} icon={Receipt} hint="Média percentual das contratações com desconto" />
          <AtlasStat label="Alunos com desconto" value={resumoDescontos.alunosComDesconto} icon={Wallet} hint="Alunos distintos no período" />
          <AtlasStat label="Acréscimos concedidos" value={fmt(resumoDescontos.totalAcrescimos)} icon={TrendingUp} tone="success" hint={`${resumoDescontos.quantidadeAcrescimos} contratações acima da referência`} />
        </div>
        <div className="min-w-0 rounded-xl border border-border p-3 sm:p-4">
          <div className="flex min-w-0 flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
            <h3 className="font-heading text-body font-semibold text-petrol-700">Comparativo entre descontos e acréscimos</h3>
            <Pill tone={resumoDescontos.saldoNegociacao >= 0 ? "success" : "warning"}>{resumoDescontos.saldoNegociacao >= 0 ? "Acréscimos compensam parte dos descontos" : "Descontos superam os acréscimos"}</Pill>
          </div>
          <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3">
            <div><p className="text-caption text-muted-foreground">Total de descontos</p><p className="font-heading text-h5 font-semibold text-warning">{fmt(resumoDescontos.totalDescontos)}</p></div>
            <div><p className="text-caption text-muted-foreground">Total de acréscimos</p><p className="font-heading text-h5 font-semibold text-success-700">{fmt(resumoDescontos.totalAcrescimos)}</p></div>
            <div><p className="text-caption text-muted-foreground">Acréscimos menos descontos</p><p className="font-heading text-h5 font-semibold text-petrol-700">{fmt(resumoDescontos.saldoNegociacao)}</p></div>
          </div>
        </div>
        <div className="min-w-0 rounded-xl border border-border p-3 sm:p-4">
          <h3 className="break-words font-heading text-body font-semibold text-petrol-700">Pacotes com maior volume de descontos</h3>
          {resumoDescontos.porPacote.length === 0 ? <p className="py-5 text-body-sm text-muted-foreground">Não há descontos com preço de referência válido neste período.</p> : <div className="mt-2 divide-y divide-border">{resumoDescontos.porPacote.map((item) => <div key={item.nome} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="font-medium text-petrol-700">{item.nome}</p><p className="text-caption text-muted-foreground">{item.quantidade} contratação(ões) com desconto</p></div><strong className="text-warning">{fmt(item.total)}</strong></div>)}</div>}
        </div>
      </>}
    </section>
    <p className="rounded-xl border border-border bg-surface/50 p-3 text-caption text-muted-foreground">Os modelos de pacote, preços de tabela e formas de pagamento agora ficam em <strong>Cadastros</strong>.</p>
    <EntityCrud entityName="ContratacaoAluno" title="Contratações dos alunos" eyebrow="Histórico legado — somente leitura" description="Contratações registradas antes das matrículas, mantidas como histórico para o relatório de descontos. Novas contratações são registradas como matrículas, cada uma com número próprio. O caixa só considera pagamentos registrados em Recebimentos de Alunos." readOnly fields={contratacaoFields} columns={contratacaoColumns} sort="-dataContratacao"
      onAfterSave={(_payload, editing, savedRecord) => {
        if (editing || !savedRecord?.id) return;
        // Geração automática e idempotente do contrato digital ao concluir a
        // contratação. Falhas ficam visíveis em Contratos > "Contratações sem
        // contrato" para gerar em uma segunda tentativa.
        garantirContrato(savedRecord.id)
          .then(({ contrato }) => anexarPdfContrato(contrato))
          .catch(() => {});
      }}
      onFieldChange={(key, value) => {
      if (key === "pacoteId") {
        const pacote = pacotes.find((p) => p.id === value);
        return pacote ? { quantidadeAulas: pacote.quantidadeAulas, descricao: pacote.nome, valorReferencia: pacote.valorReferencia ?? "" } : {};
      }
      return {};
    }} stats={(items) => {
      const now = new Date();
      const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      const mes = items.filter((r) => (r.dataContratacao || "").startsWith(prefix) && r.status !== "cancelada");
      const desconto = mes.reduce((sum, r) => sum + Math.max(0, (Number(r.valorReferencia) || 0) - (Number(r.valorContratado) || 0)), 0);
      const acrescimo = mes.reduce((sum, r) => sum + Math.max(0, (Number(r.valorContratado) || 0) - (Number(r.valorReferencia) || 0)), 0);
      const referencia = mes.reduce((sum, r) => sum + (Number(r.valorReferencia) || 0), 0);
      return [
        { label: "Descontos do mês", value: fmt(desconto), hint: referencia > 0 ? `${(desconto / referencia * 100).toFixed(1)}% sobre referências` : "Sem preço de referência" },
        { label: "Acréscimos do mês", value: fmt(acrescimo), hint: "Vendas acima do preço de referência" },
      ];
    }} />
  </>;
}

function RecebimentosAlunos({ veiculos }) {
  const { items: alunos } = useEntityCollection("Aluno", { sort: "name", limit: 500, cursorPagination: true });
  const { items: aulas } = useEntityCollection("Aula", { sort: "-date", limit: 500, cursorPagination: true });
  const { items: matriculas } = useEntityCollection("Matricula", { sort: "-dataMatricula", limit: 500, cursorPagination: true });
  const { items: formasPagamento } = useEntityCollection("FormaPagamento", { sort: "ordem" });
  const alunoOptions = alunos.map((aluno) => ({ value: aluno.id, label: aluno.name }));
  const vehicleOptions = [{ value: "", label: "Não atribuir a veículo" }, ...veiculos.map((v) => ({ value: v.id, label: `${v.model}${v.plate ? ` — ${v.plate}` : ""}` }))];
  const lessonOptions = (form = {}) => [{ value: "", label: "Sem aula específica / pacote" }, ...aulas.filter((aula) => !form.alunoId || aula.alunoId === form.alunoId).map((aula) => ({ value: aula.id, label: `${aula.date || "Sem data"} · ${aula.time || "--:--"} · ${aula.studentName || "Aluno"}` }))];
  const matriculaOptions = (form = {}) => [
    { value: "", label: "Sem matrícula vinculada" },
    ...matriculas
      .filter((m) => m.status !== "CANCELADA" && (!form.alunoId || m.alunoId === form.alunoId))
      .map((m) => ({ value: m.id, label: `${m.numeroMatricula} — ${m.pacoteNome || "pacote não identificado"}` })),
  ];
  const receiptFields = [
    { key: "alunoId", label: "Aluno", type: "select", options: alunoOptions, required: true, full: true },
    { key: "matriculaId", label: "Matrícula (opcional)", type: "select", options: matriculaOptions, full: true },
    { key: "aulaId", label: "Aula relacionada (opcional)", type: "select", options: lessonOptions, full: true },
    { key: "data", label: "Data do recebimento", type: "date", required: true },
    { key: "valor", label: "Valor recebido (R$)", type: "number", required: true, placeholder: "100.00" },
    { key: "formaPagamento", label: "Forma de pagamento", type: "select", options: formaPagamentoOptions(formasPagamento) },
    { key: "veiculoId", label: "Veículo relacionado (opcional)", type: "select", options: vehicleOptions, full: true },
    { key: "status", label: "Status", type: "select", options: [{ value: "pago", label: "Recebido" }, { value: "pendente", label: "A receber" }] },
    { key: "referencia", label: "Referência", placeholder: "Pacote de 10 aulas, aula avulsa..." },
    { key: "observacoes", label: "Observações", type: "textarea", full: true },
  ];
  // A primeira coluna é sempre a descritiva (mesma convenção das outras tabelas do Atlas),
  // para o bloco de texto ocupar a faixa larga e as colunas curtas ficarem alinhadas.
  const receiptColumns = [
    { key: "alunoId", className: "min-w-[160px] flex-1", render: (v, r) => <div><p className="font-medium leading-snug text-petrol-700">{alunos.find((aluno) => aluno.id === v)?.name || "Aluno não encontrado"}</p><p className="text-caption leading-snug text-muted-foreground">{r.referencia || "Recebimento de aluno"}</p><p className="text-caption leading-snug text-muted-foreground">{r.matriculaId ? (matriculas.find((m) => m.id === r.matriculaId)?.numeroMatricula || "Matrícula vinculada") : "Sem matrícula vinculada"}</p><p className="text-caption leading-snug text-muted-foreground">{r.aulaId ? (() => { const aula = aulas.find((item) => item.id === r.aulaId); return aula ? `Aula: ${aula.date || "sem data"} às ${aula.time || "--:--"}` : "Aula vinculada (registro não encontrado)"; })() : "Sem aula específica / pacote"}</p><p className="text-caption leading-snug text-muted-foreground">{veiculos.find((vehicle) => vehicle.id === r.veiculoId)?.model || "Sem veículo vinculado"}</p></div> },
    { key: "data", className: "min-w-[95px]", render: (v) => <span className="text-body-sm text-muted-foreground">{fmtDate(v)}</span> },
    { key: "formaPagamento", className: "min-w-[100px]", render: (v) => <span className="text-body-sm text-muted-foreground">{formaPagamentoLabel(v, formasPagamento)}</span> },
    { key: "valor", className: "min-w-[110px]", render: (v) => <span className="font-medium text-petrol-700">{fmt(v)}</span> },
    { key: "status", className: "min-w-[90px]", render: (v) => <Pill tone={v === "pago" ? "success" : "warning"}>{v === "pago" ? "Recebido" : "A receber"}</Pill> },
  ];
  // Recebimentos idênticos entram uma única vez nos cartões; a lista continua
  // exibindo todos os registros, inclusive duplicatas antigas para revisão.
  const receiptStats = (items) => {
    const unicos = dedupeRecebimentos(items);
    return [
      { label: "Recebido", value: fmt(unicos.filter((r) => r.status === "pago").reduce((s, r) => s + (Number(r.valor) || 0), 0)), icon: TrendingUp, tone: "success" },
      { label: "A receber", value: fmt(unicos.filter((r) => r.status === "pendente").reduce((s, r) => s + (Number(r.valor) || 0), 0)), icon: Wallet, tone: "warning" },
    ];
  };
  // A gravação passa pela função de backend, que valida duplicidade também em
  // chamadas diretas — o formulário não é a única porta de entrada.
  const salvarRecebimento = async (payload, editing) => {
    try {
      const response = await base44.functions.invoke("registerRecebimentoAluno", { ...payload, id: editing?.id });
      return response?.data?.recebimento;
    } catch (err) {
      const mensagem = err?.response?.data?.error || err?.data?.error || err?.message;
      throw new Error(mensagem || "Não foi possível salvar o recebimento.");
    }
  };
  return <EntityCrud entityName="RecebimentoAluno" title="Recebimentos de Alunos" eyebrow="Entradas financeiras" description="Registre cada pagamento individualmente. Ao escolher uma aula, o aluno e o veículo são preenchidos automaticamente; confira antes de salvar. Esses recebimentos alimentam o dashboard; não lance o mesmo pagamento novamente como receita geral." addLabel="Registrar recebimento" fields={receiptFields} columns={receiptColumns} stats={receiptStats} sort="-data" onFieldChange={(key, value, currentForm) => {
    if (key === "alunoId") return { aulaId: "", matriculaId: "", alunoNome: alunos.find((item) => item.id === value)?.name || "" };
    if (key === "matriculaId") {
      const matricula = matriculas.find((m) => m.id === value);
      if (!matricula) return {};
      return { alunoId: matricula.alunoId || "", alunoNome: matricula.alunoNome || alunos.find((a) => a.id === matricula.alunoId)?.name || "" };
    }
    if (key === "aulaId") {
      const aula = aulas.find((item) => item.id === value);
      return aula ? { alunoId: aula.alunoId || "", matriculaId: aula.matriculaId || currentForm.matriculaId || "", veiculoId: aula.veiculoId || currentForm.veiculoId || "", alunoNome: aula.studentName || "" } : {};
    }
    return {};
  }} saveRecord={salvarRecebimento} onAfterSave={() => window.dispatchEvent(new Event("atlas:recebimentos-alunos-alterados"))} onAfterDelete={() => window.dispatchEvent(new Event("atlas:recebimentos-alunos-alterados"))} />;
}

function PrevisaoRecebimentos() {
  const { items: alunos } = useEntityCollection("Aluno", { sort: "name", limit: 500, cursorPagination: true });
  const { items: matriculas } = useEntityCollection("Matricula", { sort: "-dataMatricula", limit: 500, cursorPagination: true });
  const { items: previsoes, loading: loadingPrevisoes, error: errorPrevisoes, create: criarPrevisao, reload: reloadPrevisoes } = useEntityCollection("PrevisaoRecebimento", { sort: "dataVencimento", limit: 500, cursorPagination: true });
  const { items: recebimentos } = useEntityCollection("RecebimentoAluno", { sort: "-data", limit: 500, cursorPagination: true });
  const [importarMatriculaId, setImportarMatriculaId] = useState("");
  const [importarVencimento, setImportarVencimento] = useState("");
  const [importando, setImportando] = useState(false);
  const [importarErro, setImportarErro] = useState("");
  const [importarSucesso, setImportarSucesso] = useState("");
  const hoje = new Date().toISOString().slice(0, 10);
  const money = (value) => Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const abertas = previsoes.filter((p) => p.status === "pendente");
  const atrasadas = abertas.filter((p) => p.dataVencimento && p.dataVencimento < hoje);
  const mesAtual = hoje.slice(0, 7);
  const venceNoMes = abertas.filter((p) => (p.dataVencimento || "").startsWith(mesAtual));
  const limite = new Date(); limite.setDate(limite.getDate() + 90);
  const limite90 = limite.toISOString().slice(0, 10);
  const proximos = abertas.filter((p) => p.dataVencimento >= hoje && p.dataVencimento <= limite90);
  const alunoOptions = alunos.map((a) => ({ value: a.id, label: a.name }));
  const matriculaOptions = (form = {}) => [
    { value: "", label: "Sem matrícula vinculada" },
    ...matriculas
      .filter((m) => m.status !== "CANCELADA" && (!form.alunoId || m.alunoId === form.alunoId))
      .map((m) => ({ value: m.id, label: `${m.numeroMatricula} — ${m.pacoteNome || "pacote não identificado"}` })),
  ];
  const recebimentosUnicos = dedupeRecebimentos(recebimentos);
  // Saldo em aberto por matrícula: contratado menos recibos pagos e previsões
  // pendentes já vinculadas à própria matrícula.
  const saldosEmAberto = matriculas
    .filter((m) => m.status !== "CANCELADA")
    .map((m) => {
      const pago = recebimentosUnicos.filter((r) => r.matriculaId === m.id && r.status === "pago").reduce((sum, r) => sum + (Number(r.valor) || 0), 0);
      const previstoPendente = previsoes.filter((p) => p.matriculaId === m.id && p.status === "pendente").reduce((sum, p) => sum + (Number(p.valor) || 0), 0);
      return { ...m, saldoCalculado: Math.max(0, (Number(m.valorContratado) || 0) - pago - previstoPendente) };
    })
    .filter((m) => m.saldoCalculado > 0);
  const saldosSemPrevisao = saldosEmAberto.reduce((sum, m) => sum + m.saldoCalculado, 0);
  const importarSaldo = async () => {
    const matricula = matriculas.find((m) => m.id === importarMatriculaId);
    if (!matricula) { setImportarErro("Selecione uma matrícula com saldo em aberto."); return; }
    if (!importarVencimento) { setImportarErro("Informe a data de vencimento combinada."); return; }
    const saldo = saldosEmAberto.find((m) => m.id === matricula.id)?.saldoCalculado || 0;
    if (saldo <= 0) { setImportarErro("Esta matrícula não possui saldo em aberto."); return; }
    setImportando(true); setImportarErro(""); setImportarSucesso("");
    try {
      await criarPrevisao({ alunoId: matricula.alunoId, matriculaId: matricula.id, alunoNome: matricula.alunoNome || "", descricao: `Saldo em aberto da matrícula ${matricula.numeroMatricula}`, valor: saldo, dataVencimento: importarVencimento, status: "pendente", observacoes: "Valor calculado a partir do valor contratado menos os recibos e previsões já vinculadas à matrícula. Confirme se corresponde ao acordo de pagamento." });
      await reloadPrevisoes();
      setImportarSucesso(`Saldo de ${money(saldo)} da matrícula ${matricula.numeroMatricula} adicionado à previsão. Confira se o valor e o vencimento correspondem ao combinado.`);
      setImportarMatriculaId(""); setImportarVencimento("");
    } catch (error) { setImportarErro(error?.message || "Não foi possível importar o saldo. Tente novamente."); }
    finally { setImportando(false); }
  };
  const fields = [
    { key: "alunoId", label: "Aluno", type: "select", options: alunoOptions, required: true, full: true },
    { key: "matriculaId", label: "Matrícula (opcional)", type: "select", options: matriculaOptions, full: true },
    { key: "descricao", label: "Descrição / referência", placeholder: "Parcela 1 do pacote de aulas" },
    { key: "dataVencimento", label: "Data de vencimento", type: "date", required: true },
    { key: "valor", label: "Valor previsto (R$)", type: "number", required: true, placeholder: "300.00" },
    { key: "numeroParcela", label: "Número da parcela", type: "number", placeholder: "1" },
    { key: "totalParcelas", label: "Total de parcelas", type: "number", placeholder: "3" },
    { key: "status", label: "Situação", type: "select", options: [{ value: "pendente", label: "Pendente" }, { value: "pago", label: "Pago" }, { value: "cancelado", label: "Cancelado" }] },
    { key: "dataPagamento", label: "Data em que pagou (opcional)", type: "date" },
    { key: "observacoes", label: "Observações", type: "textarea", full: true },
  ];
  const columns = [
    { key: "dataVencimento", className: "min-w-[100px]", render: (v) => <span className="text-body-sm">{fmtDate(v)}</span> },
    { key: "alunoId", className: "min-w-[150px] flex-1", render: (v, r) => <div><p className="font-medium text-petrol-700">{alunos.find((a) => a.id === v)?.name || r.alunoNome || "Aluno"}</p><p className="text-caption text-muted-foreground">{r.descricao || (r.numeroParcela ? `Parcela ${r.numeroParcela}/${r.totalParcelas || "—"}` : "Previsão de recebimento")}</p></div> },
    { key: "valor", className: "min-w-[110px]", render: (v) => <span className="font-medium text-petrol-700">{money(v)}</span> },
    { key: "status", className: "min-w-[110px]", render: (v, r) => { const atrasada = v === "pendente" && r.dataVencimento < hoje; return <Pill tone={v === "pago" ? "success" : v === "cancelado" ? "neutral" : atrasada ? "danger" : "warning"}>{v === "pago" ? "Pago" : v === "cancelado" ? "Cancelado" : atrasada ? "Atrasado" : "Pendente"}</Pill>; } },
  ];
  const onFieldChange = (key, value) => {
    if (key === "alunoId") return { matriculaId: "", alunoNome: alunos.find((a) => a.id === value)?.name || "" };
    if (key === "matriculaId") {
      const matricula = matriculas.find((m) => m.id === value);
      return matricula
        ? { alunoId: matricula.alunoId || "", alunoNome: matricula.alunoNome || alunos.find((a) => a.id === matricula.alunoId)?.name || "" }
        : {};
    }
    return {};
  };
  return <section className="min-w-0 space-y-5 rounded-2xl border border-border bg-card p-3 sm:p-5 lg:p-6">
    <div><p className="text-overline font-medium uppercase tracking-[0.18em] text-petrol-700/70">Planejamento financeiro</p><h2 className="mt-1 font-heading text-h3 font-semibold text-petrol-700">Previsão de recebimentos</h2><p className="mt-1 text-body-sm text-muted-foreground">Cadastre vencimentos futuros por aluno e acompanhe o que está previsto, pago ou atrasado. As previsões ficam separadas do caixa realizado para não duplicar receitas.</p></div>
    <div className="min-w-0 rounded-xl border border-border bg-surface/50 p-3 space-y-3 sm:p-4">
      <div><h3 className="font-heading text-body font-semibold text-petrol-700">Aproveitar saldo pendente do aluno</h3><p className="mt-1 text-body-sm text-muted-foreground">Importa o saldo calculado no cadastro para uma previsão com vencimento informado por você. Não altera o histórico de pagamentos.</p></div>
      <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_180px_auto] lg:items-end">
        <label className="block text-caption font-medium text-muted-foreground">Matrícula com saldo em aberto<select className="mt-1 flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground" value={importarMatriculaId} onChange={(e) => { setImportarMatriculaId(e.target.value); setImportarErro(""); setImportarSucesso(""); }}><option value="">Selecione uma matrícula</option>{saldosEmAberto.map((m) => <option key={m.id} value={m.id}>{m.alunoNome || "Aluno"} · {m.numeroMatricula} — {money(m.saldoCalculado)}</option>)}</select></label>
        <label className="block text-caption font-medium text-muted-foreground">Data de vencimento<input type="date" className="mt-1 flex h-11 w-full rounded-lg border border-input bg-card px-3 text-body-sm text-foreground" value={importarVencimento} onChange={(e) => setImportarVencimento(e.target.value)} /></label>
        <button type="button" onClick={importarSaldo} disabled={importando || !importarMatriculaId || !importarVencimento} className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{importando ? "Importando..." : "Criar previsão"}</button>
      </div>
      {importarErro && <p role="alert" className="text-body-sm text-destructive">{importarErro}</p>}{importarSucesso && <p role="status" className="text-body-sm text-success-700">{importarSucesso}</p>}
      {saldosEmAberto.length === 0 && <p className="text-caption text-muted-foreground">Não há matrículas com saldo em aberto, ou todos os saldos já possuem previsão pendente.</p>}
    </div>
    {loadingPrevisoes && <p role="status" className="text-body-sm text-muted-foreground">Carregando previsões de recebimento...</p>}{errorPrevisoes && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-body-sm text-destructive">Não foi possível carregar as previsões. Os valores desta seção podem estar incompletos; atualize a página ou verifique as permissões.</p>}
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <AtlasStat label="Vencimentos deste mês" value={money(venceNoMes.reduce((s, p) => s + (Number(p.valor) || 0), 0))} icon={CalendarDays} tone="neutral" hint={`${venceNoMes.length} cobrança(s) pendente(s)`} />
      <AtlasStat label="Em atraso" value={money(atrasadas.reduce((s, p) => s + (Number(p.valor) || 0), 0))} icon={Wallet} tone={atrasadas.length ? "warning" : "success"} hint={`${atrasadas.length} cobrança(s) vencida(s)`} />
      <AtlasStat label="Próximos 90 dias" value={money(proximos.reduce((s, p) => s + (Number(p.valor) || 0), 0))} icon={TrendingUp} tone="success" hint="Previsão, não dinheiro recebido" />
      <AtlasStat label="Total pendente" value={money(abertas.reduce((s, p) => s + (Number(p.valor) || 0), 0) + saldosSemPrevisao)} icon={Wallet} tone="neutral" hint={`${money(saldosSemPrevisao)} de saldo de matrículas ainda sem vencimento informado`} />
      </div>
      {saldosEmAberto.length > 0 && <div className="rounded-xl border border-warning/30 bg-warning/5 p-3"><p className="text-body-sm font-medium text-foreground">Há {saldosEmAberto.length} matrícula(s) com saldo em aberto, totalizando {money(saldosSemPrevisao)}, ainda sem vencimento financeiro definido.</p><p className="mt-1 text-caption text-muted-foreground">Informe o vencimento combinado acima para transformar cada saldo em uma previsão datada. Esses valores não são tratados como dinheiro recebido.</p></div>}
    <EntityCrud entityName="PrevisaoRecebimento" title="Previsões de recebimento" eyebrow="Contas a receber futuras" description="Informe o vencimento combinado com o aluno. Ao registrar o pagamento, registre também o recebimento na seção Recebimentos de Alunos; esta previsão não cria entrada de caixa automaticamente." addLabel="Nova previsão" fields={fields} columns={columns} sort="dataVencimento" onFieldChange={onFieldChange} />
  </section>;
}

export default function Financeiro() {
  const { items: veiculos } = useEntityCollection("Veiculo", { sort: "model" });
  const { items: recebimentosResumo, reload: reloadRecebimentosResumo } = useEntityCollection("RecebimentoAluno", { sort: "-data", limit: 500, cursorPagination: true });
  useEffect(() => {
    const refresh = () => reloadRecebimentosResumo();
    window.addEventListener("atlas:recebimentos-alunos-alterados", refresh);
    return () => window.removeEventListener("atlas:recebimentos-alunos-alterados", refresh);
  }, [reloadRecebimentosResumo]);
  // Recebimentos idênticos entram uma única vez no resumo financeiro.
  const recebimentosConsolidados = useMemo(() => dedupeRecebimentos(recebimentosResumo), [recebimentosResumo]);
  const resumoFinanceiro = (items) => stats(items, recebimentosConsolidados);
  const financeFields = fields.map((field) => field.key === "veiculoId"
    ? { ...field, options: [{ value: "", label: "Geral / sem veículo" }, ...veiculos.map((v) => ({ value: v.id, label: `${v.model}${v.plate ? ` — ${v.plate}` : ""}` }))] }
    : field);
  return (
    <div className="min-w-0 space-y-8 pb-6">
      <FinanceDashboard veiculos={veiculos} />
      <PrevisaoRecebimentos />
      <RecebimentosAlunos veiculos={veiculos} />
      <PacotesEContratacoes />
      <EntityCrud
      entityName="Lancamento"
      title="Financeiro"
      eyebrow="Lançamentos"
      description="Registre receitas e despesas. Não substitui uma contabilidade formal."
      addLabel="Novo lançamento"
      fields={financeFields}
      columns={columns}
      stats={resumoFinanceiro}
      sort="-date"
      />
    </div>
  );
}