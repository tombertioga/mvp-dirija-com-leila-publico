import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Car, UserRound } from "lucide-react";

const NAV_LINKS = [
  { to: "/minha-primeira-cnh/como-tirar-primeira-cnh", label: "Começar" },
  { to: "/minha-primeira-cnh/como-funciona", label: "Como funciona" },
  { to: "/minha-primeira-cnh/duvidas", label: "Dúvidas" },
  { to: "/minha-primeira-cnh/documentos", label: "Documentos" },
  { to: "/minha-primeira-cnh/custos", label: "Custos" },
  { to: "/minha-primeira-cnh/problemas", label: "Problemas" },
  { to: "/minha-primeira-cnh/links", label: "Links" },
];

export default function CnhPublicHeader() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const detailBackTo = pathname.startsWith("/minha-primeira-cnh/duvidas/")
    ? "/minha-primeira-cnh/duvidas"
    : pathname.startsWith("/minha-primeira-cnh/problemas/")
      ? "/minha-primeira-cnh/problemas"
      : null;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
      <div className="mx-auto max-w-3xl px-4 lg:px-6">
        <div className="flex min-h-16 items-center justify-between gap-2 py-2">
          <div className="flex min-w-0 items-center gap-2">
          {detailBackTo && <button type="button" onClick={() => navigate(detailBackTo)} aria-label="Voltar para a lista" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-muted focus-ring"><ArrowLeft className="h-5 w-5" /></button>}
          <Link to="/minha-primeira-cnh" className="flex min-w-0 items-center gap-2 focus-ring rounded-lg">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Car className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <span className="font-heading text-lg font-semibold text-foreground">
              Minha Primeira CNH
            </span>
          </Link>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/minha-primeira-cnh/login?returnTo=%2Fminha-primeira-cnh%2Fdashboard"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-primary/30 px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary/5 focus-ring"
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              Área do Aluno
            </Link>
            <Link
              to="/minha-primeira-cnh/login?returnTo=%2Fminha-primeira-cnh%2Fonboarding"
              className="hidden sm:inline-flex min-h-[40px] items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-heading font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-ring"
            >
              Começar minha jornada
            </Link>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto border-t border-border/50 py-2">
          {NAV_LINKS.map((link) => {
            const active = pathname.startsWith(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-ring ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-foreground/70 hover:text-primary"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex justify-end gap-4 border-t border-border/40 py-2 text-xs text-muted-foreground">
          <Link to="/privacidade" className="rounded-sm hover:text-primary hover:underline focus-ring">Privacidade</Link>
          <Link to="/termos" className="rounded-sm hover:text-primary hover:underline focus-ring">Termos de Uso</Link>
        </div>
      </div>
    </header>
  );
}