import { useMemo, useState } from "react";
import Header from "@/components/leila/Header";
import MarketingPageTransition from "@/components/leila/MarketingPageTransition";
import Footer from "@/components/leila/Footer";
import { Container, SectionHeading } from "@/components/ds/index";
import { GraduationCap, ClipboardCheck, Car, HeartPulse, Scale, FileText, Lightbulb, MapPin } from "lucide-react";
import KnowledgeHero from "@/components/leila/conhecimento/KnowledgeHero";
import Breadcrumb from "@/components/leila/conhecimento/Breadcrumb";
import Pesquisa from "@/components/leila/conhecimento/Pesquisa";
import Filtro from "@/components/leila/conhecimento/Filtro";
import CategoryCard from "@/components/leila/conhecimento/CategoryCard";
import PerguntasFrequentes from "@/components/leila/conhecimento/PerguntasFrequentes";
import CTAWhatsApp from "@/components/leila/conhecimento/CTAWhatsApp";
import GuiaDestaque from "@/components/leila/conhecimento/GuiaDestaque";
import Seo from "@/components/leila/Seo";
import { useSiteConfig } from "@/lib/SiteConfigContext";

const CATEGORIES = [
  { icon: GraduationCap, title: "Primeira Habilitação", description: "O caminho completo, do primeiro contato à CNH.", accent: "#0E7C8B" },
  { icon: ClipboardCheck, title: "Exame Prático", description: "Como se preparar e chegar bem ao dia da prova.", accent: "#2E9B6A" },
  { icon: Car, title: "Baliza", description: "Técnicas de manobra explicadas passo a passo.", accent: "#C77D3A" },
  { icon: HeartPulse, title: "Medo de Dirigir", description: "Caminhos para retomar a confiança ao volante.", accent: "#B05A6E" },
  { icon: Scale, title: "Legislação", description: "Regras de trânsito que fazem parte do seu dia a dia.", accent: "#3A6FA8" },
  { icon: FileText, title: "Documentação", description: "Documentos e prazos do processo da CNH.", accent: "#8A6BB1" },
  { icon: Lightbulb, title: "Dicas da Leila", description: "Conselhos práticos que dou nas aulas.", accent: "#D4A24E" },
  { icon: MapPin, title: "Bertioga", description: "Informações locais para quem dirige por aqui.", accent: "#3FA393" },
];

export default function CentroDeConhecimento() {
  const { site } = useSiteConfig();
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("Todos");
  const categories = useMemo(
    () => CATEGORIES.map((category) => category.title === "Bertioga"
      ? { ...category, title: site.city, description: `Informações locais para quem dirige em ${site.city}.` }
      : category),
    [site.city],
  );
  const filteredCategories = useMemo(() => {
    const term = submittedSearch.trim().toLocaleLowerCase("pt-BR");
    return categories.filter((category) => {
      const matchesCategory = activeCategory === "Todos" || category.title === activeCategory;
      const searchableText = `${category.title} ${category.description}`.toLocaleLowerCase("pt-BR");
      return matchesCategory && (!term || searchableText.includes(term));
    });
  }, [activeCategory, submittedSearch, categories]);

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Centro de Conhecimento | Leila Fraleoni — Bertioga"
        description="Dúvidas frequentes, cuidados importantes e orientações para dirigir com mais tranquilidade. Conteúdo prático da instrutora Leila Fraleoni para alunos de direção."
        path="/centro-de-conhecimento"
        breadcrumbs={[
          { name: "Início", url: "/" },
          { name: "Centro de Conhecimento" },
        ]}
      />
      <Header />
      <MarketingPageTransition>
      <main>
        <KnowledgeHero />
        <Container>
          <Breadcrumb items={[{ label: "Centro de Conhecimento" }]} />

          <div className="space-y-5">
            <Pesquisa
              value={search}
              onChange={setSearch}
              onSubmit={() => setSubmittedSearch(search)}
              onClear={() => { setSearch(""); setSubmittedSearch(""); setActiveCategory("Todos"); }}
            />
            <Filtro value={activeCategory} onChange={setActiveCategory} />
          </div>

          <div className="pt-10 lg:pt-12">
            <GuiaDestaque />
          </div>

          <section className="py-16 lg:py-20">
            <SectionHeading eyebrow="Categorias" title="Explore por assunto." />
            <p className="mt-3 text-body-sm text-muted-foreground" aria-live="polite">
              {filteredCategories.length === CATEGORIES.length && activeCategory === "Todos" && !submittedSearch.trim()
                ? "Escolha um assunto para encontrar orientações relacionadas."
                : `${filteredCategories.length} ${filteredCategories.length === 1 ? "assunto encontrado" : "assuntos encontrados"}`}
            </p>
            {filteredCategories.length > 0 ? (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {filteredCategories.map((c) => (
                  <CategoryCard
                    key={c.title}
                    {...c}
                    count={null}
                    onSelect={() => { setActiveCategory(c.title); setSearch(""); setSubmittedSearch(""); }}
                  />
                ))}
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-10 text-center">
                <p className="font-heading text-h5 font-semibold text-petrol-700">Nenhum assunto encontrado</p>
                <p className="mt-2 text-body-sm text-muted-foreground">Tente outra palavra ou selecione “Todos” para ver os assuntos disponíveis.</p>
                <button type="button" onClick={() => { setSearch(""); setSubmittedSearch(""); setActiveCategory("Todos"); }} className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-primary px-5 font-heading text-body-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-ring">Limpar filtros</button>
              </div>
            )}
          </section>

          <section className="pb-16 lg:pb-20">
            <SectionHeading eyebrow="Dúvidas" title="Perguntas frequentes." />
            <div className="mt-10">
              <PerguntasFrequentes />
            </div>
          </section>

          <section className="pb-24 lg:pb-32">
            <CTAWhatsApp />
          </section>
        </Container>
      </main>
      </MarketingPageTransition>
      <Footer />
    </div>
  );
}