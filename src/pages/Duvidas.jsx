import Header from "@/components/leila/Header";
import MarketingPageTransition from "@/components/leila/MarketingPageTransition";
import Footer from "@/components/leila/Footer";
import DuvidasHero from "@/components/leila/duvidas/DuvidasHero";
import DuvidasContent from "@/components/leila/duvidas/DuvidasContent";
import FinalCTA from "@/components/leila/FinalCTA";
import Seo from "@/components/leila/Seo";

export default function Duvidas() {
  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Dúvidas Frequentes | Leila Fraleoni — Aulas de Direção em Bertioga"
        description="Tire suas dúvidas sobre primeira habilitação, exame prático, medo de dirigir e aperfeiçoamento. Perguntas e respostas organizadas por categoria."
        path="/duvidas"
        breadcrumbs={[
          { name: "Início", url: "/" },
          { name: "Dúvidas" },
        ]}
      />
      <Header />
      <MarketingPageTransition>
      <main>
        <DuvidasHero />
        <DuvidasContent />
        <FinalCTA />
      </main>
      </MarketingPageTransition>
      <Footer />
    </div>
  );
}