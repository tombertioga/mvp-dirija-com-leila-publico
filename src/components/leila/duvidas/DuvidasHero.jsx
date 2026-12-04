import { Container } from "@/components/ds/index";
import { HelpCircle } from "lucide-react";
import { useSiteConfig } from "@/lib/SiteConfigContext";

export default function DuvidasHero() {
  const { site } = useSiteConfig();

  return (
    <section id="topo" className="bg-surface pt-24 pb-10 sm:pt-28 sm:pb-12 lg:pt-32 lg:pb-14">
      <Container>
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-caption font-medium uppercase tracking-[0.16em] text-petrol shadow-card">
            <HelpCircle className="h-4 w-4" strokeWidth={1.6} />
            Perguntas e respostas
          </span>

          <h1 className="mt-5 font-heading text-[2rem] font-bold leading-[1.1] tracking-tight text-petrol text-balance sm:mt-6 sm:text-h1">
            Dúvidas frequentes sobre aulas de direção em {site.city}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-body leading-relaxed text-muted-foreground text-pretty sm:mt-5 sm:text-body-lg">
            Reunimos as perguntas mais comuns, separadas por categoria, para
            você encontrar rapidamente o que precisa.
          </p>
        </div>
      </Container>
    </section>
  );
}