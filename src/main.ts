import * as Phaser from 'phaser';
import { createGameAudio, type AudioBackend, type PlayedSound } from './audio/gameAudio';
import { CHOICES } from './audio/seleccion';
import { createWebAudioBackend } from './audio/webAudioBackend';
import {
  BACKGROUND_COLOR,
  CLOCK_MAX_STEP_MS,
  GAME_HEIGHT,
  GAME_WIDTH,
  INFINITE,
  RENDER_SCALE,
  RANSOM,
} from './config';
import { STORY_FINISHED_DAY } from './core/save';
import { createClock } from './core/clock';
import { createRng } from './core/rng';
import type { DayParams } from './dev/dayParams';
import { es } from './i18n/es';
import { microgames } from './microgames/registry';
import { attachScreen } from './platform/screen';
import { createStorage } from './platform/storage';
import { watchUserGestures } from './platform/userGesture';
import { watchVisibility } from './platform/visibility';
import { BootScene } from './scenes/BootScene';
import { LaterScene } from './scenes/LaterScene';
import { MenuScene } from './scenes/MenuScene';
import { MicrogameScene } from './scenes/MicrogameScene';
import { PreloadScene } from './scenes/PreloadScene';
import { ResultsScene } from './scenes/ResultsScene';
import { SaveNoticeScene } from './scenes/SaveNoticeScene';
import { CARD_IDS, type CardId } from './core/infinite/cards';
import type { InfiniteBotOptions, InfiniteGoal } from './dev/infiniteBot';
import { InfiniteScene } from './scenes/InfiniteScene';
import { ShopScene, type ShopSetup } from './scenes/ShopScene';
import { SoundButtonScene } from './scenes/SoundButtonScene';
import { StoryScene } from './scenes/StoryScene';
import { startCampaign } from './ui/day/campaign';
import { InputManager } from './ui/InputManager';
import { createGameSave } from './ui/save/gameSave';
import { isTestRun } from './ui/save/testRun';
import { createLights } from './ui/shop/blackout';
import { shouldPlayStory } from './ui/story/storyPlayer';
import { STORY_STEPS } from './ui/story/storySteps';

const container = document.getElementById('game');
const rotateNotice = document.getElementById('rotate-notice');
if (!container || !rotateNotice) throw new Error('Faltan elementos en index.html');

// Las franjas que deja el lienzo llevan el color del fondo.
document.body.style.background = BACKGROUND_COLOR;
rotateNotice.textContent = es.rotateDevice;

const input = new InputManager();

// El reloj de la tienda nace aquí: las causas de pausa llegan antes de que exista la escena.
const clock = createClock();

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
  // Los avisos del guardado y el botón de silencio, encima de todo.
  scene: [
    BootScene,
    PreloadScene,
    LaterScene,
    MenuScene,
    ShopScene,
    InfiniteScene,
    MicrogameScene,
    StoryScene,
    ResultsScene,
    SaveNoticeScene,
    SoundButtonScene,
  ],
});
game.registry.set('input', input);
game.registry.set('clock', clock);
game.registry.set('lights', createLights());
game.registry.set('previewClient', previewClient);
// Las direcciones de prueba van directas a cualquier sitio: con ellas se carga todo al principio, salvo con
// `?descargas=1`, que es para probar la espera.
game.registry.set('loadAll', import.meta.env.DEV && params.size > 0 && !params.has('descargas'));
const { day: firstDay, durationMs, goal, difficulty, speed = 1, intro = true } = dayParams;
// Con `?anoche=1`, la historia se queda en el toque y la escena de entrada.
if (dayParams.anoche) {
  const alone = STORY_STEPS.filter(({ id }) => id === 'toca' || id === 'anoche');
  game.registry.set('storySteps', alone);
}
// El prototipo del modo infinito: `?infinito=1` es la primera partida, con el guía; `directo` se lo salta; `jefe` empieza ante el miniboss; `acecho`, unos clientes antes de que llegue; `fuerza`, con su sello y a un pedido de usarlo; `pedo`, con el pedo listo,
// y `vater`, con el váter a punto de desbordarse y dos fragmentos.
const infinite = import.meta.env.DEV ? params.get('infinito') : null;
game.registry.set('infiniteStart', {
  ...((infinite === 'jefe' || infinite === 'acecho') && {
    fragments: INFINITE.fragments,
    money: INFINITE.cardPrice,
    stalked: infinite === 'acecho',
  }),
  ...(infinite === '1' && { lateCard: true }),
  ...(infinite === 'fuerza' && { force: true, forceCount: INFINITE.force.every - 1 }),
  ...(infinite === 'vater' && { fragments: 2, clog: INFINITE.clog.max - 1 }),
  ...((infinite === 'jefe' || infinite === 'pedo') && { bocatas: INFINITE.bocatas }),
  // Para probar cartas en una partida avanzada: `&cartas=mano,buche&dimension=4`.
  hand: (params.get('cartas') ?? '')
    .split(',')
    .filter((id): id is CardId => (CARD_IDS as readonly string[]).includes(id))
    .slice(0, INFINITE.slots),
  lap: Math.max(1, Number(params.get('dimension')) || 1),
  ...(params.has('dinero') && { money: Number(params.get('dinero')) || 0 }),
});
game.registry.set('infinite', infinite !== null);
game.registry.set('infiniteGuide', infinite === '1');
const freePlay = import.meta.env.DEV && params.has('microgame');
game.registry.set(
  'storyPending',
  dayParams.anoche === true ||
    shouldPlayStory({ wanted: dayParams.story ?? true, intro, day: firstDay ?? 1, freePlay }),
);
// Con los parámetros de prueba no se toca la partida guardada (ui/save/testRun.ts).
const testRun = isTestRun(params, import.meta.env.DEV);
game.registry.set('save', createGameSave(testRun ? null : createStorage()));
// Si hay partida guardada, MenuScene cambia esta semana por ella. La hora solo elige la semilla: con `?seed=` la partida es repetible.
const campaign = startCampaign(params.get('seed') ?? String(Date.now()), firstDay);
const potOf = { full: RANSOM.total, partial: Math.round(RANSOM.total * 0.8), failed: 700 };
game.registry.set('campaign', {
  ...campaign,
  ...(dayParams.ending && { day: STORY_FINISHED_DAY, pot: potOf[dayParams.ending] }),
  ...(dayParams.pot !== undefined && { pot: dayParams.pot }),
});

