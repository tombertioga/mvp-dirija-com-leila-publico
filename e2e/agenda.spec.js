import { test, expect } from "@playwright/test";

function getDateParts(date) {
  return Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  );
}

function getMockSlot() {
  const start = new Date(Date.now() + 36 * 60 * 60 * 1000);
  const { year, month, day } = getDateParts(start);
  const date = `${year}-${month}-${day}`;
  const monthName = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    month: "long",
  }).format(start);
  const weekday = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "long",
  }).format(start);
  const readableDate = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(start);
  const hourLabel = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(start);

  return {
    start: start.toISOString(),
    date,
    dayNum: Number(day),
    monthName,
    year: Number(year),
    month: Number(month) - 1,
    day: {
      date,
      weekday,
      readableDate,
      slots: [{ start: start.toISOString(), hourLabel }],
    },
  };
}

test.describe("Agenda — solicitação de horários (disponibilidade simulada)", () => {
  test("não aceita menores de 18 anos e monta o link de WhatsApp quando o formulário é válido", async ({ page }) => {
    // Toda disponibilidade é simulada no navegador; o teste não chama o calendário real.
    const mockSlot = getMockSlot();
    await page.route("**/apps/*/functions/googleCalendarAvailability", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ days: [mockSlot.day] }),
      });
    });

    await page.goto("/agenda");
    await expect(page.getByRole("heading", { name: "Escolha seus horários" })).toBeVisible();

    const currentMonthName = new Intl.DateTimeFormat("pt-BR", {
      timeZone: "America/Sao_Paulo",
      month: "long",
    }).format(new Date());
    const currentParts = getDateParts(new Date());
    if (currentParts.year !== String(mockSlot.year) || currentParts.month !== String(mockSlot.month + 1).padStart(2, "0")) {
      await page.getByRole("button", { name: "Próximo mês" }).click();
    } else {
      await expect(page.getByRole("heading", { name: new RegExp(currentMonthName, "i") })).toBeVisible();
    }

    const dayButton = page.getByRole("button", {
      name: new RegExp(`${mockSlot.dayNum} de ${mockSlot.monthName}, 1 horário disponível`, "i"),
    });
    await expect(dayButton).toBeVisible();
    await dayButton.click();

    await page.getByRole("button", { name: new RegExp(`${mockSlot.day.slots[0].hourLabel}, disponível`, "i") }).click();

    await page.getByLabel("Nome completo").fill("Maria da Silva");
    await page.getByLabel("Endereço").fill("Rua das Flores, 123");
    await page.getByLabel("Idade").fill("17");

    const disabledCta = page.locator('a[aria-disabled="true"]').filter({ hasText: "Selecione horários e dados" });
    await expect(disabledCta).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByLabel("Idade")).toHaveAttribute("min", "18");
    await expect(page.getByText("Informe uma idade inteira entre 18 e 100 anos.")).toBeVisible();

    await page.getByLabel("Idade").fill("18");
    const whatsappCta = page.getByRole("link", { name: "Consultar valores pelo WhatsApp" });
    await expect(whatsappCta).toHaveAttribute("aria-disabled", "false");

    const href = await whatsappCta.getAttribute("href");
    expect(href).toContain("wa.me/");
    const message = new URL(href).searchParams.get("text") || "";
    expect(message).toContain("Maria da Silva");
    expect(message).toContain("Rua das Flores, 123");
    expect(message).toContain("Idade: 18");
    expect(message).toContain(mockSlot.day.slots[0].hourLabel);
  });
});
