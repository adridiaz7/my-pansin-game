import { expect, test, type Page } from '@playwright/test';
import type { InputManager } from '../../src/ui/InputManager';

type PansinWindow = Window & {
  __pansin?: { input: InputManager; game: { scene: { isActive(key: string): boolean } } };
  log: { event: string; x?: number; y?: number; id?: number; cancelled?: boolean }[];
};

/** Abre la tienda y anota todas las acciones que emite el InputManager. */
async function openShop(page: Page) {
  await page.goto('/?historia=0');
  await page.waitForFunction(() =>
    (window as unknown as PansinWindow).__pansin?.game.scene.isActive('shop'),
  );
  await page.evaluate(() => {
    const w = window as unknown as PansinWindow;
    w.log = [];
    for (const event of ['pointerDown', 'pointerMove', 'pointerUp', 'action'] as const) {
      w.__pansin!.input.on(event, (data) => {
        w.log.push({
          event,
          ...(data && { x: Math.round(data.x), y: Math.round(data.y), id: data.pointerId }),
          ...(data && 'cancelled' in data && { cancelled: true }),
        });
      });
    }
  });
}

const readLog = (page: Page) =>
  page.evaluate(() => (window as unknown as PansinWindow).log.splice(0));

const declareButton = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as PansinWindow).__pansin!.input.setActionButtonDeclared(true),
  );

const buttonVisible = (page: Page) =>
  page.evaluate(() => (window as unknown as PansinWindow).__pansin!.input.actionButtonVisible);

/** Mide el lienzo una vez y devuelve cómo pasar de la zona segura a píxeles CSS de la ventana. */
async function screenMapper(page: Page) {
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  // El lienzo se dibuja al doble: su ancho en píxeles de juego es la mitad.
  const width = (await canvas.evaluate((el: HTMLCanvasElement) => el.width)) / 2;
  const zoom = box.width / width;
  return (x: number, y: number) => ({
    x: box.x + (x + (width - 960) / 2) * zoom,
    y: box.y + y * zoom,
  });
}

const toScreen = async (page: Page, x: number, y: number) => (await screenMapper(page))(x, y);

test('el ratón llega en coordenadas de juego', async ({ page }) => {
  await openShop(page);
  const from = await toScreen(page, 100, 200);
  const to = await toScreen(page, 300, 400);
  await page.mouse.move(from.x, from.y);
  await readLog(page);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y);
  await page.mouse.up();
  expect(await readLog(page)).toEqual([
    { event: 'pointerDown', x: 100, y: 200, id: 1 },
    { event: 'pointerMove', x: 300, y: 400, id: 1 },
    { event: 'pointerUp', x: 300, y: 400, id: 1 },
  ]);
});

test('mantener Espacio es una sola acción', async ({ page }) => {
  await openShop(page);
  await page.keyboard.down('Space');
  await page.keyboard.down('Space');
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  expect(await readLog(page)).toEqual([{ event: 'action' }]);
  await page.keyboard.press('Space');
  expect(await readLog(page)).toEqual([{ event: 'action' }]);
});

test('las flechas y A y D dan una dirección; manda la última pulsada', async ({ page }) => {
  await openShop(page);
  await page.evaluate(() => {
    const w = window as unknown as PansinWindow;
    w.__pansin!.input.on('steer', ({ direction }) => w.log.push({ event: 'steer', x: direction }));
  });
  await page.keyboard.down('ArrowLeft');
  await page.keyboard.down('ArrowLeft');
  await page.keyboard.down('KeyD');
  await page.keyboard.up('KeyD');
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('KeyA');
  expect((await readLog(page)).map(({ x }) => x)).toEqual([-1, 1, -1, 0, 1, 0, -1, 0]);
});

test('al perder el foco se suelta el puntero como cancelado, una sola vez', async ({ page }) => {
  await openShop(page);
  const at = await toScreen(page, 100, 200);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await readLog(page);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.mouse.up();
  expect(await readLog(page)).toEqual([
    { event: 'pointerUp', x: 100, y: 200, id: 1, cancelled: true },
  ]);
});

test('en PC el botón de acción no aparece aunque el microjuego lo declare', async ({ page }) => {
  await openShop(page);
  await declareButton(page);
  expect(await buttonVisible(page)).toBe(false);
});

test.describe('en un móvil', () => {
  test.use({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  });

  test('el botón solo aparece si se declara y lanza la acción sin pulsar nada más', async ({
    page,
  }) => {
    await openShop(page);
    const button = await toScreen(page, 896, 476);
    expect(await buttonVisible(page)).toBe(false);

    await declareButton(page);
    expect(await buttonVisible(page)).toBe(true);
    await page.screenshot({ path: 'tests/e2e/screenshots/movil-boton.png' });
    await page.touchscreen.tap(button.x, button.y);
    expect(await readLog(page)).toEqual([{ event: 'action' }]);
  });

  test('con el aviso de girar la entrada queda bloqueada, y vuelve sin duplicarse', async ({
    page,
  }) => {
    await openShop(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.locator('#rotate-notice')).toBeVisible();
    await page.keyboard.press('Space');
    expect(await readLog(page)).toEqual([]);

    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.locator('#rotate-notice')).toBeHidden();
    await page.keyboard.press('Space');
    expect(await readLog(page)).toEqual([{ event: 'action' }]);
  });

  test('el botón responde justo dentro de sus esquinas y no justo fuera', async ({ page }) => {
    await openShop(page);
    await declareButton(page);
    // Una sola medida para los doce toques: medir en cada uno agotaba el tiempo con la máquina cargada.
    const toPoint = await screenMapper(page);
    const actionsAt = async (x: number, y: number) => {
      const point = toPoint(x, y);
      await page.touchscreen.tap(point.x, point.y);
      return (await readLog(page)).filter((entry) => entry.event === 'action').length;
    };

    // El botón ocupa (848, 428) 96×96; dos píxeles de juego de margen por el redondeo del toque.
    for (const [x, y] of [
      [850, 430],
      [942, 430],
      [850, 522],
      [942, 522],
    ] as const) {
      expect(await actionsAt(x, y), `dentro (${x}, ${y})`).toBe(1);
    }
    for (const [x, y] of [
      [846, 430],
      [850, 426],
      [946, 430],
      [942, 426],
      [846, 522],
      [850, 526],
      [946, 522],
      [942, 526],
    ] as const) {
      expect(await actionsAt(x, y), `fuera (${x}, ${y})`).toBe(0);
    }
  });

  test('las extensiones laterales no son jugables', async ({ page }) => {
    await openShop(page);
    const side = await toScreen(page, -60, 200);
    await page.touchscreen.tap(side.x, side.y);
    expect(await readLog(page)).toEqual([]);
  });

  test('admite dos dedos a la vez y los distingue', async ({ page }) => {
    await openShop(page);
    const first = await toScreen(page, 100, 200);
    const second = await toScreen(page, 700, 300);
    const session = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchEnd', points: { x: number; y: number }[]) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map((point, id) => ({ ...point, id })),
      });
    await touch('touchStart', [first, second]);
    await touch('touchEnd', []);

    const log = await readLog(page);
    const downs = log.filter((entry) => entry.event === 'pointerDown');
    expect(downs.map(({ x, y }) => [x, y])).toEqual([
      [100, 200],
      [700, 300],
    ]);
    expect(new Set(downs.map((entry) => entry.id)).size).toBe(2);
    expect(log.filter((entry) => entry.event === 'pointerUp')).toHaveLength(2);
  });
});
