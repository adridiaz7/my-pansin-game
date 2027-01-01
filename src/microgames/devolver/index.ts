import type * as Phaser from 'phaser';
import boardUrl from '../../../assets/sprites/menu_cartel_pequeno.webp';
import mugUrl from '../../../assets/sprites/infinito_vuelo_taza.webp';
import loafUrl from '../../../assets/sprites/producto_barra.webp';
import { es } from '../../i18n/es';
// Del mismo jefe: su nave, su figura y la mano del jugador son las del duelo.
import bossUrl from '../duelo/assets/guardia.webp';
import handUrl from '../duelo/assets/mano.webp';
import shipUrl from '../duelo/assets/nave.webp';
import { SceneCanvas } from '../sceneCanvas';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import soldierUrl from './assets/soldado.webp';
import { ENDING, Film } from './film';
import {
  BASE_DURATION_MS,
  createVolley,
  MAX_SPEED,
  placeOf,
  progressOf,
  SCENE,
  VARIANTS,
  type VolleyEvent,
} from './logic';
import { ART_NAMES, VolleyPainter, type VolleyArt } from './paint';

const URLS: Readonly<Record<keyof VolleyArt, string>> = {
  soldado: soldierUrl,
  nave: shipUrl,
  jefe: bossUrl,
  pan: loafUrl,
  taza: mugUrl,
  mano: handUrl,
  cartel: boardUrl,
};
const keyOf = (name: string) => `devolver_${name}`;

/** Lo que suena con cada cosa que pasa. */
const SOUNDS: Partial<Record<VolleyEvent['kind'], string>> = {
  swing: 'aire',
  return: 'tropa.sarten',
  clang: 'tropa.casco',
  hurt: 'plaf',
};
const SHOT = 'tropa.tiro';
const BREATH = 'duelo.respira';
/** El bot golpea cuando ya los tiene encima, como una persona. */
const BOT_AT = 0.55;

/** ¡Devuélvelos!: lo que piden los esbirros de la dimensión espacial. */
export const devolver: MicrogameDefinition = {
  kind: 'step',
  id: 'devolver',
  ...es.microgames.devolver,
  usesActionButton: false,
  variants: VARIANTS.length,
  sounds: [...Object.values(SOUNDS), SHOT, BREATH],
  products: ['disparos'],
  baseDurationMs: BASE_DURATION_MS,
  maxSpeed: MAX_SPEED,
  preload(scene) {
    for (const name of ART_NAMES) scene.load.image(keyOf(name), URLS[name]);
  },
  create({ scene, area, difficulty, speed, variant, durationMs, rng, input, playSound }) {
    const volley = createVolley({ difficulty, speed, variant, durationMs, rng });
    const film = new Film(volley);
    const art = Object.fromEntries(
      ART_NAMES.map((name) => [name, scene.textures.get(keyOf(name)).getSourceImage()]),
    ) as unknown as VolleyArt;
    const painter = new VolleyPainter(art, volley, es.devolver);
    const canvas = new SceneCanvas(scene, area, {
      key: keyOf('lienzo'),
      size: SCENE,
      opaque: false,
      paint: (pen) => painter.paint(pen, film),
    });
    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let started = false;
    let missed = 0;
    let doorHit = false;
    let breathed = false;

    const listen = () => {
      for (const event of volley.drain()) {
        film.react(event);
        const sound = SOUNDS[event.kind];
        if (sound) playSound(sound);
        if (event.kind === 'fire') playSound(SHOT);
      }
    };
    const offs = [
      input.on('pointerMove', (at) => film.aim(canvas.toScene(at))),
      input.on('pointerDown', (at) => {
        if (!started) return;
        volley.press(canvas.toScene(at));
        listen();
      }),
    ];

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        if (volley.result) return;
        volley.update(dtMs);
        listen();
        film.advance(dtMs);
        if (film.misses.length > 0 && film.missed > missed) playSound(SHOT);
        missed = film.missed;
        if (film.doorHit && !doorHit) playSound('tropa.casco');
        doorHit = film.doorHit;
        if (volley.phase === 'won' && film.phaseS > ENDING.dark && !breathed) {
          breathed = true;
          playSound(BREATH);
        }
        if (volley.result) resolve(volley.result);
      },
      result,
      destroy() {
        for (const off of offs) off();
        canvas.destroy();
        // Puede llamarse dos veces: la segunda ya no encuentra las texturas.
        for (const key of ART_NAMES.map(keyOf)) {
          if ((scene as Phaser.Scene).textures.exists(key)) scene.textures.remove(key);
        }
      },
      testHooks: {
        playToWin(bot) {
          const shot = volley.shots.find((each) => !each.returned && progressOf(each) > BOT_AT);
          if (!shot) return;
          const at = { ...canvas.toArea(placeOf(shot)), pointerId: 1 };
          bot.pointerDown(at);
          bot.pointerUp(at);
        },
      },
    };
  },
};
