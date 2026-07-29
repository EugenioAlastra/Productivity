import { expect, test, type Page } from "@playwright/test";

async function onboard(page: Page) {
  await page.goto("/");
  await page.getByLabel(/Nombre o apodo|Name or nickname/).fill("Alex");
  await page.getByLabel(/Primera área|First area/).fill("Estudios");
  await page
    .getByLabel(/Resultado final|Quarterly final/)
    .fill("Cerrar el trimestre con avances concretos");
  await page
    .getByRole("button", { name: /Entrar a Productivity|Enter Productivity/ })
    .click();
  await expect(page.getByRole("heading", { name: /Alex/ })).toBeVisible();
}

async function openMore(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: /Más|More/ }).click();
}

test("navegación simplificada no expone Tasks, Calendar ni Google", async ({
  page,
  isMobile,
}) => {
  await onboard(page);
  await expect(
    page.getByRole("button", {
      name: /Tasks|Tareas|Calendar|Calendario|Google/,
    }),
  ).toHaveCount(0);
  await openMore(page, isMobile);
  await expect(
    page.getByRole("button", { name: /Goals|Objetivos/ }).last(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Finance|Finanzas/ }),
  ).toBeVisible();
});

test("Today completa y desmarca únicamente hábitos programados", async ({
  page,
}) => {
  await onboard(page);
  await page.getByRole("button", { name: /Create habit|Crear hábito/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Leer");
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  const habit = page.getByRole("button", { name: /Leer/ });
  await habit.click();
  await expect(habit).toHaveClass(/done/);
  await habit.click();
  await expect(habit).not.toHaveClass(/done/);
});

test("Today registra finanzas manualmente y actualiza el mes", async ({
  page,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Add transaction|Registrar movimiento/ })
    .click();
  await page.getByLabel(/Importe|Amount/).fill("1250");
  await page
    .getByRole("button", { name: /Confirmar movimiento|Confirm transaction/ })
    .click();
  await expect(page.getByText(/1[.,]250/).first()).toBeVisible();
});

test("voz financiera conserva vista previa y exige confirmación", async ({
  page,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Record by voice|Dictar movimiento/ })
    .click();
  await page
    .getByLabel(/Transcript|Transcripción/)
    .fill("Pagué 2000 pesos por un café");
  await expect(page.getByLabel(/Amount|Importe/)).toHaveValue("2000");
  await page.getByRole("button", { name: /Cancel|Cancelar/ }).click();
  await expect(page.getByText(/1[.,]250/)).toHaveCount(0);
});

test("Goals usa selector trimestral y objetivos sin peso editable", async ({
  page,
}) => {
  await onboard(page);
  await page
    .getByRole("button", { name: /Goals|Objetivos/ })
    .last()
    .click();
  await expect(page.locator(".quarter-strip button")).toHaveCount(4);
  await page.locator(".area-card", { hasText: "Estudios" }).click();
  await page.getByRole("button", { name: /Add goal|Añadir objetivo/ }).click();
  await page.getByLabel(/Nombre|Name/).fill("Aprobar examen");
  await expect(page.getByLabel(/Peso|Weight/)).toHaveCount(0);
  await page.getByRole("button", { name: /Guardar|Save/ }).click();
  await page
    .getByRole("button", { name: /Complete|Completar/, exact: true })
    .click();
  await expect(page.getByText("100%").first()).toBeVisible();
  await page
    .getByRole("button", { name: /Today|Hoy/ })
    .last()
    .click();
  const todayWheel = page.locator(".overall-summary .radar");
  await expect(todayWheel).toBeVisible();
  await expect(page.locator(".overall-summary")).not.toContainText(
    /Good|Bien|Actual progress|Progreso real|Expected progress|Progreso esperado|Difference|Diferencia|%/,
  );
  await page
    .getByRole("button", {
      name: /View full progress|Ver progreso completo/,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: /Progress by area|Progreso por áreas/,
    }),
  ).toBeVisible();
  const progressWheel = page.locator(
    ".radar-scroll:not(.radar-compact) .radar",
  );
  await expect(progressWheel).toBeVisible();
  await expect(progressWheel.locator("text")).toContainText(["Estudios"]);
  const wheelBox = await progressWheel.boundingBox();
  const viewport = page.viewportSize();
  expect(wheelBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(wheelBox!.width).toBeLessThanOrEqual(viewport!.width);
  expect(Math.abs(wheelBox!.width - wheelBox!.height)).toBeLessThan(2);
});

test("idioma cambia inmediatamente y persiste", async ({ page, isMobile }) => {
  await onboard(page);
  await openMore(page, isMobile);
  await page.getByRole("button", { name: /Settings|Configuración/ }).click();
  if (!isMobile) {
    const sidebar = page.locator(".sidebar");
    await expect(sidebar.locator(".nav-button.active")).toHaveCount(1);
    const activeColors = await sidebar
      .locator(".nav-button.active")
      .evaluate((element) => {
        const style = getComputedStyle(element);
        return [style.color, style.backgroundColor];
      });
    expect(activeColors[0]).not.toBe(activeColors[1]);
  }
  await page.getByRole("button", { name: /Light|Claro/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  if (!isMobile)
    await expect(page.locator(".sidebar .nav-button.active")).toHaveCount(1);
  await page.getByLabel(/Language|Idioma/).selectOption("es");
  await expect(
    page.getByRole("heading", { name: "Configuración" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Oscuro" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  if (!isMobile)
    await expect(page.locator(".sidebar .nav-button.active")).toHaveCount(1);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Objetivos" }).last(),
  ).toBeVisible();
  await expect(
    page.getByText(/Calendar|Calendario|Tasks|Tareas|Google/),
  ).toHaveCount(0);
});
