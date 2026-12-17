import { expect, test } from '@playwright/test';

test('la app base renderiza RifaJusta sin errores de consola', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'RifaJusta' })).toBeVisible();
  await expect(page.getByText('Sorteo equilibrado de equipos')).toBeVisible();
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
