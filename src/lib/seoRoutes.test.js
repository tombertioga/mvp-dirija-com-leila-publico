import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const readProjectFile = (relativePath) =>
  readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), "utf8");

const appSource = readProjectFile("../App.jsx");
const privacySource = readProjectFile("../pages/Privacidade.jsx");
const termsSource = readProjectFile("../pages/Termos.jsx");
const sitemapSource = readProjectFile("../../public/sitemap.xml");
const robotsSource = readProjectFile("../../public/robots.txt");

const sitemapUrls = [...sitemapSource.matchAll(/<loc>(.*?)<\/loc>/g)].map(
  ([, url]) => url.trim(),
);

describe("regressão SEO — rotas legais e sitemap", () => {
  it("mantém as rotas públicas de privacidade e termos registradas no roteador", () => {
    expect(appSource).toContain('<Route path="/privacidade" element={<Privacidade />} />');
    expect(appSource).toContain('<Route path="/termos" element={<Termos />} />');
    expect(privacySource).toContain('path="/privacidade"');
    expect(termsSource).toContain('path="/termos"');
  });

  it("inclui as páginas legais no sitemap público", () => {
    expect(sitemapUrls).toContain("https://leilainstrutora.com.br/privacidade");
    expect(sitemapUrls).toContain("https://leilainstrutora.com.br/termos");
  });

  it("não contém URLs duplicadas no sitemap", () => {
    expect(new Set(sitemapUrls).size).toBe(sitemapUrls.length);
  });

  it("mantém cobertura das páginas públicas de conteúdo no sitemap", () => {
    expect(sitemapUrls.length).toBeGreaterThanOrEqual(70);
    expect(sitemapUrls).toContain(
      "https://leilainstrutora.com.br/minha-primeira-cnh/duvidas",
    );
    expect(sitemapUrls).toContain(
      "https://leilainstrutora.com.br/minha-primeira-cnh/problemas",
    );
    expect(sitemapUrls.some((url) => /\/duvidas\/[^/]+$/.test(url))).toBe(true);
    expect(sitemapUrls.some((url) => /\/problemas\/[^/]+$/.test(url))).toBe(true);
  });

  it("não indexa rotas privadas da jornada CNH", () => {
    expect(sitemapUrls.some((url) => /\/minha-primeira-cnh\/(login|onboarding|dashboard|jornada|perfil)(\/|$)/.test(url))).toBe(false);
    expect(robotsSource).toContain("Sitemap: https://leilainstrutora.com.br/sitemap.xml");
    expect(robotsSource).toContain("Disallow: /minha-primeira-cnh/dashboard");
    expect(robotsSource).toContain("Disallow: /minha-primeira-cnh/jornada");
  });
});
