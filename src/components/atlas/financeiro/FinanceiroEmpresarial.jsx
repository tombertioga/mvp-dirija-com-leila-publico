import { useMemo, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { useEntityCollection } from "@/hooks/useEntityCollection";
import { calcularFinanceiro, moeda } from "@/lib/financeiroEmpresarial";
import { AtlasSectionHeader } from "../atlasPrimitives";
import { usePremissasFinanceiras } from "./usePremissasFinanceiras";
import KpisFinanceiros from "./KpisFinanceiros";
import GraficosFinanceiros from "./GraficosFinanceiros";
import DreTabela from "./DreTabela";
import FluxoCaixaPanel from "./FluxoCaixaPanel";
import ContasPanel from "./ContasPanel";
import MetasPanel from "./MetasPanel";
import PremissasPanel from "./PremissasPanel";

const hoje = new Date();
const MES_ATUAL = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}`;

const ABAS = [
  { key: "visao", label: "Visão geral" },
  { key: "dre", label: "DRE" },
  { key: "caixa", label: "Fluxo de caixa" },
  { key: "contas", label: "Contas a pagar e receber" },
  { key: "metas", label: "Metas" },
  { key: "premissas", label: "Premissas" },
];

function exportarCsv(calculo) {
  const linhas = [
    ["Gestão financeira — Dirija com Leila", calculo.label],
    [],
    ["Indicador", "Valor"],
    ["Contratos vendidos", calculo.contratos.quantidade],
    ["Valor contratado", calculo.contratos.valor],
    ["Aulas contratadas", calculo.contratos.aulasContratadas],
    ["Aulas realizadas", calculo.aulas.realizadas],
    ["Receita reconhecida", calculo.receitaReconhecida],
    ["Dinheiro recebido", calculo.dinheiroRecebido],
    ["Dinheiro pago", calculo.dinheiroPago],
    ["Saldo do mês", calculo.saldoPeriodo],
    ["Ticket médio ponderado", calculo.indicadores.ticketMedio],
    [],
    ["DRE", "Valor"],
    ...calculo.dre.map((linha) => [linha.label, linha.valor]),
    [],
    ["Metas", "Meta", "Realizado"],
    ...calculo.metas.map((meta) => [meta.label, meta.meta, meta.realizado]),
  ];
  const texto = linhas
    .map((linha) => linha.map((celula) => `"${String(celula ?? "").replace(/"/g, '""')}"`).join(";"))
    .join("\n");
  const blob = new Blob([`\ufeff${texto}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `gestao-financeira-${calculo.mes}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function FinanceiroEmpresarial() {
  const [mes, setMes] = useState(MES_ATUAL);
  const [aba, setAba] = useState("visao");

  const contratos = useEntityCollection("ContratoAluno", { sort: "-created_date", limit: 500, cursorPagination: true });
  const aulas = useEntityCollection("Aula", { sort: "-date", limit: 500, cursorPagination: true });
  const recebimentos = useEntityCollection("RecebimentoAluno", { sort: "-data", limit: 500, cursorPagination: true });
  const lancamentos = useEntityCollection("Lancamento", { sort: "-date", limit: 500, cursorPagination: true });
  const abastecimentos = useEntityCollection("Abastecimento", { sort: "-date", limit: 500, cursorPagination: true });
  const manutencoes = useEntityCollection("Manutencao", { sort: "-date", limit: 500, cursorPagination: true });
  const despesasVeiculo = useEntityCollection("DespesaVeiculo", { sort: "-data", limit: 500, cursorPagination: true });
  const pagamentos = useEntityCollection("PagamentoFinanciamento", { sort: "-paymentDate", limit: 500, cursorPagination: true });
  const previsoes = useEntityCollection("PrevisaoRecebimento", { sort: "dataVencimento", limit: 500, cursorPagination: true });
  const premissasHook = usePremissasFinanceiras();

  const loading =
    contratos.loading ||
    aulas.loading ||
    recebimentos.loading ||
    lancamentos.loading ||
    abastecimentos.loading ||
    manutencoes.loading ||
    despesasVeiculo.loading ||
    pagamentos.loading ||
    previsoes.loading ||
    premissasHook.loading;
  const error =
    contratos.error ||
    aulas.error ||
    recebimentos.error ||
    lancamentos.error ||
    abastecimentos.error ||
    manutencoes.error ||
    despesasVeiculo.error ||
    pagamentos.error ||
    previsoes.error ||
    premissasHook.error;

  const calculo = useMemo(
    () =>
      calcularFinanceiro({
        mes,
        contratos: contratos.items,
        aulas: aulas.items,
        recebimentos: recebimentos.items,
        lancamentos: lancamentos.items,
        abastecimentos: abastecimentos.items,
        manutencoes: manutencoes.items,
        despesasVeiculo: despesasVeiculo.items,
        pagamentos: pagamentos.items,
        previsoes: previsoes.items,
        premissas: premissasHook.premissas,
      }),
    [
      mes,
      contratos.items,
      aulas.items,
      recebimentos.items,
      lancamentos.items,
      abastecimentos.items,
      manutencoes.items,
      despesasVeiculo.items,
      pagamentos.items,
      previsoes.items,
      premissasHook.premissas,
    ],
  );

  return (
    <div className="min-w-0 space-y-5 pb-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <AtlasSectionHeader
          eyebrow="Gestão empresarial"
          title="Gestão financeira"
          description="Contratos, aulas, receita reconhecida e caixa em visões separadas, com DRE, contas, metas e premissas editáveis."
        />
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-caption font-medium text-muted-foreground" htmlFor="mes-financeiro">
            Mês
          </label>
          <input
            id="mes-financeiro"
            type="month"
            value={mes}
            onChange={(event) => setMes(event.target.value || MES_ATUAL)}
            className="h-11 rounded-lg border border-input bg-background px-3 text-body-sm text-foreground focus-ring"
          />
          <button
            type="button"
            disabled={loading || Boolean(error)}
            onClick={() => exportarCsv(calculo)}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 font-heading text-body-sm font-semibold text-petrol-700 transition-colors hover:bg-surface focus-ring"
          >
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-border pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {ABAS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setAba(item.key)}
            aria-current={aba === item.key ? "page" : undefined}
            className={`min-h-11 shrink-0 rounded-t-lg px-3 py-2 font-heading text-body-sm font-medium transition-colors focus-ring ${
              aba === item.key ? "bg-card text-petrol-700 shadow-card" : "text-muted-foreground hover:text-petrol-700"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-body-sm">Carregando dados financeiros…</span>
        </div>
      ) : error ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-body-sm text-destructive">
          Não foi possível carregar todas as fontes financeiras. Os indicadores foram ocultados para evitar cálculos incompletos.
        </div>
      ) : aba === "visao" ? (
        <div className="space-y-3">
          <KpisFinanceiros calculo={calculo} />
          <GraficosFinanceiros calculo={calculo} />
          <div className="grid gap-3 lg:grid-cols-2">
            <DreTabela calculo={calculo} />
            <div className="space-y-3">
              <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <h2 className="font-heading text-h5 font-semibold text-petrol-700">Contratos, aulas, receita e caixa</h2>
                <ul className="mt-3 space-y-2 text-body-sm text-foreground">
                  <li className="flex justify-between gap-3"><span className="text-muted-foreground">Contratos vendidos no mês</span><span className="tabular-nums font-medium">{calculo.contratos.quantidade} · {moeda(calculo.contratos.valor)}</span></li>
                  <li className="flex justify-between gap-3"><span className="text-muted-foreground">Aulas realizadas</span><span className="tabular-nums font-medium">{calculo.aulas.realizadas}</span></li>
                  <li className="flex justify-between gap-3"><span className="text-muted-foreground">Receita reconhecida</span><span className="tabular-nums font-medium">{moeda(calculo.receitaReconhecida)}</span></li>
                  <li className="flex justify-between gap-3"><span className="text-muted-foreground">Dinheiro recebido</span><span className="tabular-nums font-medium">{moeda(calculo.dinheiroRecebido)}</span></li>
                </ul>
                <p className="mt-3 text-caption text-muted-foreground">
                  Receita reconhecida usa o valor da aula de cada contrato (com descontos). Dinheiro recebido considera
                  apenas pagamentos registrados no mês.
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
                <h2 className="font-heading text-h5 font-semibold text-petrol-700">Reserva e renovação</h2>
                <ul className="mt-3 space-y-2 text-body-sm text-foreground">
                  <li className="flex justify-between gap-3"><span className="text-muted-foreground">Reserva de emergência ({calculo.premissas.mesesReserva} meses)</span><span className="tabular-nums font-medium">{moeda(calculo.previsoesPremissas.reservaAlvo)}</span></li>
                  <li className="flex justify-between gap-3"><span className="text-muted-foreground">Fundo de renovação por mês</span><span className="tabular-nums font-medium">{moeda(calculo.indicadores.fundoRenovacao)}</span></li>
                  <li className="flex justify-between gap-3"><span className="text-muted-foreground">Necessidade mensal de caixa</span><span className="tabular-nums font-medium">{moeda(calculo.previsoesPremissas.necessidadeMensalCaixa)}</span></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      ) : aba === "dre" ? (
        <DreTabela calculo={calculo} />
      ) : aba === "caixa" ? (
        <FluxoCaixaPanel calculo={calculo} />
      ) : aba === "contas" ? (
        <ContasPanel contas={calculo.contas} />
      ) : aba === "metas" ? (
        <MetasPanel metas={calculo.metas} />
      ) : (
        <PremissasPanel
          premissas={premissasHook.premissas}
          salvando={premissasHook.salvando}
          onSalvar={premissasHook.salvar}
          calculo={calculo}
        />
      )}
    </div>
  );
}