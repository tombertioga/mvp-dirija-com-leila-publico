import { ExternalLink, Globe } from "lucide-react";

export default function LinkCard({ link }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 lg:p-6">
      <div className="flex items-start gap-3">
        <Globe className="mt-0.5 h-5 w-5 shrink-0 text-primary" strokeWidth={1.8} />
        <div className="flex-1">
          <h3 className="font-heading text-base font-bold text-foreground">
            {link.nome}
          </h3>
          {link.descricao && (
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {link.descricao}
            </p>
          )}
          {link.orgao && (
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              {link.orgao}
            </p>
          )}
        </div>
      </div>
      <a
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring"
      >
        Abrir site oficial
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
  );
}