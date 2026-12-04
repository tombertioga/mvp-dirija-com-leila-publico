import { Search } from "lucide-react";

const SUGESTOES = [
  "não consigo agendar",
  "curso não aparece",
  "não consigo entrar",
  "fui reprovado",
  "não encontrei horário",
];

export default function ProblemaVazio({ termo, onSugestaoClick }) {
  return (
    <div className="rounded-xl border border-border bg-card p-8 text-center lg:p-12">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
        <Search className="h-7 w-7 text-muted-foreground" strokeWidth={1.5} />
      </div>

      <h3 className="mt-4 font-heading text-lg font-bold text-foreground">
        Não encontramos uma orientação para essa busca.
      </h3>
      <p className="mt-2 text-sm text-muted-foreground">
        Tente descrever a situação de outra forma.
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {SUGESTOES.map((sug) => (
          <button
            key={sug}
            onClick={() => onSugestaoClick(sug)}
            className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground/80 transition-colors hover:border-primary/30 hover:text-primary focus-ring"
          >
            {sug}
          </button>
        ))}
      </div>
    </div>
  );
}