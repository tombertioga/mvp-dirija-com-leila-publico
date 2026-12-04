import { Search, X } from "lucide-react";

/**
 * Campo de busca controlado do Centro de Conhecimento.
 * @param {{ value?: string, onChange?: (value: string) => void, onSubmit?: () => void, onClear?: () => void, placeholder?: string }} props
 */
export default function Pesquisa({ value = "", onChange = () => {}, onSubmit = () => {}, onClear = () => {}, placeholder = "O que você quer aprender hoje?" }) {
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }} className="relative">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" strokeWidth={1.6} />
      <input
        type="search"
        aria-label="Buscar assuntos no Centro de Conhecimento"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-12 w-full rounded-full border border-input bg-card pl-12 pr-32 text-body text-foreground placeholder:text-muted-foreground transition-colors focus-ring hover:border-primary/30 focus:border-primary"
      />
      {value && <button type="button" onClick={onClear} aria-label="Limpar busca" className="absolute right-24 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-surface focus-ring"><X className="h-4 w-4" /></button>}
      <button
        type="submit"
        className="absolute right-1.5 top-1/2 inline-flex min-h-[40px] -translate-y-1/2 items-center rounded-full bg-primary px-5 font-heading text-body-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring"
      >
        Buscar
      </button>
    </form>
  );
}