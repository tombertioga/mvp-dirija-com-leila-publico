import ShowcaseSection from "./ShowcaseSection";
import { Button, Footer } from "../index";
import { SITE } from "@/components/leila/site";

function HeaderMock() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card">
      <div className="flex h-[72px] items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <span className="h-8 w-8 rounded-lg bg-primary" />
          <span className="font-heading text-h6 font-semibold text-petrol-700">Logo</span>
        </div>
        <nav className="hidden items-center gap-8 lg:flex">
          {["Início", "Programas", "Sobre", "Contato"].map((l) => (
            <span key={l} className="text-body-sm font-medium text-foreground/80">{l}</span>
          ))}
        </nav>
        <Button size="sm">WhatsApp</Button>
      </div>
    </div>
  );
}

export default function ChromeShow() {
  return (
    <ShowcaseSection
      id="chrome"
      label="05 · Estrutura"
      title="Header e Footer"
      description="Header fixo com logo, menu e CTA. Rodapé institucional em petróleo. Componentes prontos para compor todas as páginas."
    >
      <div>
        <span className="text-caption font-semibold uppercase tracking-[0.18em] text-muted-foreground">Header (fixo)</span>
        <div className="mt-3"><HeaderMock /></div>
      </div>

      <div className="mt-10">
        <span className="text-caption font-semibold uppercase tracking-[0.18em] text-muted-foreground">Footer</span>
        <div className="mt-3 overflow-hidden rounded-2xl">
          <Footer
            brand={
              <div>
                <div className="font-heading text-h4 font-semibold text-primary-foreground">{SITE.name}</div>
                <div className="mt-1 text-body-sm text-primary-foreground/70">{SITE.tagline} · {SITE.city}</div>
                <p className="mt-4 max-w-xs text-body-sm text-primary-foreground/60">Texto temporário descrevendo a marca no rodapé institucional.</p>
              </div>
            }
            columns={[
              { title: "Navegação", content: <NavLinks /> },
              { title: "Contato", content: <ContactLinks /> },
              { title: "Localização", content: <LocationBlock /> },
            ]}
            bottom={
              <>
                <span>© {new Date().getFullYear()} {SITE.name}. Todos os direitos reservados.</span>
                <span>{SITE.city}/SP</span>
              </>
            }
          />
        </div>
      </div>
    </ShowcaseSection>
  );
}

function NavLinks() {
  return (
    <ul className="space-y-3 text-body-sm text-primary-foreground/70">
      <li>Início</li>
      <li>Programas</li>
      <li>Depoimentos</li>
      <li>Contato</li>
    </ul>
  );
}

function ContactLinks() {
  return (
    <ul className="space-y-3 text-body-sm text-primary-foreground/70">
      <li>{SITE.phoneDisplay}</li>
      <li>{SITE.instagram}</li>
      <li>WhatsApp</li>
    </ul>
  );
}

function LocationBlock() {
  return (
    <div className="text-body-sm text-primary-foreground/70">
      <p>{SITE.address}</p>
      <p className="mt-2">{SITE.hours}</p>
    </div>
  );
}