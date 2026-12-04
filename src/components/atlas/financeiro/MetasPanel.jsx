import { AtlasCard, Pill } from "../atlasPrimitives";
import { moeda, numero } from "@/lib/financeiroEmpresarial";

/** Metas mensais de aulas, receita, despesas, lucro e saldo de caixa. */
export default function MetasPanel({ metas }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {metas.map((meta) => {
        const percentual = meta.percentual;
        const largura = Math.min(100, percentual ?? 0);
        const atingida = meta.limite ? meta.realizado <= meta.meta : meta.realizado >= meta.meta;
        const valor = meta.unidade === "R$" ? moeda(meta.realizado) : `${numero(meta.realizado)} aulas`;
        const alvo = meta.unidade === "R$" ? moeda(meta.meta) : `${numero(meta.meta)} aulas`;
        return (
          <AtlasCard
            key={meta.key}
            title={meta.label}
            action={
              percentual === null ? (
                <Pill>Sem meta definida</Pill>
              ) : (
                <Pill tone={atingida ? "success" : "neutral"}>{percentual}%</Pill>
              )
            }
          >
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-heading text-h4 font-semibold tabular-nums text-petrol-700">{valor}</p>
              <p className="text-caption text-muted-foreground">
                {meta.limite ? "limite " : "meta "}
                {alvo}
              </p>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface">
              <div
                className={`h-full rounded-full ${meta.limite ? (atingida ? "bg-success" : "bg-warning") : atingida ? "bg-success" : "bg-primary"}`}
                style={{ width: `${largura}%` }}
              />
            </div>
            <p className="mt-2 text-caption text-muted-foreground">
              {meta.limite
                ? atingida
                  ? "Dentro do limite previsto."
                  : "Acima do limite — revise os custos do mês."
                : atingida
                  ? "Meta atingida."
                  : `Faltam ${meta.unidade === "R$" ? moeda(Math.max(0, meta.meta - meta.realizado)) : `${numero(Math.max(0, meta.meta - meta.realizado))} aulas`}.`}
            </p>
          </AtlasCard>
        );
      })}
    </div>
  );
}