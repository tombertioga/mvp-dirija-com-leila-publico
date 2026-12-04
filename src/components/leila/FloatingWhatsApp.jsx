import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { useSiteConfig } from "@/lib/SiteConfigContext";

/**
 * FloatingWhatsApp — botão flutuante global.
 * Aparece após um pequeno rolamento e, ao cruzar ~30% da página,
 * ganha uma única animação de atenção (nunca repete).
 */
export default function FloatingWhatsApp() {
  const { pathname } = useLocation();
  const { site, whatsappLink } = useSiteConfig();
  const [visible, setVisible] = useState(false);
  const [nudge, setNudge] = useState(false);
  const animated = useRef(false);

  useEffect(() => {
    if (pathname.startsWith("/atlas") || pathname.startsWith("/minha-primeira-cnh")) {
      setVisible(false);
      return;
    }

    const onScroll = () => {
      const scrolled = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) return;
      const ratio = scrolled / max;

      if (scrolled > 120) setVisible(true);

      if (ratio >= 0.3 && !animated.current) {
        animated.current = true;
        setNudge(true);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  if (pathname.startsWith("/atlas") || pathname.startsWith("/minha-primeira-cnh")) return null;

  return (
    <a
      href={whatsappLink(`Olá, Leila! Vi seu site e gostaria de informações sobre as aulas de direção em ${site.city}.`)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar no WhatsApp"
      onAnimationEnd={() => setNudge(false)}
      style={{ marginBottom: 'env(safe-area-inset-bottom)', marginRight: 'env(safe-area-inset-right)' }}
      className={`fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-success text-success-foreground shadow-soft transition-all duration-300 hover:scale-105 focus-ring ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      } ${nudge ? "wa-nudge" : ""}`}
    >
      <MessageCircle className="h-6 w-6" strokeWidth={1.8} />
    </a>
  );
}