import { CreditCard } from "lucide-react";

export default function CustosEtapa({ custos }) {
  if (!custos || custos.length === 0) return null;
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <CreditCard className="h-4 w-4 shrink-0" />
        Quanto custa
      </h2>
      <div className="mt-3 space-y-3">
        {custos.map((custo, i) => (
          <div key={i} className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-foreground">{custo.servico}</span>
              {custo.tipo === "CUSTO_VARIAVEL" ? (
                <span className="text-sm font-semibold text-muted-foreground">Valor variável</span>
              ) : (
                <span className="font-heading font-bold text-primary">
                  {custo.valor === 0 ? "Gratuito" : `R$ ${custo.valor.toFixed(2).replace(".", ",")}`}
                </span>
              )}
            </div>
            {custo.descricao && <p className="mt-1 text-sm text-muted-foreground">{custo.descricao}</p>}
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
              {custo.orgao && <span>Órgão: {custo.orgao}</span>}
              {custo.data_verificacao && (
                <span>Verificado em: {new Date(custo.data_verificacao).toLocaleDateString("pt-BR")}</span>
              )}
            </div>
            {custo.observacao && <p className="mt-1 text-xs italic text-muted-foreground">{custo.observacao}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}