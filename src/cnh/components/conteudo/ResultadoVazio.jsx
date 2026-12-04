import { Search } from "lucide-react";

const SUGESTOES = ["prova teórica", "exame médico", "CNH do Brasil", "autoescola"];

export default function ResultadoVazio({ termo, onSugestaoClick }) {
  return (
    <div className="rounded-xl border border-border bg-card p-8 text-center lg:p-12">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
        <Search className="h-7 w-7 text-muted-foreground" strokeWidth={1.5} />
      </div>

      <h3 className="mt-4 font-heading text-lg font-bold text-foreground">
        Não encontramos uma resposta para essa busca.
      </h3>
      <p className="mt-2 text-sm text-muted-foreground">
        Experimente usar palavras diferentes.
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

      <p className="mt-8 text-sm text-muted-foreground">
        Se ainda não encontrar o que procura, você pode entrar em contato com a Leila.
      </p>
    </div>
  );
}