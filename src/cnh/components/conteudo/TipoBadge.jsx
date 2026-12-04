import { TIPO_LABELS } from "@/cnh/lib/conteudoMetadata";
import { cn } from "@/lib/utils";

const TIPO_STYLES = {
  DUVIDA: "bg-primary/10 text-primary border-primary/20",
  GUIA: "bg-accent/40 text-accent-foreground border-accent",
  ALERTA: "bg-warning/10 text-warning border-warning/20",
  DOCUMENTO: "bg-petrol-100 text-petrol-700 border-petrol-200",
  CUSTO: "bg-success/10 text-success border-success/20",
};

export default function TipoBadge({ tipo, className = "" }) {
  const label = TIPO_LABELS[tipo] || tipo;
  const style = TIPO_STYLES[tipo] || "bg-muted text-muted-foreground border-border";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide",
        style,
        className
      )}
    >
      {label}
    </span>
  );
}