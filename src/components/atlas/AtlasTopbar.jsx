import { LogOut } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export default function AtlasTopbar({ title }) {
  const today = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" });
  const { logout } = useAuth();
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-background/90 px-4 py-3 backdrop-blur-xl sm:gap-4 sm:px-5 sm:py-4 lg:px-8 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="min-w-0">
        <h1 className="truncate font-heading text-lg font-semibold text-petrol-700 sm:text-h4">{title}</h1>
        <p className="text-caption capitalize text-muted-foreground">{today}</p>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden items-center gap-1.5 rounded-full bg-success/15 px-3 py-1.5 text-caption font-medium text-success-700 sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-success-600" /> Operação ativa
        </span>
        <button
          onClick={() => logout()}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border px-3 text-caption font-medium text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/5 hover:text-destructive sm:px-4"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </div>
    </header>
  );
}