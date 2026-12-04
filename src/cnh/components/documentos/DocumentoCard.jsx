import { FileText, Info } from "lucide-react";
import { formatarData } from "@/cnh/lib/conteudoMetadata";

export default function DocumentoCard({ documento, fonte }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 lg:p-6">
      <div className="flex items-start gap-3">
        <FileText className="mt-0.5 h-5 w-5 shrink-0 text-primary" strokeWidth={1.8} />
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-base font-bold text-foreground">
              {documento.nome}
            </h3>
            {documento.obrigatorio && (
              <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                Obrigatório
              </span>
            )}
          </div>
          {documento.descricao && (
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {documento.descricao}
            </p>
          )}
          {documento.quando_necessario && (
            <div className="mt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Quando é necessário
              </p>
              <p className="mt-1 text-sm text-foreground">
                {documento.quando_necessario}
              </p>
            </div>
          )}
          {documento.observacoes && (
            <div className="mt-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Observações
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {documento.observacoes}
              </p>
            </div>
          )}
          {fonte && (
            <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
              <Info className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Fonte: {fonte.nome}</span>
            </div>
          )}
          {documento.data_verificacao && (
            <p className="mt-1 text-xs text-muted-foreground">
              Verificado em: {formatarData(documento.data_verificacao)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}