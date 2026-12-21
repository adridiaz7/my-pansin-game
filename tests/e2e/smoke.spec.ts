import { expect, test } from '@playwright/test';

test('el juego arranca con un lienzo de 960×540 y sin errores', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');

  const canvas = page.locator('canvas');
  await expect(canvas).toHaveCount(1);
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveJSProperty('width', 960);
  await expect(canvas).toHaveJSProperty('height', 540);

  await page.screenshot({ path: 'tests/e2e/screenshots/smoke.png' });
  expect(errors).toEqual([]);
});
