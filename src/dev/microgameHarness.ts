import * as Phaser from 'phaser';
import { RENDER_SCALE, type MicrogameZone } from '../config';
import type { Clock } from '../core/clock';
import type { ProductId } from '../core/recipes';
import { allMicrogames } from '../microgames/registry';
import type { Difficulty, MicrogameDefinition } from '../microgames/types';
import { MicrogameScene, openMicrogame } from '../scenes/MicrogameScene';
import { canvasView } from '../ui/coords';
import type { InputManager } from '../ui/InputManager';
import { viewedInput } from '../ui/scopedInput';

/** Un fotograma. Entero: con decimales, el redondeo haría distintas dos partidas idénticas. */
const STEP_MS = 16;
/** Diferencia de color a partir de la cual un píxel cuenta como cambiado. */
const PIXEL_TOLERANCE = 8;

export interface HarnessOptions {
  id: string;
  /** Solo los pasos de receta. */
  product?: ProductId;
  difficulty: Difficulty;
  seed: string;
  variant?: number;
  zone?: MicrogameZone;
}

/**
 * Mando a distancia para el test de contrato (ESPECIFICACIONES §10.3): abre un microjuego y lo avanza
 * fotograma a fotograma con tiempo simulado, sin esperar. No conoce ningún microjuego concreto.
 */
export function createMicrogameHarness(game: Phaser.Game) {
  const definitions = new Map(allMicrogames.map((item) => [item.id, item]));
  const scene = () => game.scene.getScene('microgame') as MicrogameScene;
  /**
   * Solo el reloj, sin la tienda: con cientos de partidas seguidas, la jornada llegaría a su hora de
   * cierre y abriría la evaluación encima del microjuego que se está probando.
   */
  const passTime = (ms: number) => (game.registry.get('clock') as Clock).advance(ms);
  let before = { objects: new Set<Phaser.GameObjects.GameObject>(), resources: count(scene) };

  /** Un fotograma simulado. */
  async function step(bot: boolean): Promise<void> {
    if (bot && scene().phase === 'playing') {
      const input = viewedInput(game.registry.get('input') as InputManager, scene().plan.view);
      scene().instance!.testHooks.playToWin(input);
    }
    passTime(STEP_MS);
    scene().tick();
    // El resultado es una promesa: se atiende antes del siguiente fotograma.
    await Promise.resolve();
    await Promise.resolve();
  }

  const state = () => {
    const { phase, playedMs, plan, result } = scene();
    return { phase, playedMs, durationMs: plan.durationMs, variant: plan.variant, result };
  };

  return {
    list: () =>
      allMicrogames.map((definition) => {
        const { kind, id, instruction, variants, usesActionButton } = definition;
        const products = definition.kind === 'step' ? definition.products : [];
        return { kind, id, instruction, variants, products, usesActionButton };
      }),

    /** Añade un microjuego solo para esta página: sirve para probar el propio test de contrato. */
    register(definition: MicrogameDefinition): void {
      definitions.set(definition.id, definition);
    },

    /** Abre el microjuego y lo deja parado en su primer instante. */
    async open({ id, zone = 'normal', ...order }: HarnessOptions): Promise<void> {
      const definition = definitions.get(id);
      if (!definition) throw new Error(`No existe el microjuego "${id}"`);
      // La tienda mueve el reloj: parada, solo lo mueve `step`.
      if (game.scene.isActive('shop')) game.scene.pause('shop');
      // Los fotogramas reales de la carga dejan decimales en el reloj: se sigue desde un entero.
      const { nowMs } = game.registry.get('clock') as Clock;
      passTime(Math.ceil(nowMs) - nowMs);
      await new Promise<void>((done) => {
        scene().events.once('before-microgame', () => {
          before = { objects: new Set(scene().children.list), resources: count(scene) };
          // Al acabar este fotograma el microjuego ya existe.
          game.events.once(Phaser.Core.Events.POST_RENDER, () => done());
        });
        openMicrogame(game, { definition, speed: 1, zone, hold: true, ...order });
      });
      while (scene().phase === 'intro') await step(false);
    },

    /** Juega hasta que se resuelva o hasta `untilMs` de juego. */
    async play({ bot, untilMs = Infinity }: { bot: boolean; untilMs?: number }) {
      while (scene().phase === 'playing' && scene().playedMs < untilMs) await step(bot);
      return state();
    },

    state,

    /** Cuántos píxeles pinta el microjuego fuera de su zona: compara la pantalla con y sin él. */
    async pixelsOutsideArea(): Promise<number> {
      const mine = scene()
        .children.list.filter((object) => !before.objects.has(object))
        .filter(
          (object): object is VisibleObject => 'visible' in object && object.visible === true,
        );
      const withGame = await readFrame(game);
      for (const object of mine) object.visible = false;
      const without = await readFrame(game);
      for (const object of mine) object.visible = true;
      return differencesOutside(game, scene().plan.zone, withGame, without);
    },

    /** Destruye el microjuego y cuenta lo que se ha dejado vivo; todo debe ser 0. */
    async leaks(): Promise<Record<string, number>> {
      const { scopedInput, instance } = scene();
      instance?.destroy();
      const listeners = scopedInput.liveCount;
      scene().cleanUp();
      // Phaser retira tweens y temporizadores en el fotograma siguiente.
      await readFrame(game);
      await readFrame(game);
      const now = count(scene);
      const left: Record<string, number> = { listeners };
      for (const key of Object.keys(now) as (keyof typeof now)[]) {
        left[key] = now[key] - before.resources[key];
      }
      return left;
    },
  };
}

