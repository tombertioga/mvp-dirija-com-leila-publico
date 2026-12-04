import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, ChevronRight, UserRound, MessageCircle } from "lucide-react";
import { useSiteConfig } from "@/lib/SiteConfigContext";
import WhatsAppButton from "./WhatsAppButton";
import { Image } from "@/components/ui/image";
import { useAuth } from "@/lib/AuthContext";

export default function Header() {
  const { whatsappLink } = useSiteConfig();
  const location = useLocation();
  const navigate = useNavigate();
  const showMobileBack = location.pathname !== "/";
  const handleMobileBack = () => {
    const historyIndex = window.history.state?.idx;
    if (typeof historyIndex === "number" && historyIndex > 0) navigate(-1);
    else navigate("/", { replace: true });
  };
  const { isAuthenticated } = useAuth();
  const studentAreaUrl = isAuthenticated ? "/minha-primeira-cnh/dashboard" : "/minha-primeira-cnh/login?returnTo=%2Fminha-primeira-cnh%2Fdashboard";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  const NAV = [
    { label: "Como funciona", href: "/#como-funciona" },
    { label: "Primeira CNH", to: "/minha-primeira-cnh", highlight: true },
    { label: "Programas", to: "/programas" },
    { label: "Agenda", to: "/agenda" },
    { label: "A Leila", to: "/a-leila" },
    { label: "Dúvidas", to: "/duvidas" },
    { label: "Conhecimento", to: "/centro-de-conhecimento" },
    { label: "Contato", href: whatsappLink("Olá, Leila! Gostaria de conversar."), external: true },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-background/85 backdrop-blur-md border-b border-border shadow-[0_1px_0_0_rgba(11,61,71,0.04)]"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6 transition-all duration-300 lg:px-10">
        {/* Logo */}
        <a href="#topo" className="flex items-center gap-2.5">
          <Image
            src="https://media.base44.com/images/public/6a760a88f1640a4816a1521f/13c494ceb_ChatGPTImage8deagode202608_23_18.png"
            fittingType="fit"
            alt="Leila Fraleoni — Instrutora Particular de Direção"
            className="block h-12 w-12 sm:h-16 sm:w-16"
          />
        </a>

        {/* Nav desktop */}
        <nav className="hidden items-center gap-8 lg:flex">
          {NAV.map((item) =>
            item.to ? (
              <Link key={item.to} to={item.to} className={`text-sm font-medium transition-colors hover:text-petrol ${item.highlight ? "font-semibold text-petrol" : "text-foreground/80"}`}>
                {item.label}
              </Link>
            ) : (
              <a key={item.href} href={item.href} target={item.external ? "_blank" : undefined} rel={item.external ? "noopener noreferrer" : undefined} className="text-sm font-medium text-foreground/80 transition-colors hover:text-petrol">
                {item.label}
              </a>
            )
          )}
        </nav>

        {/* CTA desktop */}
        <div className="hidden lg:flex items-center gap-3">
          <Link to={studentAreaUrl} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-petrol px-4 py-2 text-sm font-semibold text-petrol transition-colors hover:bg-petrol/10 focus-ring">
            <UserRound className="h-4 w-4" aria-hidden="true" />
            {isAuthenticated ? "Minha área" : "Área do Aluno"}
          </Link>
          <WhatsAppButton className="px-6 py-3 text-sm" message="Olá! Vim pelo site e gostaria de conversar.">
            WhatsApp
          </WhatsAppButton>
        </div>

        {/* Mobile actions */}
        <div className="flex items-center gap-1.5 lg:hidden">
          {showMobileBack && (
            <button
              type="button"
              aria-label="Voltar à página anterior"
              onClick={handleMobileBack}
              className="flex h-11 w-11 items-center justify-center rounded-full text-petrol focus-ring"
            >
              <ChevronRight className="h-5 w-5 rotate-180" aria-hidden="true" />
            </button>
          )}
          <a
            href={whatsappLink("Olá! Vim pelo site e gostaria de conversar.")}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Falar no WhatsApp"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-success/10 text-success transition-colors hover:bg-success/20 focus-ring"
          >
            <MessageCircle className="h-5 w-5" strokeWidth={1.75} />
          </a>
          <button
            type="button"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
            aria-controls="menu-mobile-institucional"
            onClick={() => setOpen((v) => !v)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-petrol focus-ring"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div id="menu-mobile-institucional" className="border-t border-border bg-background lg:hidden">
          <nav aria-label="Navegação principal móvel" className="mx-auto flex max-w-7xl flex-col px-6 py-4">
            {NAV.map((item) =>
              item.to ? (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between border-b border-border py-4 text-base font-medium text-foreground/90"
                >
                  {item.label}
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between border-b border-border py-4 text-base font-medium text-foreground/90"
                >
                  {item.label}
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </a>
              )
            )}
            <div className="pt-5 space-y-3">
              <Link to={studentAreaUrl} onClick={() => setOpen(false)} className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-petrol px-4 py-3 text-sm font-semibold text-white focus-ring">
                <UserRound className="h-4 w-4" aria-hidden="true" />
                {isAuthenticated ? "Minha área" : "Entrar na Área do Aluno"}
              </Link>
              <WhatsAppButton className="w-full" message="Olá! Vim pelo site e gostaria de conversar.">
                Falar no WhatsApp
              </WhatsAppButton>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}