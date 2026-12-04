import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import Container from "./Container";

/**
 * Navbar — barra de navegação institucional reutilizável.
 * - Logo (slot) à esquerda, links (array) ao centro, CTA (slot) à direita.
 * - Transparente → branco fosco (backdrop-blur) ao rolar.
 * - Menu mobile com overlay.
 */
/** @param {{ logo?: React.ReactNode, links?: Array<{href: string, label: string}>, cta?: React.ReactNode }} props */
export default function Navbar({ logo, links = [], cta }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled ? "bg-card/85 backdrop-blur-md border-b border-border shadow-card" : "bg-transparent"
      }`}
    >
      <Container className="flex h-[72px] items-center justify-between">
        <div className="flex items-center">{logo}</div>

        <nav className="hidden items-center gap-8 lg:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="text-body-sm font-medium text-foreground/80 transition-colors hover:text-petrol-700 focus-ring rounded-sm">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="hidden lg:block">{cta}</div>

        <button
          type="button"
          aria-label="Abrir menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-11 w-11 items-center justify-center rounded-full text-petrol-700 focus-ring lg:hidden"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </Container>

      {open && (
        <div className="border-t border-border bg-card lg:hidden">
          <Container className="flex flex-col py-3">
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="border-b border-border py-4 text-body font-medium text-foreground/90">
                {l.label}
              </a>
            ))}
            {cta && <div className="pt-4">{cta}</div>}
          </Container>
        </div>
      )}
    </header>
  );
}