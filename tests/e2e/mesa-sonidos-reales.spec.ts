import { expect, test } from '@playwright/test';

// Mesa de sonidos reales (/mesa-sonidos-reales.html): sin peticiones a Freesound, elige una favorita
// y la recuerda tras recargar. Freesound se bloquea aquí: el test no sale a internet.
test('no pide nada a Freesound al cargar, y la favorita sobrevive a recargar', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error') errores.push(mensaje.text());
  });

  const peticionesFreesound: string[] = [];
  await page.route(/freesound\.org/, (ruta) => {
    peticionesFreesound.push(ruta.request().url());
    void ruta.abort();
  });

  await page.goto('/mesa-sonidos-reales.html');
  await expect(page.locator('#contador')).toHaveText(/Elegidos 0 de/);
  await expect(page.locator('iframe')).toHaveCount(0);
  expect(peticionesFreesound).toEqual([]);

  await page.locator('input[name="real-pedoSismico"][value="195146"]').check();
  await expect(page.locator('#contador')).toHaveText(/Elegidos 1 de/);

  await page.reload();
  await expect(page.locator('input[name="real-pedoSismico"][value="195146"]')).toBeChecked();
  await expect(page.locator('#contador')).toHaveText(/Elegidos 1 de/);

  expect(peticionesFreesound).toEqual([]);
  expect(errores).toEqual([]);
});
