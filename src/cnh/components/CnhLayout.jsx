import { Outlet, NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import BottomNav from "./BottomNav";
import { ArrowLeft, Car } from "lucide-react";
import CnhMobileGestures from "./CnhMobileGestures";

export default function CnhLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const isChildScreen = location.pathname.startsWith("/minha-primeira-cnh/jornada/etapa/");

  function goBack() {
    if (window.history.length > 1) navigate(-1);
    else navigate("/minha-primeira-cnh/jornada", { replace: true });
  }

  return (
    <div className="min-h-screen bg-surface pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-0">
      {/* Cabeçalho compacto para celular */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-xl pt-[env(safe-area-inset-top)] lg:hidden">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          {isChildScreen ? (
            <button type="button" onClick={goBack} aria-label="Voltar" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted focus-ring">
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Car className="h-5 w-5" strokeWidth={2.2} />
            </span>
          )}
          <div className="min-w-0 leading-tight">
            <p className="font-heading text-sm font-semibold text-foreground">Minha Primeira CNH</p>
            <p className="text-xs text-muted-foreground">{isChildScreen ? "Detalhes da etapa" : "Sua jornada, no seu ritmo"}</p>
          </div>
        </div>
      </header>

      {/* Topbar — desktop */}
      <header className="sticky top-0 z-40 hidden border-b border-border bg-background/90 backdrop-blur-md lg:block">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-8">
          <Link to="/minha-primeira-cnh/dashboard" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Car className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <span className="font-heading text-lg font-semibold text-foreground">
              Minha Primeira CNH
            </span>
          </Link>
          <nav className="flex items-center gap-2" aria-label="Navegação principal">
            {[
              { to: "/minha-primeira-cnh/dashboard", label: "Início", end: true },
              { to: "/minha-primeira-cnh/jornada", label: "Jornada" },
              { to: "/minha-primeira-cnh/duvidas", label: "Dúvidas" },
              { to: "/minha-primeira-cnh/perfil", label: "Perfil", end: true },
            ].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-ring ${
                    isActive
                      ? "bg-primary/10 text-primary ring-1 ring-inset ring-primary/20"
                      : "text-foreground/75 hover:bg-muted hover:text-primary"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 sm:py-6 lg:px-8 lg:py-10">
        <CnhMobileGestures>
          <Outlet />
        </CnhMobileGestures>
      </main>

      <BottomNav />
    </div>
  );
}