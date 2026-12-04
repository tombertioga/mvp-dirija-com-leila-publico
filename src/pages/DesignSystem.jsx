import ColorsShow from "@/components/ds/show/ColorsShow";
import TypographyShow from "@/components/ds/show/TypographyShow";
import ButtonsShow from "@/components/ds/show/ButtonsShow";
import ComponentsShow from "@/components/ds/show/ComponentsShow";
import ChromeShow from "@/components/ds/show/ChromeShow";
import { Navbar, Button } from "@/components/ds/index";
import Container from "@/components/ds/Container";
import { SITE } from "@/components/leila/site";

const NAV_LINKS = [
  { href: "#cores", label: "Cores" },
  { href: "#tipografia", label: "Tipografia" },
  { href: "#botoes", label: "Botões" },
  { href: "#componentes", label: "Componentes" },
  { href: "#chrome", label: "Estrutura" },
];

export default function DesignSystem() {
  return (
    <div className="min-h-screen bg-background pt-[72px]">
      <Navbar
        logo={
          <a href="/" className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg bg-primary" />
            <span className="font-heading text-h6 font-semibold text-petrol-700">{SITE.name}</span>
          </a>
        }
        links={NAV_LINKS}
        cta={<Button as="a" href="/" variant="outline" size="sm">Ver site</Button>}
      />
      <header className="border-b border-border/60 bg-surface">
        <Container className="py-16 lg:py-20">
          <span className="text-overline font-semibold uppercase text-muted-foreground">Sprint 01 · Fundação</span>
          <h1 className="mt-3 font-heading text-display font-semibold text-petrol-700 text-balance">
            Design System
          </h1>
          <p className="mt-4 max-w-2xl text-body-lg text-muted-foreground text-pretty">
            Guia visual da plataforma {SITE.name}. Tokens, tipografia e componentes reutilizáveis que sustentam toda a expansão futura.
          </p>
          <nav className="mt-8 flex flex-wrap gap-2">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} className="rounded-full border border-border/60 bg-card px-4 py-2 text-caption font-medium text-petrol-700 hover:border-primary/40">
                {l.label}
              </a>
            ))}
          </nav>
        </Container>
      </header>

      <ColorsShow />
      <TypographyShow />
      <ButtonsShow />
      <ComponentsShow />
      <ChromeShow />
    </div>
  );
}