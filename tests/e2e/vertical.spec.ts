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

test('navegación responsive permite acceder a tareas, salud y finanzas', async ({ page, isMobile }) => {
  await completeOnboarding(page);
  await page.getByRole('button', { name: 'Tareas' }).last().click();
  await expect(page.getByRole('heading', { name: 'Tareas' })).toBeVisible();
  if (isMobile) {
    await page.getByRole('button', { name: 'Más' }).click();
    await page.getByRole('button', { name: 'Salud' }).click();
  } else {
    await page.getByRole('button', { name: 'Salud' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Salud' })).toBeVisible();
  if (isMobile) {
    await page.getByRole('button', { name: 'Más' }).click();
    await page.getByRole('button', { name: 'Finanzas' }).click();
  } else {
    await page.getByRole('button', { name: 'Finanzas' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Finanzas' })).toBeVisible();
});
