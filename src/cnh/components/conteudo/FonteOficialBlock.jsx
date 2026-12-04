import { ExternalLink, ShieldCheck } from "lucide-react";
import { formatarData } from "@/cnh/lib/conteudoMetadata";

export default function FonteOficialBlock({ fonte }) {
  if (!fonte) return null;

  return (
    <div className="rounded-xl border border-border bg-surface p-5 lg:p-6">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-success" strokeWidth={1.8} />
        <h3 className="font-heading text-sm font-bold uppercase tracking-wide text-foreground">
          Fonte oficial
        </h3>
      </div>

      <p className="mt-3 font-heading text-base font-semibold text-foreground">
        {fonte.nome}
      </p>

      {fonte.orgao && (
        <p className="mt-1 text-sm text-muted-foreground">{fonte.orgao}</p>
      )}

      {fonte.data_verificacao && (
        <p className="mt-2 text-xs text-muted-foreground">
          Última verificação: {formatarData(fonte.data_verificacao)}
        </p>
      )}

      {fonte.url && (
        <a
          href={fonte.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-primary/30 bg-card px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary/5 focus-ring"
        >
          Consultar fonte oficial
          <ExternalLink className="h-4 w-4" />
        </a>
      )}
    </div>
  );
}