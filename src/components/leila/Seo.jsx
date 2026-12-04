import { useEffect } from "react";
import { useSiteConfig } from "@/lib/SiteConfigContext";

const OG_IMAGE = "https://media.base44.com/images/public/6a760a88f1640a4816a1521f/b0394c194_generated_image.png";

function setMeta(key, content, attr = "name") {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/**
 * Seo — componente reutilizavel para metadados SEO por pagina.
 * Define title, description, canonical, Open Graph e dados estruturados.
 * A canonical usa window.location.origin para funcionar em qualquer dominio.
 * @param {{ title: string, description: string, path?: string, breadcrumbs?: Array<{name: string, url?: string}>, schema?: Record<string, any>, ogType?: string }} props
 */
export default function Seo({
  title,
  description,
  path = "/",
  breadcrumbs,
  schema,
  ogType = "website",
}) {
  const { site } = useSiteConfig();
  const resolvedTitle = title?.replaceAll("Bertioga", site.city);
  const resolvedDescription = description?.replaceAll("Bertioga", site.city);

  useEffect(() => {
    const origin = window.location.origin;
    const canonicalUrl = `${origin}${path}`;

    document.title = resolvedTitle;
    setMeta("description", resolvedDescription);
    setLink("canonical", canonicalUrl);

    setMeta("og:type", ogType, "property");
    setMeta("og:title", resolvedTitle, "property");
    setMeta("og:description", resolvedDescription, "property");
    setMeta("og:url", canonicalUrl, "property");
    setMeta("og:image", OG_IMAGE, "property");

    setMeta("twitter:title", resolvedTitle);
    setMeta("twitter:description", resolvedDescription);
    setMeta("twitter:image", OG_IMAGE);

    const scripts = [];
    const schemas = [];

    if (breadcrumbs) {
      schemas.push({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((b, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: b.name,
          ...(b.url ? { item: `${origin}${b.url}` } : {}),
        })),
      });
    }

    if (schema) {
      schemas.push(schema);
    }

    schemas.forEach((s) => {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.text = JSON.stringify(s);
      document.head.appendChild(script);
      scripts.push(script);
    });

    return () => {
      scripts.forEach((s) => {
        try {
          document.head.removeChild(s);
        } catch (_) {}
      });
    };
  }, [resolvedTitle, resolvedDescription, path, ogType, JSON.stringify(breadcrumbs), JSON.stringify(schema)]);

  return null;
}