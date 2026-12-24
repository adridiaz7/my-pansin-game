import * as Phaser from 'phaser';
import {
  BACKGROUND_COLOR,
  CLOCK_MAX_STEP_MS,
  GAME_HEIGHT,
  GAME_WIDTH,
  RENDER_SCALE,
} from './config';
import { createClock } from './core/clock';
import type { DayParams } from './dev/dayParams';
import { es } from './i18n/es';
import { microgames } from './microgames/registry';
import { attachScreen } from './platform/screen';
import { createStorage } from './platform/storage';
import { watchVisibility } from './platform/visibility';
import { BootScene } from './scenes/BootScene';
import { MicrogameScene } from './scenes/MicrogameScene';
import { PreloadScene } from './scenes/PreloadScene';
import { ResultsScene } from './scenes/ResultsScene';
import { SaveMenuScene } from './scenes/SaveMenuScene';
import { SaveNoticeScene } from './scenes/SaveNoticeScene';
import { ShopScene, type ShopSetup } from './scenes/ShopScene';
import { StoryScene } from './scenes/StoryScene';
import { startCampaign } from './ui/day/campaign';
import { InputManager } from './ui/InputManager';
import { createGameSave } from './ui/save/gameSave';
import { isTestRun } from './ui/save/testRun';
import { createLights } from './ui/shop/blackout';
import { shouldPlayStory } from './ui/story/storyPlayer';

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

// Solo en desarrollo: un día corto o más difícil (ver dev/dayParams.ts).
let dayParams: DayParams = {};
if (import.meta.env.DEV) {
  const { values, errors } = (await import('./dev/dayParams')).parseDayParams(params);
  dayParams = values;
  for (const error of errors) console.error(error);
}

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
  // El orden es el de pintado: el microjuego va encima de la tienda, y la historia, de los dos.
  // Los avisos del guardado, encima de todo.
  scene: [
    BootScene,
    PreloadScene,
    SaveMenuScene,
    ShopScene,
    MicrogameScene,
    StoryScene,
    ResultsScene,
    SaveNoticeScene,
  ],
});
game.registry.set('input', input);
game.registry.set('clock', clock);
game.registry.set('lights', createLights());
game.registry.set('previewClient', previewClient);
const { day: firstDay, durationMs, goal, difficulty, speed = 1, intro = true } = dayParams;
const freePlay = import.meta.env.DEV && params.has('microgame');
game.registry.set(
  'storyPending',
  shouldPlayStory({ wanted: dayParams.story ?? true, intro, day: firstDay ?? 1, freePlay }),
);
// Con los parámetros de prueba no se toca la partida guardada (ui/save/testRun.ts).
const testRun = isTestRun(params, import.meta.env.DEV);
game.registry.set('save', createGameSave(testRun ? null : createStorage()));
// Si hay partida guardada, SaveMenuScene cambia esta semana por ella. La hora solo elige la semilla: con `?seed=` la partida es repetible.
const campaign = startCampaign(params.get('seed') ?? String(Date.now()), firstDay);
game.registry.set('campaign', { ...campaign, pot: dayParams.pot ?? campaign.pot });
const shopSetup: ShopSetup = {
  ...(durationMs !== undefined && { durationMs }),
  ...(goal !== undefined && { goal }),
  ...(difficulty !== undefined && { difficulty }),
  speed,
  intro,
  microgames: steps,
  ...(dayParams.incidents && { incidents: dayParams.incidents }),
  ...(dayParams.boss && { boss: dayParams.boss }),
  ...(dayParams.rush !== undefined && { rush: dayParams.rush }),
  ...(dayParams.blackouts !== undefined && { blackouts: dayParams.blackouts }),
  ...(dayParams.event && { event: dayParams.event }),
  freePlay,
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
  const { playDay } = await import('./dev/dayBot');
  playFromUrl(game);
  const shop = () => game.scene.getScene('shop') as ShopScene;
  Object.assign(window, {
    __pansin: {
      game,
      input,
      clock,
      microgames: createMicrogameHarness(game),
      shop: () => shop().snapshot(),
      story: () =>
        game.scene.isActive(StoryScene.KEY)
          ? (game.scene.getScene(StoryScene.KEY) as StoryScene).snapshot()
          : null,
      playDay: () => playDay(game),
      /** Adelanta el tiempo simulado sin esperar; respeta la pausa y el paso máximo del reloj. */
      advance(ms: number) {
        for (let left = ms; left > 0; left -= CLOCK_MAX_STEP_MS) {
          shop().tick(Math.min(left, CLOCK_MAX_STEP_MS));
        }
      },
    },
  });
}
