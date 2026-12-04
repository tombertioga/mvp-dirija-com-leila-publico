import { AlertCircle, Info } from "lucide-react";

export default function AvisoConfiabilidade({ mostrarDetran = true }) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.8} />
        <p className="text-sm leading-relaxed text-muted-foreground">
          As informações desta página são orientativas, baseadas em fontes oficiais.
          Regras, valores e procedimentos podem mudar. Consulte sempre o órgão responsável.
        </p>
      </div>

      {mostrarDetran && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" strokeWidth={1.8} />
          <p className="text-sm leading-relaxed text-muted-foreground">
            Para confirmar a situação oficial do seu processo, consulte diretamente o
            Detran-SP.
          </p>
        </div>
      )}
    </div>
  );
}