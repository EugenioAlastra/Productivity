import { expect, test, type Page } from '@playwright/test';

async function completeOnboarding(page: Page) {
  await page.goto('/');
  await page.getByLabel('Nombre o apodo').fill('Eugenio');
  await page.getByRole('button', { name: /continuar/i }).click();
  await page.getByPlaceholder(/Salud, Finanzas/i).fill('Estudios');
  await page.getByRole('button', { name: /continuar/i }).click();
  await page.getByLabel(/finalizar el trimestre/i).fill('Terminar el trimestre con todas las materias al día');
  await page.getByLabel('Nombre').fill('Aprobar Termodinámica');
  await page.getByLabel('Fecha límite').fill('2026-09-30');
  await page.getByLabel('Resultado medible').fill('Aprobar tres evaluaciones');
  await page.getByLabel('Criterio de cumplimiento').fill('Tres evaluaciones aprobadas');
  await page.getByRole('button', { name: /continuar/i }).click();
  await page.getByRole('button', { name: /continuar/i }).click();
  await page.getByRole('button', { name: /continuar/i }).click();
  await page.getByRole('button', { name: /entrar a Productivity/i }).click();
}

test('onboarding trimestral conserva el recorrido', async ({ page }) => {
  await completeOnboarding(page);
  await expect(page.getByRole('heading', { name: /Buen día, Eugenio/i })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: /Buen día, Eugenio/i })).toBeVisible();
});

test('crea y archiva un área después del onboarding', async ({ page }) => {
  await completeOnboarding(page);
  await page.getByRole('button', { name: /Objetivos|Goals/ }).last().click();
  await page.getByRole('button', { name: /Añadir área|Add area/i }).click();
  await page.getByLabel('Nombre').fill('Salud');
  await page.getByLabel(/Estado deseado/i).fill('Entrenar con constancia');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.locator('main .area-card', { hasText: 'Salud' }).click();
  await expect(page.getByRole('heading', { name: 'Entrenar con constancia' })).toBeVisible();
  await page.getByRole('button', { name: /Editar área|Edit area/i }).click();
  await page.getByRole('button', { name: /Archivar/i }).click();
  await expect(page.locator('main .area-card', { hasText: 'Salud' })).toHaveCount(0);
});

test('navegación responsive elimina Salud y conserva Finanzas', async ({ page, isMobile }) => {
  await completeOnboarding(page);
  await page.getByRole('button', { name: /Tareas|Tasks/ }).last().click();
  await expect(page.getByRole('heading', { name: /Tareas|Tasks/ })).toBeVisible();
  if (isMobile) {
    await page.getByRole('button', { name: /Más|More/ }).click();
    await expect(page.getByRole('button', { name: 'Salud', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: /Finanzas|Finance/ }).click();
  } else {
    await expect(page.getByRole('button', { name: 'Salud', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: /Finanzas|Finance/ }).click();
  }
  await expect(page.getByRole('heading', { name: 'Finanzas' })).toBeVisible();
  await page.getByRole('button', { name: 'Registrar por voz' }).click();
  await page.getByLabel('Transcripción').fill('Pagué 2.000 pesos por un café');
  await expect(page.getByLabel('Importe')).toHaveValue('2000');
  await page.getByRole('button', { name: 'Cancelar' }).click();
});

test('selector mensual de la rueda navega con teclado y bloquea el futuro', async ({ page, isMobile }) => {
  await completeOnboarding(page);
  if (isMobile) {
    await page.getByRole('button', { name: /Más|More/ }).click();
    await page.getByRole('button', { name: /Progreso|Progress/ }).click();
  } else {
    await page.getByRole('button', { name: /Progreso|Progress/ }).click();
  }
  await page.getByRole('button', { name: /Progreso por áreas|Progress by area/ }).click();
  const selected = page.locator('.month-strip [aria-current="date"]');
  await expect(selected).toHaveCount(1);
  const currentLabel = await selected.textContent();
  await selected.press('ArrowLeft');
  await expect(page.locator('.month-strip [aria-current="date"]')).not.toHaveText(currentLabel ?? '');
  await expect(page.getByRole('button', { name: /Año siguiente|Next year/ })).toBeDisabled();
});

test('objetivos ponderados actualizan el progreso automático', async ({ page, isMobile }) => {
  await completeOnboarding(page);
  await page.getByRole('button', { name: /Objetivos|Goals/ }).last().click();
  await page.locator('main .area-card', { hasText: 'Estudios' }).click();
  await expect(page.getByText(/OBJETIVO|GOAL/)).toBeVisible();
  await page.getByRole('button', { name: /Completar|Complete/, exact: true }).click();
  await expect(page.getByText(/100%/).first()).toBeVisible();
  if (isMobile) {
    await page.getByRole('button', { name: /Más|More/ }).click();
    await page.getByRole('button', { name: /Progreso|Progress/ }).click();
  } else {
    await page.getByRole('button', { name: /Progreso|Progress/ }).click();
  }
  await expect(page.getByText(/10\/10/)).toBeVisible();
});

test('el idioma cambia y persiste en la navegación principal', async ({ page, isMobile }) => {
  await completeOnboarding(page);
  if (isMobile) {
    await page.getByRole('button', { name: /Más|More/ }).click();
    await page.getByRole('button', { name: /Configuración|Settings/ }).click();
  } else {
    await page.getByRole('button', { name: /Configuración|Settings/ }).click();
  }
  await page.getByLabel(/Idioma|Language/).selectOption('en');
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Tasks' }).last()).toBeVisible();
  if (isMobile) await page.getByRole('button', { name: 'More' }).click();
  await expect(page.getByRole('button', { name: 'Finance' })).toBeVisible();
});
