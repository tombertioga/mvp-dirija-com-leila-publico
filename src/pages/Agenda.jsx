import Header from "@/components/leila/Header";
import MarketingPageTransition from "@/components/leila/MarketingPageTransition";
import Disponibilidade from "@/components/leila/Disponibilidade";
import FinalCTA from "@/components/leila/FinalCTA";
import Footer from "@/components/leila/Footer";
import Seo from "@/components/leila/Seo";

export default function Agenda() {
  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Agenda de Horários | Leila Fraleoni — Bertioga"
        description="Veja os horários disponíveis em tempo real e reserve sua aula de direção com Leila Fraleoni em Bertioga."
        path="/agenda"
      />
      <Header />
      <MarketingPageTransition>
      <main>
        <Disponibilidade />
        <FinalCTA />
      </main>
      </MarketingPageTransition>
      <Footer />
    </div>
  );
}