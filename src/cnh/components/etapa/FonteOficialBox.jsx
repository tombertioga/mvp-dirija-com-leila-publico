import { ShieldCheck, ExternalLink } from "lucide-react";

function formatarData(data) {
  if (!data) return null;
  try {
    return new Date(data).toLocaleDateString("pt-BR");
  } catch {
    return null;
  }
}

export default function FonteOficialBox({ fonte, etapaFonte, etapaLinkUrl }) {
  const fonteReal = fonte || (etapaFonte ? { nome: etapaFonte } : null);
  if (!fonteReal && !etapaLinkUrl) return null;
  const dataVerificacao = formatarData(fonteReal?.data_verificacao);
  const url = fonteReal?.url || etapaLinkUrl;

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        Fonte oficial
      </h2>
      {fonteReal?.nome && (
        <p className="mt-2 text-sm font-semibold text-foreground">{fonteReal.nome}</p>
      )}
      {fonteReal?.orgao && <p className="text-sm text-muted-foreground">{fonteReal.orgao}</p>}
      {fonteReal?.descricao && (
        <p className="mt-1 text-sm text-muted-foreground">{fonteReal.descricao}</p>
      )}
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 focus-ring"
        >
          Ver fonte oficial
          <ExternalLink className="h-4 w-4" />
        </a>
      )}
      {dataVerificacao && (
        <p className="mt-3 text-xs text-muted-foreground">
          Informação verificada em {dataVerificacao}.
        </p>
      )}
    </div>
  );
}