import { test, expect } from "@playwright/test";

/**
 * E2E — Carregamento da Home e elementos públicos.
 * Apenas leitura: sem cliques em WhatsApp, sem reservas, sem pagamentos.
 */

test.describe("Home — carregamento", () => {
  test("manifest PWA referenciado existe e contém a configuração básica", async ({ page }) => {
    const response = await page.request.get("http://localhost:5173/manifest.json");
    expect(response.status()).toBe(200);
    const manifest = await response.json();
    expect(manifest.name).toBe("Dirija com Leila");
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons?.length).toBeGreaterThan(0);
  });

  test("renderiza o hero com título e CTAs", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Leila|Dirija/i);

    // Hero heading
    const heading = page.locator("h1").first();
    await expect(heading).toBeVisible();
    await expect(heading).toContainText(/dirigir/i);

    // WhatsApp CTA presente
    await expect(page.getByRole("link", { name: /Falar com a Leila/i })).toBeVisible();

    // CTA de Programas presente
    await expect(page.getByRole("link", { name: /Conhecer os Programas/i })).toBeVisible();
  });

  test("não possui overflow horizontal em desktop", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
    });
    expect(hasOverflow).toBe(false);
  });

  test("não possui overflow horizontal em mobile (390px)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
    });
    expect(hasOverflow).toBe(false);
  });
});