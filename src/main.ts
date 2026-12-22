import * as Phaser from 'phaser';
import {
  BACKGROUND_COLOR,
  CLOCK_MAX_STEP_MS,
  GAME_HEIGHT,
  GAME_WIDTH,
  RENDER_SCALE,
} from './config';
import { createClock } from './core/clock';
import { es } from './i18n/es';
import { microgames } from './microgames/registry';
import { attachScreen } from './platform/screen';
import { watchVisibility } from './platform/visibility';
import { BootScene } from './scenes/BootScene';
import { MicrogameScene } from './scenes/MicrogameScene';
import { PreloadScene } from './scenes/PreloadScene';
import { ShopScene, type ShopSetup } from './scenes/ShopScene';
import { InputManager } from './ui/InputManager';

const container = document.getElementById('game');
const rotateNotice = document.getElementById('rotate-notice');
if (!container || !rotateNotice) throw new Error('Faltan elementos en index.html');

// Las franjas que deja el lienzo llevan el color del fondo.
document.body.style.background = BACKGROUND_COLOR;
rotateNotice.textContent = es.rotateDevice;

const input = new InputManager();

// El reloj de la tienda nace aquí: las causas de pausa llegan antes de que exista la escena.
const clock = createClock();
watchVisibility((hidden) => (hidden ? clock.pause('hidden') : clock.resume('hidden')));

const params = new URLSearchParams(location.search);

// Solo en desarrollo: `?client=<nombre>` cambia los clientes, `?relleno=1` cubre los pasos sin hacer
// y `?relleno=todo` los sustituye todos.
const filling = import.meta.env.DEV ? params.get('relleno') : null;
let steps = microgames;
if (filling === '1' || filling === 'todo') {
  const { standInSteps } = await import('./dev/standInSteps');
  const real = filling === 'todo' ? [] : microgames;
  steps = [...real, ...standInSteps(real)];
}
const previewClient = import.meta.env.DEV
  ? (await import('./dev/clientFromUrl')).clientFromUrl()
  : undefined;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: container,
  width: GAME_WIDTH * RENDER_SCALE,
  height: GAME_HEIGHT * RENDER_SCALE,
  backgroundColor: BACKGROUND_COLOR,
  // Cómic retro: escalado suave y posiciones sin redondear (ESPECIFICACIONES §3).
  pixelArt: false,
  roundPixels: false,
  // El escalado lo calcula platform/screen.ts sobre píxeles físicos.
  scale: { mode: Phaser.Scale.NONE },
  // La entrada la gestiona ui/InputManager, no Phaser.
  input: { keyboard: false, mouse: false, touch: false, gamepad: false },
  // El orden es el de pintado: el microjuego va encima de la tienda.
  scene: [BootScene, PreloadScene, ShopScene, MicrogameScene],
});
game.registry.set('input', input);
game.registry.set('clock', clock);
game.registry.set('previewClient', previewClient);
const shopSetup: ShopSetup = {
  // La hora solo elige la semilla: a partir de ella la partida es repetible (`?seed=`).
  seed: params.get('seed') ?? String(Date.now()),
  microgames: steps,
  freePlay: import.meta.env.DEV && params.has('microgame'),
  ...(previewClient && {
    clientType: previewClient.clientType,
    ...(previewClient.art && { art: previewClient.art }),
  }),
};
game.registry.set('shop', shopSetup);

game.events.once(Phaser.Core.Events.READY, () => {
  input.attach(game.canvas);
  attachScreen(game, {
    container,
    rotateNotice,
    onBlockedChange: (blocked) => {
      input.setBlocked(blocked);
      if (blocked) clock.pause('rotate');
      else clock.resume('rotate');
    },
  });
});

// Ganchos para desarrollo y tests en navegador; Vite los elimina del build final.
if (import.meta.env.DEV) {
  const { createMicrogameHarness } = await import('./dev/microgameHarness');
  const { playFromUrl } = await import('./dev/playFromUrl');
  playFromUrl(game);
  const shop = () => game.scene.getScene('shop') as ShopScene;
  Object.assign(window, {
    __pansin: {
      game,
      input,
      clock,
      microgames: createMicrogameHarness(game),
      shop: () => shop().snapshot(),
      /** Adelanta el tiempo simulado sin esperar; respeta la pausa y el paso máximo del reloj. */
      advance(ms: number) {
        for (let left = ms; left > 0; left -= CLOCK_MAX_STEP_MS) {
          shop().tick(Math.min(left, CLOCK_MAX_STEP_MS));
        }
      },
    },
  });
}
