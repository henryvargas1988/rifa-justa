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

test('importación desde foto: valida error y permite editar vista previa antes de importar', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.addInitScript(() => {
    (
      window as unknown as {
        __RIFA_JUSTA_OCR_ENGINE__?: (
          file: File,
          onProgress?: (p: { status: string; progress: number }) => void,
        ) => Promise<string>;
      }
    ).__RIFA_JUSTA_OCR_ENGINE__ = async (_file, onProgress) => {
      onProgress?.({ status: 'Leyendo nombres de la imagen…', progress: 80 });
      return '1. Mario\n2. Jabon (4)';
    };
  });

  await page.goto('/');
  await page.getByRole('tab', { name: 'Desde foto' }).click();

  const input = page.getByLabel('Seleccionar imagen o tomar foto');
  await input.setInputFiles({
    name: 'no-es-imagen.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('hola'),
  });
  await expect(page.getByRole('alert')).toContainText(/imagen válido/i);

  // PNG mínimo 1x1 válido
  const png1x1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  );
  await input.setInputFiles({
    name: 'lista.png',
    mimeType: 'image/png',
    buffer: png1x1,
  });

  const preview = page.getByLabel('Vista previa editable de nombres reconocidos');
  await expect(preview).toBeVisible();
  await preview.fill('Mario\nJabón (4)');
  await page.getByRole('button', { name: 'Importar nombres' }).click();

  await expect(page.getByText('Participantes (2)')).toBeVisible();
  await expect(page.getByLabel('Nombre de Jabón')).toHaveValue('Jabón');
  expect(consoleErrors).toEqual([]);
});

test('PWA: expone manifest válido, meta tags de iOS y registra Service Worker', async ({
  page,
  request,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  const manifestRes = await request.get('/manifest.webmanifest');
  expect(manifestRes.status()).toBe(200);
  const manifest = await manifestRes.json();
  expect(manifest.short_name).toBe('RifaJusta');
  expect(manifest.display).toBe('standalone');

  await page.goto('/');
  await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute(
    'content',
    'yes',
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/apple-touch-icon.png',
  );

  const swRegistered = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg && reg.active);
  });
  expect(swRegistered).toBe(true);
  expect(consoleErrors).toEqual([]);
});

test('multi-opción, persistencia de opciones y exportación de imagen PNG combinada sin errores de consola', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto('/');
  await page.getByRole('tab', { name: 'Pegar lista' }).click();
  await page
    .getByLabel('Texto de lista de participantes')
    .fill('Adrian 5\nMino 4\nWalter 3\nBetho 2\nGabo 4\nMario 3');
  await page.getByRole('button', { name: 'Importar lista' }).click();

  await page.getByRole('button', { name: 'Aumentar opciones' }).click();
  await page.getByRole('button', { name: 'Sortear equipos' }).click();

  await expect(page.getByRole('heading', { name: 'OPCIÓN 1' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'OPCIÓN 2' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'OPCIÓN 1' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'OPCIÓN 2' })).toBeVisible();

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar todas (1 imagen)' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('rifajusta-opciones.png');

  expect(consoleErrors).toEqual([]);
});
