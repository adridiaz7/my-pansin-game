import pigeon1Url from '../../../assets/sprites/alcalde_paloma_vuelo_1.webp';
import pigeon2Url from '../../../assets/sprites/alcalde_paloma_vuelo_3.webp';
import gasUrl from '../../../assets/sprites/gas_verde.webp';
import hangingUrl from '../../../assets/sprites/historia_pansin_drama.webp';
import sandwichUrl from '../../../assets/sprites/infinito_bocata.webp';
import cactusUrl from '../../../assets/sprites/jefe_dormilon_cosa_cactus.webp';
import teapotUrl from '../../../assets/sprites/jefe_dormilon_cosa_tetera.webp';
import jarUrl from '../../../assets/sprites/jefe_dormilon_tarro.webp';
import cheeseUrl from '../../../assets/sprites/jefe_escritor_queso.webp';
import loafUrl from '../../../assets/sprites/producto_barra.webp';
import { es } from '../../i18n/es';
import binUrl from '../clasificar/assets/clasificar_cubo.webp';
import { trackHeld } from '../heldPointer';
import { SceneCanvas } from '../sceneCanvas';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import asleepUrl from './assets/monja_dormida.webp';
import furiousUrl from './assets/monja_furiosa.webp';
import queasyUrl from './assets/pansin_hinchado.webp';
import shopUrl from './assets/tienda.webp';
import halfUrl from './assets/ventosin_carga.webp';
import fullUrl from './assets/ventosin_lleno.webp';
import emptyUrl from './assets/ventosin_vacio.webp';
import { nextMove } from './bot';
import { HOOK_WATCHING } from './events';
import { type Cue, Film } from './film';
import {
  BASE_DURATION_MS,
  createDescent,
  MAX_SPEED,
  SCENE,
  VARIANTS,
  type DescentEvent,
} from './logic';
import { ART_NAMES, type HookArt, HookPainter } from './paint';

const URLS: Readonly<Record<keyof HookArt, string>> = {
  cuelga: hangingUrl,
  hinchado: queasyUrl,
  bocata: sandwichUrl,
  dormida: asleepUrl,
  furiosa: furiousUrl,
  paloma1: pigeon1Url,
  paloma2: pigeon2Url,
  tetera: teapotUrl,
  queso: cheeseUrl,
  cactus: cactusUrl,
  tarro: jarUrl,
  pan: loafUrl,
  cubo: binUrl,
  vacio: emptyUrl,
  carga: halfUrl,
  lleno: fullUrl,
  gas: gasUrl,
  tienda: shopUrl,
};
const keyOf = (name: string) => `gancho_${name}`;

/** Lo que suena con cada golpe y en el final. Provisionales: son sonidos que ya tenía el juego. */
const HIT_SOUNDS: Readonly<Record<Extract<DescentEvent, { kind: 'hit' }>['by'], string>> = {
  shelf: 'tropa.casco',
  laser: 'sable.chispa',
  pigeon: 'zureo',
};
const CUE_SOUNDS: Readonly<Record<Cue, string>> = {
  bite: 'plop',
  belly: 'tripas',
  fart: 'pedoSismico',
  inhale: 'aire',
  full: 'listo',
};
const GRAB = 'encontrar';

/** Pansin gancho: lo que hay que hacer para hacerse con un bocata de chorizo en el modo infinito. */
export const gancho: MicrogameDefinition = {
  kind: 'step',
  id: 'gancho',
  ...es.microgames.gancho,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: [...Object.values(HIT_SOUNDS), ...Object.values(CUE_SOUNDS), GRAB],
  products: ['bocata'],
  baseDurationMs: BASE_DURATION_MS,
  maxSpeed: MAX_SPEED,
  preload(scene) {
    for (const name of ART_NAMES) scene.load.image(keyOf(name), URLS[name]);
  },
  create({ scene, area, difficulty, speed, variant, durationMs, rng, input, playSound }) {
    const descent = createDescent({ difficulty, speed, variant, durationMs, rng });
    const film = new Film(descent);
    const art = Object.fromEntries(
      ART_NAMES.map((name) => [name, scene.textures.get(keyOf(name)).getSourceImage()]),
    ) as unknown as HookArt;
    const painter = new HookPainter(art, descent, es.gancho);
    const canvas = new SceneCanvas(scene, area, {
      key: keyOf('lienzo'),
      size: SCENE,
      opaque: false,
      paint: (pen) => painter.paint(pen, film),
    });
    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let started = false;
    let finger: number | undefined;
    let botHolds = false;

    const press = (at: { x: number; y: number; pointerId: number }) => {
      if (!started || finger !== undefined) return;
      finger = at.pointerId;
      descent.aim(canvas.toScene(at).x);
      descent.hold(true);
    };
    let watching = false;
    const watch = (on: boolean) => {
      if (on === watching) return;
      watching = on;
      scene.events.emit(HOOK_WATCHING, on);
    };
    watch(true);
    // Quien ya tenía el dedo puesto durante el cartel no tiene que levantarlo.
    const held = trackHeld(input);
    const offs = [
      input.on('pointerDown', press),
      input.on('pointerMove', (at) => {
        // Con ratón se apunta sin pulsar; con un dedo ya puesto, los demás no cuentan.
        if (finger === undefined || finger === at.pointerId) descent.aim(canvas.toScene(at).x);
      }),
      input.on('pointerUp', ({ pointerId }) => {
        if (finger !== pointerId) return;
        finger = undefined;
        descent.hold(false);
      }),
    ];

    return {
      start() {
        started = true;
        const already = held.take();
        if (already) press(already);
      },
      update(dtMs) {
        if (descent.result) return;
        descent.update(dtMs);
        for (const event of descent.drain()) {
          film.react(event);
          if (event.kind === 'hit') playSound(HIT_SOUNDS[event.by]);
          else if (event.phase === 'won') playSound(GRAB);
        }
        film.advance(dtMs);
        watch(!descent.result && (descent.phase === 'enter' || descent.phase === 'won'));
        for (const cue of film.drain()) playSound(CUE_SOUNDS[cue]);
        if (descent.result) resolve(descent.result);
      },
      result,
      destroy() {
        watch(false);
        held.take();
        for (const off of offs) off();
        canvas.destroy();
        // Puede llamarse dos veces: la segunda ya no encuentra las texturas.
        for (const key of ART_NAMES.map(keyOf)) {
          if (scene.textures.exists(key)) scene.textures.remove(key);
        }
      },
      testHooks: {
        playToWin(bot) {
          const { x, hold } = nextMove(descent);
          const at = { ...canvas.toArea({ x, y: SCENE.height / 2 }), pointerId: 1 };
          bot.pointerMove(at);
          if (hold === botHolds) return;
          botHolds = hold;
          if (hold) bot.pointerDown(at);
          else bot.pointerUp(at);
        },
      },
    };
  },
};
