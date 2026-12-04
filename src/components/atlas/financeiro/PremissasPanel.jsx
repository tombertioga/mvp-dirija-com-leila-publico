import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { AtlasCard, Pill } from "../atlasPrimitives";
import { moeda } from "@/lib/financeiroEmpresarial";

const GRUPOS = [
  {
    titulo: "Veículos, financiamentos e patrimônio",
    campos: [
      ["carroValor", "Valor do carro (R$)"],
      ["carroParcela", "Parcela do carro (R$)"],
      ["carroTotalParcelas", "Parcelas totais — carro"],
      ["carroParcelasPagas", "Parcelas pagas — carro"],
      ["carroKmMes", "Km por mês — carro"],
      ["carroAnosTroca", "Troca do carro (anos)"],
      ["motoValor", "Valor da moto (R$)"],
      ["motoParcela", "Parcela da moto (R$)"],
      ["motoTotalParcelas", "Parcelas totais — moto"],
      ["motoParcelasPagas", "Parcelas pagas — moto"],
      ["motoKmMes", "Km por mês — moto"],
      ["motoAnosTroca", "Troca da moto (anos)"],
    ],
  },
  {
    titulo: "Custos mensais previstos",
    campos: [
      ["combustivelMes", "Combustível (R$/mês)"],
      ["seguroMotoMes", "Seguro da moto (R$/mês)"],
      ["seguroCarroMes", "Seguro do carro (R$/mês)"],
      ["manutencaoMes", "Manutenção média (R$/mês)"],
      ["ipvaAnual", "IPVA (R$/ano)"],
      ["licenciamentoAnual", "Licenciamento (R$/ano)"],
      ["inssMes", "INSS (R$/mês)"],
      ["impostosMes", "Impostos e taxas (R$/mês)"],
      ["outrasFixasMes", "Outras despesas fixas (R$/mês)"],
      ["retiradaMes", "Retirada da Leila (R$/mês)"],
    ],
  },
  {
    titulo: "Metas do mês",
    campos: [
      ["metaAulasMes", "Meta de aulas contratadas"],
      ["metaAulasRealizadasMes", "Meta de aulas realizadas"],
      ["metaReceitaMes", "Meta de receita (R$)"],
      ["metaDespesasMes", "Limite de despesas (R$)"],
      ["metaLucroMes", "Meta de lucro (R$)"],
      ["metaSaldoCaixaMes", "Meta de saldo de caixa (R$)"],
      ["ticketMedioAlvo", "Ticket médio alvo (R$)"],
    ],
  },
  {
    titulo: "Reserva de emergência e renovação",
    campos: [["mesesReserva", "Meses de reserva"]],
  },
];

/** Premissas editáveis — valores de planejamento, nunca lançamentos reais. */
export default function PremissasPanel({ premissas, salvando, onSalvar, calculo }) {
  const [form, setForm] = useState(premissas);
  const [salvo, setSalvo] = useState(false);

  useEffect(() => {
    setForm(premissas);
  }, [premissas]);

  const atualizar = (chave) => (event) => {
    setForm((atual) => ({ ...atual, [chave]: event.target.value }));
    setSalvo(false);
  };

  const enviar = async (event) => {
    event.preventDefault();
    await onSalvar(form);
    setSalvo(true);
  };

  return (
    <form onSubmit={enviar} className="space-y-3">
      <div className="rounded-2xl border border-warning/30 bg-warning/5 p-4">
        <p className="flex flex-wrap items-center gap-2 text-body-sm font-medium text-foreground">
          <Pill tone="warning">Premissas</Pill>
          Estes valores são premissas de planejamento, não lançamentos reais.
        </p>
        <p className="mt-1 text-caption text-muted-foreground">
          Alimentam metas, provisões (depreciação, reserva e fundo de renovação) e indicadores. O DRE e o fluxo de caixa
          usam apenas contratos, aulas, recebimentos e despesas registrados.
        </p>
      </div>

      {GRUPOS.map((grupo) => (
        <AtlasCard key={grupo.titulo} title={grupo.titulo}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {grupo.campos.map(([chave, label]) => (
              <label key={chave} className="block min-w-0">
                <span className="block text-caption font-medium text-muted-foreground">{label}</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={form[chave] ?? ""}
                  onChange={atualizar(chave)}
                  className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-body-sm tabular-nums text-foreground focus-ring"
                />
              </label>
            ))}
          </div>
        </AtlasCard>
      ))}

      <AtlasCard title="Consolidado das premissas">
        <div className="grid gap-2 text-body-sm sm:grid-cols-2 lg:grid-cols-3">
          <p className="flex justify-between gap-3"><span className="text-muted-foreground">Custo fixo mensal</span><span className="tabular-nums font-medium">{moeda(calculo.previsoesPremissas.custoFixoMensal)}</span></p>
          <p className="flex justify-between gap-3"><span className="text-muted-foreground">Necessidade mensal de caixa</span><span className="tabular-nums font-medium">{moeda(calculo.previsoesPremissas.necessidadeMensalCaixa)}</span></p>
          <p className="flex justify-between gap-3"><span className="text-muted-foreground">Reserva de emergência</span><span className="tabular-nums font-medium">{moeda(calculo.previsoesPremissas.reservaAlvo)}</span></p>
          <p className="flex justify-between gap-3"><span className="text-muted-foreground">Fundo de renovação/mês</span><span className="tabular-nums font-medium">{moeda(calculo.indicadores.fundoRenovacao)}</span></p>
          <p className="flex justify-between gap-3"><span className="text-muted-foreground">Depreciação/mês</span><span className="tabular-nums font-medium">{moeda(calculo.indicadores.depreciacaoMensal)}</span></p>
          <p className="flex justify-between gap-3"><span className="text-muted-foreground">Patrimônio em veículos</span><span className="tabular-nums font-medium">{moeda(calculo.indicadores.patrimonioVeiculos)}</span></p>
          <p className="flex justify-between gap-3"><span className="text-muted-foreground">Financiamento carro em aberto</span><span className="tabular-nums font-medium">{moeda(calculo.indicadores.financiamentoCarroSaldo)}</span></p>
          <p className="flex justify-between gap-3"><span className="text-muted-foreground">Financiamento moto em aberto</span><span className="tabular-nums font-medium">{moeda(calculo.indicadores.financiamentoMotoSaldo)}</span></p>
          <p className="flex justify-between gap-3"><span className="text-muted-foreground">Dívida total dos veículos</span><span className="tabular-nums font-medium">{moeda(calculo.indicadores.dividaVeiculos)}</span></p>
        </div>
      </AtlasCard>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={salvando}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-heading text-body-sm font-semibold text-primary-foreground transition-colors hover:bg-petrol-800 disabled:opacity-60 focus-ring"
        >
          {salvando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Salvar premissas
        </button>
        {salvo && <span className="text-body-sm text-success-700">Premissas salvas.</span>}
      </div>
    </form>
  );
}