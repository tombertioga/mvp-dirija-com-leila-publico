import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function EtapaNavegacao({ proximaEtapa }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Link
        to="/minha-primeira-cnh/jornada"
        className="flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:text-primary focus-ring"
      >
        <ChevronLeft className="h-4 w-4" />
        Voltar para minha jornada
      </Link>
      {proximaEtapa && (
        <Link
          to={`/minha-primeira-cnh/jornada/etapa/${proximaEtapa.id}`}
          className="flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-sm font-medium text-primary hover:underline focus-ring"
        >
          Próxima etapa
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}