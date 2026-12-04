import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LoaderCircle, RefreshCw } from "lucide-react";

const PULL_THRESHOLD = 76;

/** Mobile-only pull-to-refresh and route transitions for the CNH area. */
export default function CnhMobileGestures({ children }) {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const touchStartY = useRef(null);
  const pulling = useRef(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const onTouchStart = (event) => {
      if (window.scrollY <= 2 && event.touches.length === 1 && !refreshing) {
        touchStartY.current = event.touches[0].clientY;
        pulling.current = false;
      } else {
        touchStartY.current = null;
      }
    };
    const onTouchMove = (event) => {
      if (touchStartY.current === null || refreshing || window.scrollY > 2) return;
      const delta = event.touches[0].clientY - touchStartY.current;
      if (delta > 8) {
        pulling.current = true;
        setPullDistance(Math.min(100, delta * 0.55));
      }
    };
    const onTouchEnd = () => {
      if (pulling.current && pullDistance >= PULL_THRESHOLD && !refreshing) {
        setRefreshing(true);
        window.dispatchEvent(new CustomEvent("cnh:pull-to-refresh"));
        // Pages signal completion; the timeout is a defensive fallback for pages without refresh handlers.
        window.setTimeout(() => setRefreshing(false), 1800);
      }
      touchStartY.current = null;
      pulling.current = false;
      setPullDistance(0);
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    const onRefreshDone = () => setRefreshing(false);
    window.addEventListener("cnh:refresh-complete", onRefreshDone);
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("cnh:refresh-complete", onRefreshDone);
    };
  }, [pullDistance, refreshing]);

  return (
    <>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 top-14 z-[60] flex justify-center lg:hidden"
        style={{ transform: `translateY(${Math.max(0, pullDistance - 36)}px)`, opacity: refreshing || pullDistance > 8 ? 1 : 0 }}
      >
        <span className="flex h-9 items-center gap-2 rounded-full border border-border bg-background/95 px-4 text-xs font-medium text-foreground shadow-lg backdrop-blur">
          {refreshing ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {refreshing ? "Atualizando…" : pullDistance >= PULL_THRESHOLD ? "Solte para atualizar" : "Puxe para atualizar"}
        </span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -5 }}
          transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
