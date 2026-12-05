import { LogOut, Minus, Plus, RotateCcw } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export default function AtlasTopbar({ title, fontScale = 100, onFontScaleChange }) {
  const today = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
  const { logout } = useAuth();

  const decreaseFont = () => onFontScaleChange?.((current) => Math.max(90, current - 10));
  const increaseFont = () => onFontScaleChange?.((current) => Math.min(140, current + 10));
  const resetFont = () => onFontScaleChange?.(100);

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-xl sm:gap-4 sm:px-5 sm:py-4 lg:px-8 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="min-w-0">
        <h1 className="truncate font-heading text-lg font-semibold text-petrol-700 sm:text-h4">{title}</h1>
        <p className="text-caption capitalize text-muted-foreground">{today}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div
          role="group"
          aria-label="Controles de tamanho do texto"
          className="flex min-h-11 items-center gap-1 rounded-full border border-border bg-background px-1.5"
        >
          <button
            type="button"
            onClick={decreaseFont}
            disabled={fontScale <= 90}
            aria-label="Diminuir tamanho do texto"
            title="Diminuir tamanho do texto"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted focus-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span aria-live="polite" aria-atomic="true" className="min-w-11 text-center text-xs font-semibold tabular-nums text-petrol-700">
            {fontScale}%
          </span>
          <button
            type="button"
            onClick={increaseFont}
            disabled={fontScale >= 140}
            aria-label="Aumentar tamanho do texto"
            title="Aumentar tamanho do texto"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted focus-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={resetFont}
            disabled={fontScale === 100}
            aria-label="Restaurar tamanho padrão do texto"
            title="Restaurar tamanho padrão do texto"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted focus-ring disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
        <span className="hidden items-center gap-1.5 rounded-full bg-success/15 px-3 py-1.5 text-caption font-medium text-success-700 sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-success-600" /> Operação ativa
        </span>
        <button
          type="button"
          onClick={() => logout()}
          aria-label="Sair do sistema"
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border px-3 text-caption font-medium text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/5 hover:text-destructive sm:px-4"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Sair</span>
        </button>
      </div>
    </header>
  );
}