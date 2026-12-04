import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export default function Breadcrumb() {
  return (
    <nav aria-label="Breadcrumb" className="pt-6 pb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-caption text-muted-foreground">
        <li>
          <Link to="/" className="transition-colors hover:text-petrol">
            Início
          </Link>
        </li>
        <li className="text-muted-foreground/50">
          <ChevronRight className="h-3.5 w-3.5" />
        </li>
        <li className="font-medium text-petrol">Como tirar sua CNH em São Paulo</li>
      </ol>
    </nav>
  );
}