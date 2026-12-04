import { test, expect } from "@playwright/test";

/**
 * E2E — Navegação SPA (sem reload completo) e rotas públicas.
 * Valida que cliques em links internos não recarregam a página.
 */

test.describe("Navegação SPA", () => {
  test("Home → Programas navega sem reload", async ({ page }) => {
    let documentNavigationCount = 0;
    page.on("request", (request) => {
      if (request.isNavigationRequest() && request.resourceType() === "document") {
        documentNavigationCount++;
      }
    });

    await page.goto("/");
    documentNavigationCount = 0; // desconsiderar a navegação inicial

    // Clicar no CTA "Conhecer os Programas"
    await page.getByRole("link", { name: /Conhecer os Programas/i }).click();
    await page.waitForURL("**/programas");

    // Confirma que a URL mudou
    expect(page.url()).toContain("/programas");

    // Navegação SPA não deve solicitar outro documento HTML.
    expect(documentNavigationCount).toBe(0);
  });

  test("Home → Primeira CNH navega sem reload", async ({ page }) => {
    let documentNavigationCount = 0;
    page.on("request", (request) => {
      if (request.isNavigationRequest() && request.resourceType() === "document") {
        documentNavigationCount++;
      }
    });

    await page.goto("/");
    documentNavigationCount = 0;

    await page.getByRole("link", { name: /primeira CNH/i }).first().click();
    await page.waitForURL("**/minha-primeira-cnh");

    expect(page.url()).toContain("/minha-primeira-cnh");
    expect(documentNavigationCount).toBe(0);
  });
});

test.describe("Rotas públicas acessíveis", () => {
  const publicRoutes = [
    { path: "/a-leila", title: /Leila/i },
    { path: "/programas", heading: /Programas/i },
    { path: "/agenda", heading: /Agenda|horários/i },
    { path: "/duvidas", heading: /Dúvidas|perguntas/i },
    { path: "/guia-primeira-habilitacao", heading: /Guia|CNH|habilitação/i },
    { path: "/centro-de-conhecimento", heading: /Conhecimento|artigos/i },
    { path: "/minha-primeira-cnh", heading: /CNH|primeira/i },
    { path: "/privacidade", heading: /Política de Privacidade/i },
    { path: "/termos", heading: /Termos de Uso/i },
  ];

  for (const route of publicRoutes) {
    test(`rota ${route.path} carrega sem erro`, async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
    });
  }

  test("rota inexistente mostra 404", async ({ page }) => {
    await page.goto("/rota-que-nao-existe-xyz");
    await expect(page.locator("body")).toContainText(/404|não encontrada|página não existe/i);
  });
});