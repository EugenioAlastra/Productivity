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
  await page.getByRole('button', { name: 'Goals' }).last().click();
  await page.getByRole('button', { name: /Añadir área/i }).click();
  await page.getByLabel('Nombre').fill('Salud');
  await page.getByLabel(/Estado deseado/i).fill('Entrenar con constancia');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.locator('main .area-card', { hasText: 'Salud' }).click();
  await expect(page.getByRole('heading', { name: 'Entrenar con constancia' })).toBeVisible();
  await page.getByRole('button', { name: /Editar área/i }).click();
  await page.getByRole('button', { name: /Archivar/i }).click();
  await expect(page.locator('main .area-card', { hasText: 'Salud' })).toHaveCount(0);
});

test('navegación responsive elimina Salud y conserva Finanzas', async ({ page, isMobile }) => {
  await completeOnboarding(page);
  await page.getByRole('button', { name: 'Tareas' }).last().click();
  await expect(page.getByRole('heading', { name: 'Tareas' })).toBeVisible();
  if (isMobile) {
    await page.getByRole('button', { name: 'Más' }).click();
    await expect(page.getByRole('button', { name: 'Salud', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Finanzas' }).click();
  } else {
    await expect(page.getByRole('button', { name: 'Salud', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Finanzas' }).click();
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
    await page.getByRole('button', { name: 'Más' }).click();
    await page.getByRole('button', { name: 'Progress' }).click();
  } else {
    await page.getByRole('button', { name: 'Progress' }).click();
  }
  await page.getByRole('button', { name: 'Rueda de la vida' }).click();
  const selected = page.locator('.month-strip [aria-current="date"]');
  await expect(selected).toHaveCount(1);
  const currentLabel = await selected.textContent();
  await selected.press('ArrowLeft');
  await expect(page.locator('.month-strip [aria-current="date"]')).not.toHaveText(currentLabel ?? '');
  await expect(page.getByRole('button', { name: 'Año siguiente' })).toBeDisabled();
});
