import { useEffect } from "react";
import { useSiteConfig } from "@/lib/SiteConfigContext";

const OG_IMAGE = "https://media.base44.com/images/public/6a760a88f1640a4816a1521f/b0394c194_generated_image.png";

/**
 * GuideSEO — prepara espaço para Title, Description, Schema, Open Graph.
 * Define meta tags e injeta JSON-LD (Article + Breadcrumb) no <head>.
 * Conteúdo provisório.
 */
function setMeta(key, content, attr = "name") {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export default function GuideSEO() {
  const { site } = useSiteConfig();

  useEffect(() => {
    const title = `Como tirar sua CNH em ${site.city} e região | Leila Fraleoni`;
    const description =
      `Passo a passo da primeira habilitação em ${site.city} e região: do App CNH do Brasil ao exame prático, com as etapas explicadas para quem nunca tirou CNH.`;

    document.title = title;
    setMeta("description", description);

    // Canonical — usa o dominio atual (provisorio ou definitivo)
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", `${window.location.origin}/guia-primeira-habilitacao`);

    const canonicalUrl = `${window.location.origin}/guia-primeira-habilitacao`;
    setMeta("og:title", title, "property");
    setMeta("og:description", description, "property");
    setMeta("og:type", "article", "property");
    setMeta("og:site_name", "Leila Fraleoni", "property");
    setMeta("og:url", canonicalUrl, "property");
    setMeta("og:image", OG_IMAGE, "property");
    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:title", title);
    setMeta("twitter:description", description);
    setMeta("twitter:image", OG_IMAGE);

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.text = JSON.stringify([
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: title,
        description,
        author: { "@type": "Person", name: "Leila Fraleoni" },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Início", item: window.location.origin + "/" },
          { "@type": "ListItem", position: 2, name: `Como tirar sua CNH em ${site.city} e região` },
        ],
      },
    ]);
    document.head.appendChild(script);

    return () => {
      document.head.removeChild(script);
    };
  }, [site.city]);

  return null;
}