import Header from "@/components/leila/Header";
import MarketingPageTransition from "@/components/leila/MarketingPageTransition";
import Footer from "@/components/leila/Footer";
import FinalCTA from "@/components/leila/FinalCTA";
import HeroALeila from "@/components/leila/aleila/HeroALeila";
import MyStory from "@/components/leila/aleila/MyStory";
import TeachingPillars from "@/components/leila/aleila/TeachingPillars";
import LeilaFAQ from "@/components/leila/aleila/LeilaFAQ";
import Seo from "@/components/leila/Seo";

export default function ALeila() {
  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Sobre Leila Fraleoni | Instrutora Particular de Direção em Bertioga"
        description="Conheça Leila Fraleoni, instrutora de direção com mais de 12 anos de experiência em Bertioga. Metodologia humana, paciente e personalizada para cada aluno."
        path="/a-leila"
        breadcrumbs={[
          { name: "Início", url: "/" },
          { name: "A Leila" },
        ]}
      />
      <Header />
      <MarketingPageTransition>
      <main>
        <HeroALeila />
        <MyStory />
        <TeachingPillars />
        <LeilaFAQ />
        <FinalCTA />
      </main>
      </MarketingPageTransition>
      <Footer />
    </div>
  );
}