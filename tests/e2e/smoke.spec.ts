import { expect, test } from '@playwright/test';

test('el juego arranca con un lienzo de 1920×1080 y sin errores', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/?historia=0');

  const canvas = page.locator('canvas');
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveJSProperty('width', 1920);
  await expect(canvas).toHaveJSProperty('height', 1080);

  await page.screenshot({ path: 'tests/e2e/screenshots/smoke.png' });
  expect(errors).toEqual([]);
});
