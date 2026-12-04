import { CarFront, Route } from "lucide-react";

/**
 * Ilustração de marca usada quando não há uma fotografia real aprovada.
 * Não simula uma foto nem expõe instruções internas de produção no site.
 */
export default function PhotoPlaceholder({ label, className = "", aspect = "aspect-[4/3]" }) {
  const displayLabel = (label || "")
    .replace(/^Foto\s*[—-]\s*/i, "")
    .replace(/^Foto principal da Leila$/i, "Leila Fraleoni")
    .trim();

  return (
    <div
      role="img"
      aria-label={displayLabel ? `Ilustração de marca: ${displayLabel}` : "Ilustração de marca Dirija com Leila"}
      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-primary/10 bg-gradient-to-br from-surface via-white to-primary/10 text-center ${aspect} ${className}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -right-10 -top-12 h-40 w-40 rounded-full border border-primary/10" />
        <div className="absolute -right-4 -top-6 h-28 w-28 rounded-full border border-primary/10" />
        <div className="absolute -bottom-12 -left-8 h-40 w-40 rounded-full bg-primary/5" />
        <Route className="absolute bottom-5 right-5 h-16 w-16 text-primary/10" strokeWidth={1} />
      </div>

      <div className="relative z-10 flex max-w-sm flex-col items-center gap-3 px-6 py-5">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-petrol shadow-sm ring-1 ring-primary/10">
          <CarFront className="h-7 w-7" strokeWidth={1.4} />
        </span>
        <span className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Dirija com confiança
        </span>
        {displayLabel && (
          <span className="text-base font-semibold text-petrol">
            {displayLabel}
          </span>
        )}
        <span className="text-sm text-muted-foreground">
          Atendimento personalizado em Bertioga
        </span>
      </div>
    </div>
  );
}