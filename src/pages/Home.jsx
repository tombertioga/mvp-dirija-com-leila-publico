import { useEffect } from "react";
import { base44 } from "@/api/base44Client";
import Header from "@/components/leila/Header";
import MarketingPageTransition from "@/components/leila/MarketingPageTransition";
import Hero from "@/components/leila/Hero";
import TrustBar from "@/components/leila/TrustBar";
import Programs from "@/components/leila/Programs";
import HowItWorks from "@/components/leila/HowItWorks";
import FAQ from "@/components/leila/FAQ";
import FinalCTA from "@/components/leila/FinalCTA";
import Footer from "@/components/leila/Footer";
import Seo from "@/components/leila/Seo";

export default function Home() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      localStorage.setItem("partnerRef", ref);
      base44.functions.invoke("registerPartnerVisit", { refCode: ref }).catch(() => {});
      const url = new URL(window.location.href);
      url.searchParams.delete("ref");
      window.history.replaceState({}, "", url.toString());
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title="Leila Fraleoni | Instrutora Particular de Direção em Bertioga"
        description="Aprenda a dirigir com confiança em Bertioga com Leila Fraleoni. Primeira habilitação, exame prático, aperfeiçoamento e apoio para quem tem medo de dirigir."
        path="/"
      />
      <Header />
      <MarketingPageTransition>
      <main>
        <Hero />
        <TrustBar />
        <Programs />
        <HowItWorks />
        <FAQ />
        <FinalCTA />
      </main>
      </MarketingPageTransition>
      <Footer />
    </div>
  );
}