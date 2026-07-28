import { expect, test } from '@playwright/test';

test('introducción y onboarding crean el primer recorrido', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /comenzar/i }).click();
  await page.getByPlaceholder('Tu nombre o apodo').fill('Eugenio');
  await page.getByRole('button', { name: /continuar/i }).click();
  await page.getByPlaceholder(/aprobar todas/i).fill('Aprobar Termodinámica');
  await page.getByRole('button', { name: /continuar/i }).click();
  await page.getByRole('button', { name: /concentrarme/i }).click();
  await page.getByRole('button', { name: /crear mi primera semana/i }).click();
  await expect(page.getByRole('heading', { name: /buen día, Eugenio/i })).toBeVisible();
  await expect(page.getByText('Definir el primer paso concreto')).toBeVisible();
});