// Solo en desarrollo se apunta lo que suena, para los tests en navegador.
const soundLog: PlayedSound[] = [];
const speechLog: string[] = [];
let playing: string | null = null;
const speaker = createWebAudioBackend();
const backend: AudioBackend = !import.meta.env.DEV
  ? speaker
  : {
      ...speaker,
      play(sound) {
        soundLog.push(sound);
        speaker.play(sound);
      },
      hold(source) {
        soundLog.push({ source, rate: 1, delayMs: 0, role: 'action' });
        return speaker.hold(source);
      },
      say(key, onStart) {
        speechLog.push(key);
        speaker.say(key, onStart);
      },
      playMusic(title) {
        playing = title;
        speaker.playMusic(title);
      },
      pauseMusic() {
        playing = null;
        speaker.pauseMusic();
      },
    };
// El silencio (y haber visto «Anoche») se recuerda también en las partidas de prueba: son
// preferencias, no la partida.
const preferences = createStorage();
game.registry.set('preferences', preferences);
// El menú sale al abrir el juego. Las direcciones de prueba entran directas, salvo con `?menu=1`,
// que además se salta «Anoche».
const menuAsked = import.meta.env.DEV && params.get('menu') === '1';
game.registry.set('menuAsked', menuAsked);
game.registry.set(
  'menuWanted',
  menuAsked || (!testRun && !params.has('historia') && !params.has('intro')),
);
const audio = createGameAudio({
  backend,
  storage: preferences,
  rng: createRng(`${campaign.seed}/audio`),
  ...(import.meta.env.DEV && { warn: (message: string) => console.warn(message) }),
});
// Los de toda la partida, en otro hilo y desde el principio: así están listos al abrir la tienda.
audio.load(Object.keys(CHOICES));
game.registry.set('audio', audio);
watchUserGestures(() => audio.unlock());
// Lo que para el juego para también la música.
function setPaused(reason: 'hidden' | 'rotate', paused: boolean): void {
  if (paused) clock.pause(reason);
  else clock.resume(reason);
  audio.setPaused(clock.paused);
}
watchVisibility((hidden) => setPaused('hidden', hidden));
const shopSetup: ShopSetup = {
  ...(durationMs !== undefined && { durationMs }),
  ...(goal !== undefined && { goal }),
  ...(difficulty !== undefined && { difficulty }),
  speed,
  intro,
  microgames: steps,
  ...(dayParams.incidents && { incidents: dayParams.incidents }),
  // Con todo de relleno, un jefe pide productos aunque tenga juego propio: así sus pruebas no cambian.
  ...(dayParams.boss && {
    boss: filling === 'todo' && dayParams.bossId ? 'orders' : dayParams.boss,
  }),
  ...(dayParams.bossId && { bossId: dayParams.bossId }),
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
      setPaused('rotate', blocked);
    },
  });
});

// Ganchos para desarrollo y tests en navegador; Vite los elimina del build final.
if (import.meta.env.DEV) {
  const { createMicrogameHarness } = await import('./dev/microgameHarness');
  const { playFromUrl } = await import('./dev/playFromUrl');
  const { playDay } = await import('./dev/dayBot');
  const { playInfinite } = await import('./dev/infiniteBot');
  playFromUrl(game);
  const shop = () => game.scene.getScene('shop') as ShopScene;
  Object.assign(window, {
    __pansin: {
      game,
      input,
      clock,
      microgames: createMicrogameHarness(game),
      shop: () => shop().snapshot(),
      infinite: () =>
        game.scene.isActive(InfiniteScene.KEY)
          ? (game.scene.getScene(InfiniteScene.KEY) as InfiniteScene).snapshot()
          : null,
      story: () =>
        game.scene.isActive(StoryScene.KEY)
          ? (game.scene.getScene(StoryScene.KEY) as StoryScene).snapshot()
          : null,
      playDay: () => playDay(game),
      playInfinite: (...[goal, options]: [InfiniteGoal, InfiniteBotOptions?]) =>
        playInfinite(game, goal, options),
      menu: () =>
        game.scene.isActive(MenuScene.KEY)
          ? (game.scene.getScene(MenuScene.KEY) as MenuScene).snapshot()
          : null,
      sounds: () =>
        soundLog.map(({ source }) => (source.kind === 'zzfx' ? source.variant.id : source.name)),
      speech: () => [...speechLog],
      music: () => playing,
      /** Adelanta el tiempo simulado sin esperar; respeta la pausa y el paso máximo del reloj. */
      advance(ms: number) {
        for (let left = ms; left > 0; left -= CLOCK_MAX_STEP_MS) {
          const step = Math.min(left, CLOCK_MAX_STEP_MS);
          if (game.scene.isActive(MenuScene.KEY)) {
            (game.scene.getScene(MenuScene.KEY) as MenuScene).tick(step);
          } else shop().tick(step);
        }
      },
    },
  });
}
