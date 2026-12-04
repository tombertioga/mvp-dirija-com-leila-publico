import { CreditCard, Info } from "lucide-react";
import { formatarData } from "@/cnh/lib/conteudoMetadata";

function formatarValor(valor, tipo) {
  if (tipo === "CUSTO_VARIAVEL") return "Valor variável";
  if (valor == null) return "—";
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function CustoCard({ custo, fonte }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 lg:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-primary" strokeWidth={1.8} />
          <div>
            <h3 className="font-heading text-base font-bold text-foreground">
              {custo.servico}
            </h3>
            {custo.descricao && (
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {custo.descricao}
              </p>
            )}
          </div>
        </div>
        <span className="shrink-0 font-heading text-lg font-bold text-primary">
          {formatarValor(custo.valor, custo.tipo)}
        </span>
      </div>

      {custo.orgao && (
        <p className="mt-2 text-sm text-muted-foreground">
          Órgão: {custo.orgao}
        </p>
      )}
      {custo.observacao && (
        <p className="mt-2 text-sm text-muted-foreground">
          {custo.observacao}
        </p>
      )}
      {fonte && (
        <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
          {fonte.url ? (
            <a
              href={fonte.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-primary focus-ring"
            >
              Fonte oficial: {fonte.nome}
            </a>
          ) : (
            <span>Fonte: {fonte.nome}</span>
          )}
        </div>
      )}
      {custo.data_verificacao && (
        <p className="mt-1 text-xs text-muted-foreground">
          Verificado em: {formatarData(custo.data_verificacao)}
        </p>
      )}
    </div>
  );
}