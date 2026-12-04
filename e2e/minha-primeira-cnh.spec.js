import { test, expect } from "@playwright/test";

/**
 * E2E — Minha Primeira CNH.
 * Valida páginas públicas, responsividade básica e proteção das páginas privadas.
 * Não cria jornada nem altera dados de usuários.
 */

const publicRoutes = [
  { path: "/minha-primeira-cnh", heading: /Vai tirar sua primeira CNH/i },
  { path: "/minha-primeira-cnh/como-funciona", heading: /Como funciona a primeira habilitação/i },
  { path: "/minha-primeira-cnh/como-tirar-primeira-cnh", heading: /Como tirar a primeira CNH/i },
  { path: "/minha-primeira-cnh/duvidas", heading: /Central de Ajuda/i },
  { path: "/minha-primeira-cnh/problemas", heading: /Deu algum problema/i },
  { path: "/minha-primeira-cnh/documentos", heading: /Documentos/i },
  { path: "/minha-primeira-cnh/custos", heading: /Custos/i },
  { path: "/minha-primeira-cnh/links", heading: /Links oficiais/i },
  { path: "/minha-primeira-cnh/login", heading: /Minha Primeira CNH|Entrar/i },
];

test.describe("Minha Primeira CNH — páginas públicas", () => {
  for (const route of publicRoutes) {
    test(`abre ${route.path} com conteúdo principal`, async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
      await expect(page.locator("h1").first()).toContainText(route.heading);
      await expect(page).toHaveTitle(/.+/);
    });
  }
});

test("guia público informa a atualização automática do curso e as condições do reteste teórico", async ({ page }) => {
  await page.goto("/minha-primeira-cnh/como-tirar-primeira-cnh");
  await expect(page.getByText(/Certificados emitidos no app CNH do Brasil a partir de 10\/09\/2026 são atualizados automaticamente/i)).toBeVisible();
  await expect(page.getByText(/a taxa paga pode dar direito a uma segunda tentativa sem nova cobrança/i)).toBeVisible();
});

test.describe("Minha Primeira CNH — responsividade", () => {
  const responsiveRoutes = [
    "/minha-primeira-cnh",
    "/minha-primeira-cnh/como-funciona",
    "/minha-primeira-cnh/duvidas",
    "/minha-primeira-cnh/documentos",
    "/minha-primeira-cnh/custos",
    "/minha-primeira-cnh/links",
  ];

  for (const width of [390, 768, 1440]) {
    for (const path of responsiveRoutes) {
      test(`${path} sem overflow horizontal em ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path);
        await expect(page.locator("h1").first()).toBeVisible();

        const dimensions = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
        }));
        expect(
          dimensions.content,
          `overflow horizontal: conteúdo ${dimensions.content}px, viewport ${dimensions.viewport}px`
        ).toBeLessThanOrEqual(dimensions.viewport + 1);
      });
    }
  }
});

const privateRoutes = [
  "/minha-primeira-cnh/onboarding",
  "/minha-primeira-cnh/dashboard",
  "/minha-primeira-cnh/jornada",
  "/minha-primeira-cnh/jornada/etapa/etapa-inexistente",
  "/minha-primeira-cnh/ajuda",
  "/minha-primeira-cnh/perfil",
];

test.describe("Minha Primeira CNH — proteção de rotas privadas", () => {
  for (const path of privateRoutes) {
    test(`${path} redireciona visitantes não autenticados`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/minha-primeira-cnh\/login$/);
      await expect(page.locator("h1").first()).toBeVisible();
    });
  }
});
