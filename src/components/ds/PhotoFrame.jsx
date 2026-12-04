import { Camera } from "lucide-react";

/**
 * PhotoFrame — placeholder genérico de imagem para o Design System.
 * Indica qual conteúdo visual ocupará o espaço, sem usar banco de imagens.
 */
export default function PhotoFrame({ label, className = "", aspect = "aspect-[4/3]" }) {
  return (
    <div className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-surface ${aspect} ${className}`}>
      <div className="pointer-events-none absolute inset-0 opacity-50">
        <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-border" />
        <div className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-border" />
      </div>
      <div className="relative z-10 flex flex-col items-center gap-3 px-6 text-center">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-card text-petrol-700 shadow-card">
          <Camera className="h-5 w-5" strokeWidth={1.5} />
        </span>
        <span className="text-overline font-semibold uppercase text-muted-foreground">Foto</span>
        <span className="max-w-[16rem] text-body-sm font-medium text-petrol-700">{label}</span>
      </div>
    </div>
  );
}