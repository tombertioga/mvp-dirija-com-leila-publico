import { test, expect } from "@playwright/test";

/**
 * E2E — Guia da Primeira Habilitação.
 * Testa navegação entre etapas, accordions e navegação rápida.
 * Apenas leitura: sem cliques em WhatsApp.
 */

test.describe("Guia — 17 etapas", () => {
  test("renderiza a barra de progresso e a timeline", async ({ page }) => {
    await page.goto("/guia-primeira-habilitacao");
    await page.waitForLoadState("networkidle");

    // Barra de progresso mostra "Etapa X de 17"
    await expect(page.getByText(/Etapa \d+ de 17/)).toBeVisible();

    // Timeline com 17 nós clicáveis
    const timelineButtons = page.locator('button[aria-label*="Ir para a etapa"]');
    await expect(timelineButtons).toHaveCount(17);
  });

  test("navegação rápida por seção rola até a seção", async ({ page }) => {
    await page.goto("/guia-primeira-habilitacao");
    await page.waitForLoadState("networkidle");

    // Clicar em "Aulas práticas" na navegação rápida
    const sectionButton = page.getByRole("button", { name: "Aulas práticas", exact: true });
    await sectionButton.click();

    // Aguardar scroll e verificar que a seção ficou visível
    await page.waitForTimeout(800);
    const section = page.locator("#secao-praticas");
    await expect(section).toBeVisible();
  });

  test("botão Próxima avança para a próxima etapa", async ({ page }) => {
    await page.goto("/guia-primeira-habilitacao");
    await page.waitForLoadState("networkidle");

    // Estado inicial: Etapa 1
    await expect(page.getByText(/Etapa 1 de 17/)).toBeVisible();

    // Clicar em Próxima
    await page.getByRole("button", { name: /^Próxima$/ }).click();
    await page.waitForTimeout(800);

    // Deve mostrar Etapa 2
    await expect(page.getByText(/Etapa 2 de 17/)).toBeVisible();
  });

  test("botão Anterior fica desabilitado na etapa 1", async ({ page }) => {
    await page.goto("/guia-primeira-habilitacao");
    await page.waitForLoadState("networkidle");

    const prevButton = page.getByRole("button", { name: /Anterior/i });
    await expect(prevButton).toBeDisabled();
  });
});

test.describe("Guia — FAQ accordion", () => {
  test("abre e fecha perguntas", async ({ page }) => {
    await page.goto("/guia-primeira-habilitacao");
    await page.waitForLoadState("networkidle");

    // Encontrar a seção de FAQ
    const faqSection = page.locator("#faq");
    await expect(faqSection).toBeVisible();

    // O primeiro item começa aberto; verificar o estado inicial e alternar os dois estados.
    const firstQuestion = faqSection.getByRole("button").first();
    await expect(firstQuestion).toHaveAttribute("aria-expanded", "true");

    await firstQuestion.click();
    await expect(firstQuestion).toHaveAttribute("aria-expanded", "false");

    await firstQuestion.click();
    await expect(firstQuestion).toHaveAttribute("aria-expanded", "true");
  });
});