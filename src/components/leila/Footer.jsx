import { Phone, MessageCircle, Instagram, Facebook, MapPin, Clock, MapPinned } from "lucide-react";
import { Link } from "react-router-dom";
import { useSiteConfig } from "@/lib/SiteConfigContext";
import { Image } from "@/components/ui/image";

export default function Footer() {
  const { site, whatsappLink } = useSiteConfig();
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="mx-auto max-w-7xl px-6 py-10 sm:py-16 lg:px-10 lg:py-20 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        {/* topo do rodapé */}
        <div className="grid grid-cols-1 gap-8 sm:gap-12 lg:grid-cols-12 lg:gap-10">
          {/* marca */}
          <div className="lg:col-span-4">
            <div className="rounded-xl bg-white px-5 py-3">
              <Image
                src="https://media.base44.com/images/public/6a760a88f1640a4816a1521f/13c494ceb_ChatGPTImage8deagode202608_23_18.png"
                fittingType="fit"
                alt="Leila Fraleoni — Instrutora Particular de Direção"
                className="block h-16 w-16 sm:h-20 sm:w-20"
              />
            </div>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-primary-foreground/70">
              Educação no trânsito humana e personalizada em {site.city} e
              região.
            </p>
          </div>

          {/* contato */}
          <div className="lg:col-span-3">
            <h3 className="font-heading text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/60">
              Contato
            </h3>
            <ul className="mt-5 space-y-4 text-base">
              <li>
                <a href={`tel:+${site.whatsappNumber}`} className="flex items-center gap-3 text-primary-foreground/90 transition-colors hover:text-white focus-ring rounded-sm">
                  <Phone className="h-5 w-5 text-primary-foreground/60" strokeWidth={1.6} />
                  {site.phoneDisplay}
                </a>
              </li>
              <li>
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-primary-foreground/90 transition-colors hover:text-white focus-ring rounded-sm">
                  <MessageCircle className="h-5 w-5 text-primary-foreground/60" strokeWidth={1.6} />
                  WhatsApp
                </a>
              </li>
              <li className="hidden sm:list-item">
                <a href={site.instagramUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-primary-foreground/90 transition-colors hover:text-white focus-ring rounded-sm">
                  <Instagram className="h-5 w-5 text-primary-foreground/60" strokeWidth={1.6} />
                  {site.instagram}
                </a>
              </li>
              <li className="hidden sm:list-item">
                <a href={site.facebookUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-primary-foreground/90 transition-colors hover:text-white focus-ring rounded-sm">
                  <Facebook className="h-5 w-5 text-primary-foreground/60" strokeWidth={1.6} />
                  {site.facebook}
                </a>
              </li>
            </ul>
          </div>

          {/* localização */}
          <div className="hidden sm:block lg:col-span-2">
            <h3 className="font-heading text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/60">
              Atendimento
            </h3>
            <ul className="mt-5 space-y-4 text-base text-primary-foreground/80">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary-foreground/60" strokeWidth={1.6} />
                <span>{site.address}</span>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary-foreground/60" strokeWidth={1.6} />
                <span>{site.hours}</span>
              </li>
            </ul>
          </div>

          {/* navegação */}
          <div className="lg:col-span-3">
            <h3 className="font-heading text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground/60">
              Navegação
            </h3>
            <ul className="mt-5 space-y-3 text-base">
              <li><Link to="/" className="text-primary-foreground/80 transition-colors hover:text-white focus-ring rounded-sm">Início</Link></li>
              <li><Link to="/a-leila" className="text-primary-foreground/80 transition-colors hover:text-white focus-ring rounded-sm">A Leila</Link></li>
              <li><Link to="/programas" className="text-primary-foreground/80 transition-colors hover:text-white focus-ring rounded-sm">Programas</Link></li>
              <li><Link to="/duvidas" className="text-primary-foreground/80 transition-colors hover:text-white focus-ring rounded-sm">Dúvidas</Link></li>
              <li className="hidden sm:list-item"><Link to="/guia-primeira-habilitacao" className="text-primary-foreground/80 transition-colors hover:text-white focus-ring rounded-sm">Guia da Primeira Habilitação</Link></li>
              <li className="hidden sm:list-item"><Link to="/minha-primeira-cnh" className="text-primary-foreground/80 transition-colors hover:text-white focus-ring rounded-sm">Primeira CNH</Link></li>
              <li className="hidden sm:list-item"><Link to="/centro-de-conhecimento" className="text-primary-foreground/80 transition-colors hover:text-white focus-ring rounded-sm">Centro de Conhecimento</Link></li>
            </ul>
          </div>
        </div>

        {/* base */}
        <div className="mt-8 sm:mt-14 flex flex-col items-center justify-between gap-4 border-t border-primary-foreground/15 pt-8 text-sm text-primary-foreground/60 sm:flex-row">
          <p>© {new Date().getFullYear()} {site.name}. Todos os direitos reservados.</p>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:justify-end">
            <Link to="/privacidade" className="text-primary-foreground/70 transition-colors hover:text-white focus-ring rounded-sm">
              Privacidade
            </Link>
            <Link to="/termos" className="text-primary-foreground/70 transition-colors hover:text-white focus-ring rounded-sm">
              Termos de Uso
            </Link>
            <Link to="/atlas" className="inline-flex min-h-[44px] items-center rounded-sm px-1 text-primary-foreground/70 transition-colors hover:text-white focus-ring">
              Atlas
            </Link>
            <p className="flex items-center gap-2">
              <MapPinned className="h-4 w-4" strokeWidth={1.6} />
              {site.city} · SP
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}