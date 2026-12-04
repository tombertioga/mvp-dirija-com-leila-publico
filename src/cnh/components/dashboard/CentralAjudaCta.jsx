import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

/**
 * CentralAjudaCta — chamada para a Central de Ajuda existente.
 * Busca determinística, sem IA.
 */
export default function CentralAjudaCta() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
      <h2 className="font-heading text-sm font-semibold text-foreground">
        Está com alguma dúvida?
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        Procure uma resposta antes de precisar sair da plataforma.
      </p>
      <Link
        to="/minha-primeira-cnh/duvidas"
        className="mt-3 flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-primary px-4 font-heading font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring"
      >
        VER DÚVIDAS
        <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}