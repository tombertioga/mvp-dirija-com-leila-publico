import { useEffect, useRef, useState } from "react";
import { LoaderCircle, RefreshCw } from "lucide-react";

const PULL_THRESHOLD = 76;
const CNH_GESTURE_ROUTES = [
  "/minha-primeira-cnh/dashboard",
  "/minha-primeira-cnh/jornada",
  "/minha-primeira-cnh/perfil",
  "/minha-primeira-cnh/ajuda",
];

/**
 * Global pull-to-refresh for routes that do not own a data-refresh gesture.
 * The authenticated CNH workspace keeps its existing event-driven implementation.
 */
export default function GlobalPullToRefresh({ children }) {
  const startY = useRef(null);
  const distanceRef = useRef(0);
  const pulling = useRef(false);
  const refreshingRef = useRef(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const isHandledByCnhWorkspace = () => {
      const path = window.location.pathname;
      return CNH_GESTURE_ROUTES.some((route) => path === route || path.startsWith(route + "/"));
    };

    const onTouchStart = (event) => {
      if (isHandledByCnhWorkspace() || window.scrollY > 2 || event.touches.length !== 1 || refreshingRef.current) {
        startY.current = null;
        return;
      }
      startY.current = event.touches[0].clientY;
      distanceRef.current = 0;
      pulling.current = false;
    };

    const onTouchMove = (event) => {
      if (startY.current === null || refreshingRef.current || window.scrollY > 2 || event.touches.length !== 1) return;
      const delta = event.touches[0].clientY - startY.current;
      if (delta > 8) {
        pulling.current = true;
        distanceRef.current = Math.min(100, delta * 0.55);
        setPullDistance(distanceRef.current);
      } else if (delta < 0) {
        pulling.current = false;
        distanceRef.current = 0;
        setPullDistance(0);
      }
    };

    const onTouchEnd = () => {
      if (pulling.current && distanceRef.current >= PULL_THRESHOLD && !refreshingRef.current) {
        refreshingRef.current = true;
        setRefreshing(true);
        // Full navigation refreshes pages backed by either local state or remote data.
        window.location.reload();
      }
      startY.current = null;
      pulling.current = false;
      distanceRef.current = 0;
      setPullDistance(0);
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  return (
    <>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[70] flex justify-center lg:hidden"
        style={{ transform: `translateY(${Math.max(0, pullDistance - 36)}px)`, opacity: refreshing || pullDistance > 8 ? 1 : 0 }}
      >
        <span className="flex h-9 items-center gap-2 rounded-full border border-border bg-background/95 px-4 text-xs font-medium text-foreground shadow-lg backdrop-blur">
          {refreshing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {refreshing ? "Atualizando…" : pullDistance >= PULL_THRESHOLD ? "Solte para atualizar" : "Puxe para atualizar"}
        </span>
      </div>
      {children}
    </>
  );
}
