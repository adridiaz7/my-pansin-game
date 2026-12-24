import { expect, test } from '@playwright/test';

// Mesa de sonidos de desarrollo (/mesa-sonidos.html): sin errores, suena y recuerda la favorita.
test('la mesa suena, no da errores y recuerda la favorita tras recargar', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error') errores.push(mensaje.text());
  });

  await page.goto('/mesa-sonidos.html');
  await expect(page.locator('#contador')).toHaveText(/Elegidos 0 de/);

  await page.locator('button[data-variante="tocarBoton-1"]').click();
  await expect(page.locator('#estado')).toContainText('Sonando');

  await page.locator('button[data-voz="abuela-1"][data-estado="enfadado"]').click();
  await expect(page.locator('#estado')).toContainText('Sonando');

  await page.locator('input[name="efecto-acierto"][value="acierto-2"]').check();
  await expect(page.locator('#contador')).toHaveText(/Elegidos 1 de/);

  await page.reload();
  await expect(page.locator('input[name="efecto-acierto"][value="acierto-2"]')).toBeChecked();
  await expect(page.locator('#contador')).toHaveText(/Elegidos 1 de/);

  expect(errores).toEqual([]);
});
