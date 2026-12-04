import { useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export default function BuscaInput({
  onSubmit,
  placeholder = "Digite sua dúvida...",
  initialValue = "",
  large = false,
}) {
  const [termo, setTermo] = useState(initialValue);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (termo.trim()) onSubmit(termo.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full gap-2" role="search">
      <div className="relative flex-1">
        <Search
          className={cn(
            "absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground",
            large ? "h-5 w-5" : "h-4 w-4"
          )}
          strokeWidth={1.8}
        />
        <input
          type="text"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder={placeholder}
          aria-label="Buscar"
          className={cn(
            "w-full rounded-xl border border-input bg-card pl-12 pr-4 text-foreground placeholder:text-muted-foreground focus-ring",
            large ? "min-h-[56px] text-lg" : "min-h-[48px]"
          )}
        />
      </div>
      <button
        type="submit"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-xl bg-primary px-6 font-heading font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring",
          large ? "min-h-[56px] text-base" : "min-h-[48px] text-sm"
        )}
      >
        Pesquisar
      </button>
    </form>
  );
}