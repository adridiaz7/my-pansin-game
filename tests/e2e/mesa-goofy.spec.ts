import { expect, test } from '@playwright/test';
import { GOOFY_EFFECTS } from '../../src/audio/goofySfx';

// Mesa de efectos de dibujos animados: suena todo sin errores, recuerda lo elegido y lo da para copiar.
test('suenan todos, recuerda la elección y la da para copiar', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error') errores.push(mensaje.text());
  });
  await page.goto('/mesa-goofy.html');
  await expect(page.locator('#contador')).toHaveText(`Elegidos 0 de ${GOOFY_EFFECTS.length}`);
  for (const { id, nombre, variantes } of GOOFY_EFFECTS) {
    for (const variante of [`${id}-ahora`, ...variantes.map((item) => item.id)]) {
      await page.locator(`button[data-variante="${variante}"]`).click();
      await expect(page.locator('#estado')).toContainText(`Sonando: ${nombre}`);
    }
  }
  await page.locator('input[value="saltar-goofy-1"]').check();
  await page.screenshot({ path: 'tests/e2e/screenshots/mesa-goofy.png' });
  await page.reload();
  await expect(page.locator('input[value="saltar-goofy-1"]')).toBeChecked();
  await page.locator('#copiar').click();
  await expect(page.locator('#texto')).toHaveValue(/saltar: saltar-goofy-1/);
  expect(errores).toEqual([]);
});
