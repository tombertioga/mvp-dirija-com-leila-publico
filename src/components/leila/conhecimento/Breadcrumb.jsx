import { Fragment } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

/**
 * Breadcrumb — breadcrumb reutilizável.
 * items: [{ label, to? }]  (último item é a página atual)
 */
export default function Breadcrumb({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="pt-10 pb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-caption text-muted-foreground">
        <li>
          <Link to="/" className="transition-colors hover:text-petrol">
            Início
          </Link>
        </li>
        {items.map((it, i) => {
          const isLast = i === items.length - 1;
          return (
            <Fragment key={i}>
              <li className="text-muted-foreground/50">
                <ChevronRight className="h-3.5 w-3.5" />
              </li>
              <li>
                {it.to && !isLast ? (
                  <Link to={it.to} className="transition-colors hover:text-petrol">
                    {it.label}
                  </Link>
                ) : (
                  <span className="font-medium text-petrol">{it.label}</span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}