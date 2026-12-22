import { expect, test, type Page } from '@playwright/test';

/** Medidas reales del lienzo, en píxeles físicos. */
function measure(page: Page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('canvas')!;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio;
    return {
      internal: [canvas.width, canvas.height],
      size: [rect.width * dpr, rect.height * dpr],
      position: [rect.left * dpr, rect.top * dpr],
    };
  });
}

/** Comprueba que cada píxel de juego ocupa `scale` píxeles físicos y que el lienzo no queda a medias. */
async function expectLayout(page: Page, gameWidth: number, scale: number) {
  // Por dentro el lienzo se dibuja al doble que las medidas de juego.
  await expect.poll(async () => (await measure(page)).internal).toEqual([gameWidth * 2, 1080]);
  await expect
    .poll(async () => Math.abs((await measure(page)).size[0]! - gameWidth * scale))
    .toBeLessThan(0.1);
  const { size, position } = await measure(page);
  expect(size[1]).toBeCloseTo(540 * scale, 0);
  for (const value of position) expect(Math.abs(value - Math.round(value))).toBeLessThan(0.1);
}

async function openShop(page: Page) {
  await page.goto('/?historia=0');
  await page.waitForFunction(() =>
    (window as unknown as PansinWindow).__pansin?.game.scene.isActive('shop'),
  );
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PansinWindow {
  __pansin?: {
    game: {
      scene: {
        isActive(key: string): boolean;
        getScene(key: string): { cameras: { main: { worldView: Rect } } };
      };
    };
  };
}

const screens = [
  { name: 'escritorio-1280x720', width: 1280, height: 720, dpr: 1, game: 960, scale: 4 / 3 },
  { name: 'portatil-1366x768', width: 1366, height: 768, dpr: 1, game: 960, scale: 768 / 540 },
  { name: 'escritorio-1920x1080', width: 1920, height: 1080, dpr: 1, game: 960, scale: 2 },
  { name: 'windows-125', width: 1536, height: 864, dpr: 1.25, game: 960, scale: 2 },
  { name: 'windows-150', width: 1280, height: 720, dpr: 1.5, game: 960, scale: 2 },
  { name: 'ultrapanoramica', width: 2560, height: 1080, dpr: 1, game: 1200, scale: 2 },
  {
    name: 'movil-915x412',
    width: 915,
    height: 412,
    dpr: 2.625,
    game: 1198,
    scale: 1082 / 540,
    touch: true,
  },
  {
    name: 'movil-844x390',
    width: 844,
    height: 390,
    dpr: 3,
    game: 1168,
    scale: 1170 / 540,
    touch: true,
  },
  {
    name: 'tablet-1024x768',
    width: 1024,
    height: 768,
    dpr: 2,
    game: 960,
    scale: 2048 / 960,
    touch: true,
  },
];

for (const screen of screens) {
  test.describe(screen.name, () => {
    test.use({
      viewport: { width: screen.width, height: screen.height },
      deviceScaleFactor: screen.dpr,
      hasTouch: screen.touch ?? false,
      isMobile: screen.touch ?? false,
    });

    test('llena la pantalla, centrado y con escalado suave', async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });

      await openShop(page);
      await expectLayout(page, screen.game, screen.scale);
      await expect(page.locator('#rotate-notice')).toBeHidden();
      await expect(page.locator('canvas')).toHaveCSS('image-rendering', 'auto');
      await page.screenshot({ path: `tests/e2e/screenshots/${screen.name}.png` });
      expect(errors).toEqual([]);
    });
  });
}

test('se reajusta en caliente al cambiar el tamaño de la ventana', async ({ page }) => {
  await openShop(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await expectLayout(page, 960, 2);
  await page.setViewportSize({ width: 2400, height: 1080 });
  await expectLayout(page, 1200, 2);
  // Un factor no entero también llena la ventana.
  await page.setViewportSize({ width: 1600, height: 900 });
  await expectLayout(page, 960, 900 / 540);
  await page.setViewportSize({ width: 2400, height: 1080 });
  // La cámara muestra la zona segura centrada, con 120 px de juego de decorado a cada lado.
  const view = () =>
    page.evaluate(() => {
      const { game } = (window as unknown as PansinWindow).__pansin!;
      const { x, y, width, height } = game.scene.getScene('shop').cameras.main.worldView;
      return [x, y, width, height].map(Math.round);
    });
  await expect.poll(view).toEqual([-120, 0, 1200, 540]);
  await page.setViewportSize({ width: 960, height: 540 });
  await expectLayout(page, 960, 1);
  await expect.poll(view).toEqual([0, 0, 960, 540]);
});

/**
 * Doble de devicePixelRatio y de sus consultas de resolución: la emulación de Chromium cambia el
 * valor pero no avisa. Como el navegador, solo avisa a las consultas cuyo resultado cambia.
 */
function fakeDpr() {
  let dpr = 1;
  const queries: { value: number; matched: boolean; target: EventTarget }[] = [];
  const realMatchMedia = window.matchMedia.bind(window);
  Object.defineProperty(window, 'devicePixelRatio', { get: () => dpr });
  window.matchMedia = (query) => {
    const value = /resolution: ([\d.]+)dppx/.exec(query)?.[1];
    if (!value) return realMatchMedia(query);
    const target = new EventTarget();
    queries.push({ value: Number(value), matched: Number(value) === dpr, target });
    return target as MediaQueryList;
  };
  Object.assign(window, {
    setDpr(next: number) {
      dpr = next;
      // Copia: al reajustarse, el juego crea consultas nuevas.
      for (const query of [...queries]) {
        const matches = query.value === dpr;
        if (matches === query.matched) continue;
        query.matched = matches;
        query.target.dispatchEvent(new Event('change'));
      }
    },
  });
}

test('se reajusta cada vez que cambia devicePixelRatio', async ({ page }) => {
  await page.addInitScript(fakeDpr);
  await openShop(page);
  const setDpr = (dpr: number) =>
    page.evaluate((next) => (window as unknown as { setDpr(dpr: number): void }).setDpr(next), dpr);
  const left = () => page.evaluate(() => document.querySelector('canvas')!.style.left);
  // Con escalado suave el tamaño apenas depende del dpr: se descoloca el lienzo a propósito
  // y se comprueba que el aviso de cambio lo devuelve a su sitio.
  const moveAway = () =>
    page.evaluate(() => (document.querySelector('canvas')!.style.left = '999px'));

  // El segundo cambio solo se detecta si la consulta se renovó tras el primero.
  for (const dpr of [1.5, 2]) {
    await moveAway();
    await setDpr(dpr);
    await expect.poll(left).toBe('0px');
  }
});

test.describe('en un móvil', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });

  test('en vertical pide girar y en horizontal desaparece el aviso', async ({ page }) => {
    await openShop(page);
    const notice = page.locator('#rotate-notice');
    await expect(notice).toBeVisible();
    await page.screenshot({ path: 'tests/e2e/screenshots/vertical.png' });

    await page.setViewportSize({ width: 844, height: 390 });
    await expect(notice).toBeHidden();
    await expectLayout(page, 1168, 1170 / 540);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(notice).toBeVisible();
  });
});

test('en un PC con la ventana estrecha no aparece el aviso', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await openShop(page);
  await expect(page.locator('#rotate-notice')).toBeHidden();
});
