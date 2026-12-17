import { expect, test } from '@playwright/test';

test('flujo completo: pegar lista, editar, sortear, re-sortear y persistir tras recargar', async ({
  page,
}) => {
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

  // Pegar lista de WhatsApp
  await page.getByRole('tab', { name: 'Pegar lista' }).click();
  await page
    .getByLabel('Texto de lista de participantes')
    .fill('1. Adrian (5)\n2. Mino 4\n3. Walter (3)\n4. Betho 2');
  await page.getByRole('button', { name: 'Importar lista' }).click();

  await expect(page.getByText('Participantes (4)')).toBeVisible();

  // Sortear 2 equipos
  await page.getByRole('button', { name: 'Sortear equipos' }).click();
  await expect(page.getByRole('heading', { name: 'EQUIPO 1' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'EQUIPO 2' })).toBeVisible();

  // Re-sortear manteniendo los 4 participantes
  await page.getByRole('button', { name: 'Re-sortear equipos' }).click();
  await expect(page.getByText('Participantes (4)')).toBeVisible();

  // Recargar página y comprobar persistencia en localStorage
  await page.reload();
  await expect(page.getByText('Participantes (4)')).toBeVisible();
  await expect(page.getByLabel('Nombre de Adrian')).toHaveValue('Adrian');

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
