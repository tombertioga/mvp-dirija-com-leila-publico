import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { Home, Map, HelpCircle, User } from "lucide-react";

const NAV_ITEMS = [
  { label: "Início", to: "/minha-primeira-cnh/dashboard", icon: Home },
  { label: "Jornada", to: "/minha-primeira-cnh/jornada", icon: Map },
  { label: "Dúvidas", to: "/minha-primeira-cnh/ajuda", icon: HelpCircle },
  { label: "Perfil", to: "/minha-primeira-cnh/perfil", icon: User },
];

export default function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const tabRoutes = useRef(Object.fromEntries(NAV_ITEMS.map((item) => [item.label, item.to])));
  const activeItem = NAV_ITEMS.find((item) =>
    location.pathname === item.to || location.pathname.startsWith(item.to + "/") ||
    (item.label === "Jornada" && location.pathname.startsWith("/minha-primeira-cnh/jornada/"))
  );

  // Keep the last route for each tab in memory while the shared layout stays mounted.
  useEffect(() => {
    if (activeItem) tabRoutes.current[activeItem.label] = location.pathname;
  }, [activeItem, location.pathname]);

  function handleTabClick(event, item, isActive) {
    event.preventDefault();
    if (isActive) {
      // Re-tapping the active tab resets that tab to its root, as requested.
      tabRoutes.current[item.label] = item.to;
      navigate(item.to, { replace: true, state: { sectionResetAt: Date.now() } });
    } else {
      // Switching tabs restores its previous route without adding another browser-history entry.
      navigate(tabRoutes.current[item.label] || item.to, { replace: true, state: { tabSwitchAt: Date.now() } });
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border/80 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      aria-label="Navegação principal"
    >
      <div className="mx-auto flex max-w-md items-stretch justify-around px-2 pt-1">
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname === item.to || location.pathname.startsWith(item.to + "/") ||
            (item.label === "Jornada" && location.pathname.startsWith("/minha-primeira-cnh/jornada/"));
          const Icon = item.icon;

          const content = (
            <span className="flex min-h-12 select-none flex-col items-center justify-center gap-1 px-2 py-1.5">
              <Icon
                className={`h-5 w-5 ${isActive ? "text-primary" : "text-muted-foreground"}`}
                strokeWidth={isActive ? 2.2 : 1.8}
              />
              <span className={`text-[11px] font-medium leading-tight ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                {item.label}
              </span>
            </span>
          );

          return (
            <Link
              key={item.label}
              to={item.to}
              onClick={(event) => handleTabClick(event, item, isActive)}
              className="flex flex-1 select-none items-center justify-center rounded-lg focus-ring"
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
            >
              {content}
            </Link>
          );
        })}
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}
