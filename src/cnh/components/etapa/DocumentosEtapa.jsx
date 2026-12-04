import { FileText, CheckCircle2 } from "lucide-react";

function formatarData(data) {
  if (!data) return null;
  try {
    return new Date(data).toLocaleDateString("pt-BR");
  } catch {
    return null;
  }
}

export default function DocumentosEtapa({ documentos }) {
  if (!documentos || documentos.length === 0) return null;
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <h2 className="flex items-center gap-2 font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <FileText className="h-4 w-4 shrink-0" />
        O que você precisa levar
      </h2>
      <ul className="mt-3 space-y-2">
        {documentos.map((doc, i) => (
          <li key={i} className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <span className="text-sm font-medium text-foreground">{doc.nome}</span>
              {doc.descricao && <p className="text-sm text-muted-foreground">{doc.descricao}</p>}
              {doc.quando_necessario && (
                <p className="text-xs italic text-muted-foreground">Quando: {doc.quando_necessario}</p>
              )}
              {formatarData(doc.data_verificacao) && (
                <p className="text-xs text-muted-foreground">
                  Verificado em {formatarData(doc.data_verificacao)}.
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}