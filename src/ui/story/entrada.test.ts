import { describe, expect, it } from 'vitest';
import { ENTRADA, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { entradaFrame, entradaSounds, type EntradaFrame } from './entrada';

const { at, walks, noises } = ENTRADA;
const every = (stepMs: number, look: (frame: EntradaFrame, ms: number) => void) => {
  for (let ms = 0; ms <= at.end; ms += stepMs) look(entradaFrame(ms), ms);
};

describe('la entrada a la tienda', () => {
  it('va de la calle a la tienda y de la tienda al baño, sin volver atrás', () => {
    const places: string[] = [];
    every(20, ({ place }) => {
      if (places.at(-1) !== place) places.push(place);
    });
    expect(places).toEqual(['street', 'shop', 'bathroom']);
  });

  it('empieza en el plano del título y acaba en el del baño: no hay saltos al enlazar', () => {
    const still = { x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2, zoom: 1 };
    expect(entradaFrame(0).camera).toEqual(still);
    expect(entradaFrame(at.end).camera).toEqual(still);
    expect(entradaFrame(at.end)).toMatchObject({ place: 'bathroom', flash: 0, strain: 0 });
  });

  it('la cámara nunca enseña el borde del dibujo, ni en la pantalla más ancha', () => {
    every(20, ({ camera: { x, y, zoom } }, ms) => {
      const [halfWidth, halfHeight] = [MAX_GAME_WIDTH / 2 / zoom, GAME_HEIGHT / 2 / zoom];
      const reach = MAX_GAME_WIDTH / 2 - halfWidth;
      expect(Math.abs(x - GAME_WIDTH / 2), `${ms}`).toBeLessThanOrEqual(reach + 1e-6);
      expect(y - halfHeight, `${ms}`).toBeGreaterThanOrEqual(-1e-6);
      expect(y + halfHeight, `${ms}`).toBeLessThanOrEqual(GAME_HEIGHT + 1e-6);
    });
  });

  it('solo cambia de sitio con la pantalla llena de luz, y sin tirones por el camino', () => {
    let before = entradaFrame(0);
    every(10, (frame, ms) => {
      if (frame.place !== before.place) expect(frame.flash, `${ms}`).toBeGreaterThan(0.95);
      else {
        expect(Math.abs(frame.camera.x - before.camera.x), `${ms}`).toBeLessThan(12);
        expect(Math.abs(frame.camera.zoom - before.camera.zoom), `${ms}`).toBeLessThan(0.08);
      }
      before = frame;
    });
  });

  it('mira a un lado y luego al otro', () => {
    expect(entradaFrame(at.lookRight - 50).camera.x).toBeLessThan(GAME_WIDTH / 2 - 100);
    expect(entradaFrame(walks.toBathroom.from).camera.x).toBeGreaterThan(GAME_WIDTH / 2 + 100);
  });

  it('un sonido de paso por cada paso, y la campanilla al abrir', () => {
    const all = entradaSounds(0, at.end);
    const total = Object.values(walks).reduce((sum, { steps }) => sum + steps, 0);
    expect(all.filter((sound) => sound === 'intro.paso')).toHaveLength(total);
    expect(all.filter((sound) => sound === 'intro.campanilla')).toHaveLength(1);
    // Troceado en fotogramas suena lo mismo: ni se repite ni se pierde nada.
    const bits: string[] = [];
    for (let ms = 0; ms < at.end; ms += 16) {
      bits.push(...entradaSounds(ms, Math.min(at.end, ms + 16)));
    }
    expect(bits).toEqual(all);
  });

  it('los ruidos del baño empiezan al entrar', () => {
    expect(entradaSounds(0, at.enter)).not.toContain('intro.pedo');
    expect(entradaSounds(at.enter, at.lookRight)).toContain('intro.pedo');
  });

  it('está en un apuro: desde que se entra no pasa ni un segundo sin un ruido', () => {
    const gaps = noises.slice(1).map((noise, i) => noise.at - noises[i]!.at);
    // Al cruzar la puerta del baño hay un respiro algo mayor.
    expect(Math.max(...gaps)).toBeLessThan(1200);
    expect(gaps.filter((gap) => gap > 800)).toHaveLength(1);
    // Las voces se turnan.
    const farts = ['intro.pedo', 'intro.shitty', 'pedoSismico'];
    expect(entradaSounds(at.enter, at.end)).toEqual(expect.arrayContaining(farts));
  });

  it('el mismo ruido nunca sale dos veces a la vez', () => {
    for (const id of ['cramp', 'fart', 'plop'] as const) {
      const times = noises.filter(({ sound }) => sound === id).map((noise) => noise.at);
      times.slice(1).forEach((when, i) => expect(when - times[i]!, id).toBeGreaterThanOrEqual(900));
    }
  });
});
