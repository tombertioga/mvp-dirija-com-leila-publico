import { useState, useEffect } from "react";
import Header from "@/components/leila/Header";
import MarketingPageTransition from "@/components/leila/MarketingPageTransition";
import Footer from "@/components/leila/Footer";
import ProgramsHero from "@/components/leila/programas/ProgramsHero";
import ProgramsGrid from "@/components/leila/programas/ProgramsGrid";
import ProgramSection from "@/components/leila/programas/ProgramSection";
import ProgramsCTA from "@/components/leila/programas/ProgramsCTA";
import { PROGRAMS, PROGRAM_CATEGORIES } from "@/components/leila/programas/programsData";
import { Container } from "@/components/ds/index";
import Seo from "@/components/leila/Seo";

export default function Programas() {
  const [activeCategory, setActiveCategory] = useState("primeira");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const cat = params.get("cat");
    if (cat && PROGRAM_CATEGORIES.some((c) => c.id === cat)) {
      setActiveCategory(cat);
    }
  }, []);

  const filteredPrograms = PROGRAMS.filter((p) => p.category === activeCategory);

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Programas de Aulas de Direção | Leila Fraleoni — Bertioga"
        description="Primeira habilitação, medo de dirigir, aperfeiçoamento e preparação para exame prático. Conheça os programas de aulas personalizadas da Leila Fraleoni em Bertioga."
        path="/programas"
        breadcrumbs={[
          { name: "Início", url: "/" },
          { name: "Programas" },
        ]}
      />
      <Header />
      <MarketingPageTransition>
      <main>
        <ProgramsHero />

        {/* Category tabs */}
        <section className="bg-surface pb-5 sm:pb-7">
          <Container>
            <div className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row sm:justify-center">
              {PROGRAM_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex-1 rounded-2xl border px-4 py-3 text-left transition-all sm:px-5 sm:py-3.5 ${
                    activeCategory === cat.id
                      ? "border-primary bg-primary text-primary-foreground shadow-soft"
                      : "border-border bg-card text-foreground hover:border-primary/30"
                  }`}
                >
                  <span className="block font-heading text-base font-semibold sm:text-lg">
                    {cat.title}
                  </span>
                  <span className={`mt-1 block text-body-sm ${activeCategory === cat.id ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                    {cat.short}
                  </span>
                </button>
              ))}
            </div>
          </Container>
        </section>

        <ProgramsGrid category={activeCategory} />
        {filteredPrograms.map((p, i) => (
          <ProgramSection
            key={p.id}
            program={p}
            index={i}
            tone={i % 2 === 0 ? "white" : "surface"}
            nextProgram={filteredPrograms[(i + 1) % filteredPrograms.length]}
          />
        ))}
        <ProgramsCTA />
      </main>
      </MarketingPageTransition>
      <Footer />
    </div>
  );
}