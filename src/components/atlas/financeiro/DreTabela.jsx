import { AtlasCard } from "../atlasPrimitives";
import { moeda } from "@/lib/financeiroEmpresarial";

/** DRE do mês: receita reconhecida, custos, resultado e depreciação. */
export default function DreTabela({ calculo }) {
  return (
    <AtlasCard
      title={`DRE — ${calculo.label}`}
      action={<span className="text-caption text-muted-foreground">Regime de competência</span>}
    >
      <div className="divide-y divide-border">
        {calculo.dre.map((linha) => (
          <div
            key={linha.label}
            className={`flex items-baseline justify-between gap-4 py-2.5 ${
              linha.tipo === "total"
                ? "font-heading text-body font-semibold text-petrol-700"
                : linha.tipo === "subtotal"
                  ? "font-medium text-foreground"
                  : "text-body-sm text-foreground"
            }`}
          >
            <span className="min-w-0">{linha.label}</span>
            <span className="shrink-0 tabular-nums">{moeda(linha.valor)}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-1 border-t border-border pt-4 text-caption text-muted-foreground sm:grid-cols-2">
        <p>Margem: {calculo.indicadores.margemLiquida}%</p>
        <p>Custo por aula realizada: {moeda(calculo.indicadores.custoPorAula)}</p>
        <p>Ponto de equilíbrio: {calculo.indicadores.pontoEquilibrioAulas} aulas/mês</p>
        <p>Custo por km (premissas): {moeda(calculo.indicadores.custoPorKm)}</p>
      </div>
      <p className="mt-3 text-caption text-muted-foreground">
        A depreciação é uma provisão econômica baseada nas premissas — não é saída de caixa.
      </p>
    </AtlasCard>
  );
}