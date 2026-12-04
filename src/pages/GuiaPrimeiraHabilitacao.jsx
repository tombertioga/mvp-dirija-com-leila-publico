import Header from "@/components/leila/Header";
import MarketingPageTransition from "@/components/leila/MarketingPageTransition";
import Footer from "@/components/leila/Footer";
import { Container } from "@/components/ds/index";
import GuideSEO from "@/components/leila/guia/GuideSEO";
import Breadcrumb from "@/components/leila/guia/Breadcrumb";
import GuideHero from "@/components/leila/guia/GuideHero";
import GuideOverview from "@/components/leila/guia/GuideOverview";
import GuideStepsFlow from "@/components/leila/guia/GuideStepsFlow";
import GuideCost from "@/components/leila/guia/GuideCost";

import GuideFAQ from "@/components/leila/guia/GuideFAQ";
import GuideNextGuides from "@/components/leila/guia/GuideNextGuides";
import GuideMetaFooter from "@/components/leila/guia/GuideMetaFooter";
import GuideCTA from "@/components/leila/guia/GuideCTA";

export default function GuiaPrimeiraHabilitacao() {
  return (
    <div className="min-h-screen bg-background">
      <GuideSEO />
      <Header />
      <MarketingPageTransition>
      <main>
        <GuideHero />
        <Container>
          <Breadcrumb />
          <GuideOverview />
          <GuideStepsFlow />
          <GuideCost />
          <GuideFAQ />
          <GuideNextGuides />
          <GuideMetaFooter />
        </Container>
        <GuideCTA />
      </main>
      </MarketingPageTransition>
      <Footer />
    </div>
  );
}