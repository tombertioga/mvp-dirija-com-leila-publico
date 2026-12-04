import { ArrowDownRight, ArrowUpRight, Scale } from "lucide-react";
import { AtlasCard, AtlasStat } from "../atlasPrimitives";
import { moeda } from "@/lib/financeiroEmpresarial";

function Linha({ label, valor, itens = [] }) {
  return (
    <div className="py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-body-sm font-medium text-foreground">{label}</span>
        <span className="shrink-0 tabular-nums text-body-sm font-semibold text-petrol-700">{moeda(valor)}</span>
      </div>
      {itens.length > 0 && (
        <ul className="mt-1 space-y-0.5 pl-3">
          {itens.map((item) => (
            <li key={item.label} className="flex justify-between gap-3 text-caption text-muted-foreground">
              <span className="truncate">{item.label}</span>
              <span className="shrink-0 tabular-nums">{moeda(item.valor)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Fluxo de caixa: o dinheiro que entrou e saiu no mês, por origem. */
export default function FluxoCaixaPanel({ calculo }) {
  const grupos = calculo.despesas.grupos;
  const saidas = [
    { label: grupos.variavel.label, valor: grupos.variavel.total, itens: grupos.variavel.itens },
    { label: grupos.fixa.label, valor: grupos.fixa.total, itens: grupos.fixa.itens },
    { label: grupos.imposto.label, valor: grupos.imposto.total, itens: grupos.imposto.itens },
    { label: grupos.retirada.label, valor: grupos.retirada.total, itens: grupos.retirada.itens },
    { label: grupos.outra.label, valor: grupos.outra.total, itens: grupos.outra.itens },
  ].filter((grupo) => grupo.valor > 0);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <AtlasStat label="Entradas" value={moeda(calculo.dinheiroRecebido)} icon={ArrowUpRight} tone="success" />
        <AtlasStat label="Saídas" value={moeda(calculo.dinheiroPago)} icon={ArrowDownRight} />
        <AtlasStat label="Saldo do mês" value={moeda(calculo.saldoPeriodo)} icon={Scale} tone={calculo.saldoPeriodo >= 0 ? "success" : "neutral"} />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <AtlasCard title="Entradas de caixa">
          <div className="divide-y divide-border">
            <Linha label="Recebimentos de alunos" valor={calculo.entradas.alunos} />
            <Linha label="Outras receitas lançadas" valor={calculo.entradas.outras} />
          </div>
          <p className="mt-3 border-t border-border pt-3 text-caption text-muted-foreground">
            Contratos vendidos geram receita a receber; só entram no caixa quando o pagamento é registrado.
          </p>
        </AtlasCard>

        <AtlasCard title="Saídas de caixa">
          <div className="divide-y divide-border">
            {saidas.length === 0 ? (
              <p className="py-6 text-center text-body-sm text-muted-foreground">Nenhuma saída registrada no mês.</p>
            ) : (
              saidas.map((grupo) => <Linha key={grupo.label} {...grupo} />)
            )}
          </div>
        </AtlasCard>
      </div>
    </div>
  );
}