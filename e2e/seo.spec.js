import { test, expect } from "@playwright/test";

test.describe("SEO e arquivos públicos", () => {
  test("sitemap contém as páginas legais e todos os detalhes públicos indexáveis", async ({ page }) => {
    const response = await page.request.get("http://localhost:5173/sitemap.xml");
    expect(response.status()).toBe(200);
    const xml = await response.text();
    expect(xml).toContain("https://leilainstrutora.com.br/privacidade");
    expect(xml).toContain("https://leilainstrutora.com.br/termos");
    expect(xml.match(/<url>/g)?.length).toBeGreaterThanOrEqual(70);
    expect(xml.match(/<loc>https:\/\/leilainstrutora\.com\.br\/minha-primeira-cnh\/duvidas\/[^<]+<\/loc>/g)?.length).toBe(47);
    expect(xml.match(/<loc>https:\/\/leilainstrutora\.com\.br\/minha-primeira-cnh\/problemas\/[^<]+<\/loc>/g)?.length).toBe(6);
  });

  test("robots.txt exclui a rota privada de ajuda", async ({ page }) => {
    const response = await page.request.get("http://localhost:5173/robots.txt");
    expect(response.status()).toBe(200);
    const robots = await response.text();
    expect(robots).toContain("Disallow: /minha-primeira-cnh/ajuda");
    expect(robots).toContain("Sitemap: https://leilainstrutora.com.br/sitemap.xml");
  });

  test("páginas legais apresentam o conteúdo e links cruzados", async ({ page }) => {
    await page.goto("/privacidade");
    await expect(page.getByRole("heading", { name: "Política de Privacidade" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Termos de Uso" }).last()).toBeVisible();

    await page.goto("/termos");
    await expect(page.getByRole("heading", { name: "Termos de Uso" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Política de Privacidade" }).last()).toBeVisible();
  });
});