export type MicrogameHarness = ReturnType<typeof createMicrogameHarness>;

type VisibleObject = Phaser.GameObjects.GameObject & { visible: boolean };

/** Lo que una escena tiene vivo ahora mismo. */
function count(getScene: () => MicrogameScene) {
  const { children, tweens, time, sound, events, scale } = getScene();
  // Phaser no publica estas listas en sus tipos.
  const clock = time as unknown as { _active: unknown[]; _pendingInsertion: unknown[] } | null;
  const total = (emitter: Phaser.Events.EventEmitter | null) =>
    emitter?.eventNames().reduce((sum, name) => sum + emitter.listenerCount(name), 0) ?? 0;
  return {
    objects: children?.list.length ?? 0,
    tweens: tweens?.getTweens().length ?? 0,
    timers: clock ? clock._active.length + clock._pendingInsertion.length : 0,
    sounds: (sound as unknown as { sounds: unknown[] } | null)?.sounds.length ?? 0,
    sceneEvents: total(events),
    scaleEvents: total(scale),
  };
}

/** Los píxeles del próximo fotograma. Hay que copiarlos justo al acabar de pintar. */
function readFrame(game: Phaser.Game): Promise<ImageData> {
  return new Promise((done) => {
    game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      const { width, height } = game.canvas;
      const copy = new OffscreenCanvas(width, height).getContext('2d', {
        willReadFrequently: true,
      })!;
      copy.drawImage(game.canvas, 0, 0);
      done(copy.getImageData(0, 0, width, height));
    });
  });
}

function differencesOutside(
  game: Phaser.Game,
  area: { x: number; y: number; width: number; height: number },
  a: ImageData,
  b: ImageData,
): number {
  const { margin } = canvasView(game.canvas.width, game.canvas.height);
  const left = (area.x + margin) * RENDER_SCALE;
  const right = left + area.width * RENDER_SCALE;
  const top = area.y * RENDER_SCALE;
  const bottom = top + area.height * RENDER_SCALE;
  let changed = 0;
  for (let y = 0; y < a.height; y++) {
    for (let x = 0; x < a.width; x++) {
      if (x >= left && x < right && y >= top && y < bottom) continue;
      const i = (y * a.width + x) * 4;
      const delta = Math.max(
        Math.abs(a.data[i]! - b.data[i]!),
        Math.abs(a.data[i + 1]! - b.data[i + 1]!),
        Math.abs(a.data[i + 2]! - b.data[i + 2]!),
      );
      if (delta > PIXEL_TOLERANCE) changed++;
    }
  }
  return changed;
}
