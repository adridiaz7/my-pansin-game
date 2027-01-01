import * as Phaser from 'phaser';
import { INFINITE } from '../config';
import type { InfiniteScene } from '../scenes/InfiniteScene';
import type { MicrogameScene } from '../scenes/MicrogameScene';
import type { Rect } from '../ui/coords';
import { FART_BUTTON } from '../ui/infinite/Column';
import type { InputManager } from '../ui/InputManager';
import { viewedInput } from '../ui/scopedInput';
import { BUBBLE } from '../ui/shop/queueLayout';

type Snapshot = ReturnType<InfiniteScene['snapshot']>;

const STEP_MS = 16;
const MAX_STEPS = 60_000;
/** La carta de en medio y el botón de rechazar del panel. */
const CARD: Rect = { x: 440, y: 260, width: 80, height: 60 };
const SKIP: Rect = { x: 440, y: 440, width: 80, height: 40 };

/** Hasta dónde juega el bot. */
const GOALS = {
  service: (s: Snapshot) => s.phase === 'service' && s.customers.length >= 4,
  playing: (_: Snapshot, playing?: string) => playing !== undefined,
  minion: (s: Snapshot, playing?: string) => playing === 'devolver' && s.fragments >= 1,
  charged: (s: Snapshot) => s.charged && s.phase === 'service',
  hunt: (s: Snapshot) => s.commander === 'hunt',
  bossEnters: (s: Snapshot) => s.commander === 'shadow',
  /** Ya acecha, y se ha ido alguien. */
  stalked: (s: Snapshot) => s.dread > 0,
  bossAgain: (s: Snapshot) => s.commander === 'again',
  bossPlaying: (_: Snapshot, playing?: string) => playing === 'duelo',
  bossHurt: (s: Snapshot, playing?: string) => playing === 'duelo' && s.commanderBroken >= 0.4,
  awarding: (s: Snapshot) => s.awarding,
  forcing: (s: Snapshot) => s.forcing,
  forceReady: (s: Snapshot) => s.force.ready,
  prize: (s: Snapshot) => s.phase === 'prizeCard' && s.panel,
  overtime: (s: Snapshot) => s.overtime && s.customers.length >= 2,
  jumping: (s: Snapshot) => s.jumping,
  nextDimension: (s: Snapshot) => s.lap >= 2 && s.phase === 'entryCard' && !s.jumping,
  /** Alguien va por el aire, y el váter ya está rebosando. */
  turdFlying: (s: Snapshot) => s.turdFlying,
  flooding: (s: Snapshot) => s.phase === 'over' && s.toilet === INFINITE.clog.max,
  over: (s: Snapshot) => s.over,
  /** La primera partida: la bronca, el abrazo, el gas mudo, cuando habla y cuando ya es el botón. */
  scolded: (s: Snapshot) => s.guide.line === 'squeeze',
  hug: (_: Snapshot, playing?: string) => playing === 'estrujar',
  misfire: (s: Snapshot) => s.guide.line === 'misfire',
  isOpen: (s: Snapshot) => s.guide.line === 'isOpen',
  puff: (s: Snapshot) =>
    s.guide.form === 'puff' && !s.guide.quarrel && !s.busy && s.customers[0]?.arrived === true,
  gasSmells: (s: Snapshot) => s.guide.smelling,
  chasing: (s: Snapshot) => s.guide.chasing,
  overflow: (s: Snapshot) => s.guide.line === 'overflow',
  gasSpeaks: (s: Snapshot) => s.guide.line === 'goGet',
  gasButton: (s: Snapshot) => s.guide.form === 'button',
  plunger: (s: Snapshot) => s.guide.line === 'getThree',
  cardsLesson: (s: Snapshot) => s.guide.line === 'pickOne',
  firstCard: (s: Snapshot) => s.phase === 'entryCard' && s.panel,
  gasReady: (s: Snapshot) => s.guide.line === 'ready',
};
export type InfiniteGoal = keyof typeof GOALS;

export interface InfiniteBotOptions {
  /** No atiende a nadie: solo deja pasar el tiempo. */
  idle?: boolean;
  /** Tiempo de más al llegar, para ver el microjuego empezado. */
  extraMs?: number;
}

/** Juega el prototipo del infinito con la entrada abstracta y tiempo simulado, y para al llegar a `goal`. */
export async function playInfinite(
  game: Phaser.Game,
  goal: InfiniteGoal,
  { idle = false, extraMs = 0 }: InfiniteBotOptions = {},
): Promise<Snapshot> {
  const scene = () => game.scene.getScene('infinito') as InfiniteScene;
  const microgame = () => game.scene.getScene('microgame') as MicrogameScene;
  const input = game.registry.get('input') as InputManager;
  const frame = () =>
    new Promise<void>((done) => game.events.once(Phaser.Core.Events.POST_STEP, done));
  const at = ({ x, y, width, height }: Rect) => ({
    x: x + width / 2,
    y: y + height / 2,
    pointerId: 1,
  });
  /** Un toque, como los del jugador. */
  const tap = (rect: Rect) => {
    input.pointerDown(at(rect));
    input.pointerUp(at(rect));
  };
  let extraLeft = extraMs;
  let holding = false;

  if (!game.scene.isPaused('infinito')) game.scene.pause('infinito');
  const wantsToJump = goal === 'jumping' || goal === 'nextDimension';
  await frame();
  for (let i = 0; i < MAX_STEPS; i++) {
    const state = scene().snapshot();
    const active = game.scene.isActive('microgame');
    const playing = active && microgame().phase === 'playing';
    const id = playing ? microgame().instance && playingId(microgame()) : undefined;
    if (GOALS[goal](state, id)) {
      if (extraLeft <= 0) break;
      extraLeft -= STEP_MS;
    }
    const waiting = !active && !state.busy;
    if (state.guide.line && waiting) {
      // Ya ha llegado a donde iba: que se vea.
      if (i % 40 === 0 && extraLeft === extraMs) tap(CARD);
    } else if (state.guide.quarrel && !active) {
      // Se está abriendo el abrazo.
      await frame();
    } else if (state.panel) {
      if (i % 40 === 0) {
        // Con los huecos llenos habría que elegir cuál se deja: el bot se queda con las suyas.
        if (state.hand.length < INFINITE.slots) tap(CARD);
        if (scene().snapshot().panel) tap(SKIP);
      }
    } else if (wantsToJump && state.charged && !state.jumping && !holding) {
      input.pointerDown(at(FART_BUTTON));
      holding = true;
    } else if (playing && extraLeft === extraMs && !idle && !holding) {
      microgame().instance!.testHooks.playToWin(viewedInput(input, microgame().plan.view));
    } else if (
      !idle &&
      !holding &&
      waiting &&
      state.ordering === null &&
      extraLeft === extraMs &&
      i % 10 === 0
    ) {
      if (state.customers[0]?.arrived) tap(BUBBLE);
    }

    scene().tick(STEP_MS);
    if (active) microgame().tick();
    await Promise.resolve();
    await Promise.resolve();
    // Abrir y cerrar pantallas necesita un fotograma de verdad.
    const closed = !active || microgame().phase === 'closed';
    if (closed && (active || state.ordering !== null || state.commander)) await frame();
  }
  if (holding) input.pointerUp(at(FART_BUTTON));
  // En el resumen final ya no hay nada que parar, y así se puede tocar para volver a empezar.
  if (goal === 'over') game.scene.resume('infinito');
  await frame();
  return scene().snapshot();
}

const playingId = (scene: MicrogameScene) =>
  (scene as unknown as { launch: { definition: { id: string } } }).launch.definition.id;
