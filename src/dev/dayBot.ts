import * as Phaser from 'phaser';
import type { InputManager } from '../ui/InputManager';
import { viewedInput } from '../ui/scopedInput';
import type { MicrogameScene } from '../scenes/MicrogameScene';
import type { ShopScene } from '../scenes/ShopScene';
import { PAPER } from '../config';
import type { Rect } from '../ui/coords';
import { paperRect } from '../ui/shop/paperLayout';
import { BUBBLE } from '../ui/shop/queueLayout';

/** Un fotograma simulado. */
const STEP_MS = 16;
/**
 * El juego propio de un jefe no abre pantallas: basta con dejar pintar de vez en cuando. Con un fotograma
 * real por cada simulado, una pelea duraría lo mismo que jugándola.
 */
const BOSS_STEPS_PER_FRAME = 8;
/** Tope de fotogramas, para que un fallo no deje el bot dando vueltas. */
const MAX_STEPS = 100_000;

/**
 * Juega el día entero, como un jugador que no falla: abre, toca al atendido y resuelve cada microjuego
 * con su propio bot, todo por la entrada abstracta. El tiempo es simulado, así que da lo mismo lo
 * cargada que esté la máquina.
 */
export async function playDay(game: Phaser.Game): Promise<void> {
  const shop = () => game.scene.getScene('shop') as ShopScene;
  const microgame = () => game.scene.getScene('microgame') as MicrogameScene;
  const input = game.registry.get('input') as InputManager;
  const frame = () =>
    new Promise<void>((done) => game.events.once(Phaser.Core.Events.POST_STEP, done));
  const tap = ({ x, y, width, height }: Rect = BUBBLE) => {
    const position = { x: x + width / 2, y: y + height / 2 };
    input.pointerDown({ ...position, pointerId: 1 });
    input.pointerUp({ ...position, pointerId: 1 });
  };

  // La tienda parada: solo la mueve el bot.
  game.scene.pause('shop');
  await frame();

  for (let i = 0; i < MAX_STEPS; i++) {
    const { phase, ordering, bubble, paperLeft } = shop().snapshot();
    if (phase === 'results') break;
    const active = game.scene.isActive('microgame');
    if (phase === 'intro' || phase === 'bossIntro') tap();
    else if (active && microgame().phase === 'playing') {
      microgame().instance!.testHooks.playToWin(viewedInput(input, microgame().plan.view));
    } else if (phase === 'boss') shop().bossGame?.playToWin(input);
    else if (phase === 'service' && ordering === null && paperLeft > 0) {
      tap(paperRect(paperLeft - 1, PAPER.rolls));
    } else if (phase === 'service' && ordering === null && bubble) tap();

    shop().tick(STEP_MS);
    if (active) microgame().tick();
    // El resultado es una promesa: se atiende antes del siguiente fotograma.
    await Promise.resolve();
    await Promise.resolve();
    if (phase === 'boss' && shop().bossGame && i % BOSS_STEPS_PER_FRAME > 0) continue;
    // Abrir y cerrar pantallas necesita un fotograma de verdad.
    const closed = !active || microgame().phase === 'closed';
    if (closed && (active || ordering !== null || phase === 'boss' || phase === 'wrapUp'))
      await frame();
  }
  game.scene.resume('shop');
  await frame();
}
