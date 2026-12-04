import { AtlasCard, Pill } from "../atlasPrimitives";
import { moeda } from "@/lib/financeiroEmpresarial";

function Lista({ itens, vazio }) {
  if (itens.length === 0) {
    return <p className="py-6 text-center text-body-sm text-muted-foreground">{vazio}</p>;
  }
  return (
    <ul className="max-h-72 divide-y divide-border overflow-y-auto">
      {itens.map((conta, indice) => (
        <li key={`${conta.descricao}-${conta.vencimento}-${indice}`} className="flex items-baseline justify-between gap-3 py-2.5">
          <div className="min-w-0">
            <p className="truncate text-body-sm font-medium text-foreground">{conta.descricao}</p>
            <p className="text-caption text-muted-foreground">
              {conta.vencimento ? new Date(`${conta.vencimento}T00:00`).toLocaleDateString("pt-BR") : "Sem data"} · {conta.origem}
            </p>
          </div>
          <span className="shrink-0 tabular-nums text-body-sm font-semibold text-petrol-700">{moeda(conta.valor)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Contas a pagar e a receber, separadas por origem, sem contar previsões como caixa. */
export default function ContasPanel({ contas }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <AtlasCard
        title={`A pagar no mês — ${moeda(contas.totalPagar)}`}
        action={<Pill tone={contas.aPagar.length ? "warning" : "success"}>{contas.aPagar.length} pendências</Pill>}
      >
        <Lista itens={contas.aPagar} vazio="Nenhuma conta pendente no mês." />
        <p className="mt-3 border-t border-border pt-3 text-caption text-muted-foreground">
          Em aberto (todos os períodos): {moeda(contas.totalPagarGeral)}
        </p>
      </AtlasCard>

      <AtlasCard
        title={`A receber no mês — ${moeda(contas.totalReceber)}`}
        action={<Pill tone={contas.aReceber.length ? "petrol" : "success"}>{contas.aReceber.length} pendências</Pill>}
      >
        <Lista itens={contas.aReceber} vazio="Nenhum recebimento previsto no mês." />
        <p className="mt-3 border-t border-border pt-3 text-caption text-muted-foreground">
          Em aberto (todos os períodos): {moeda(contas.totalReceberGeral)}
        </p>
      </AtlasCard>
    </div>
  );
}