import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, MAX_GAME_WIDTH, GAME_WIDTH, PORTAZO } from '../../config';
import { resolveSound } from '../../audio/seleccion';
import { CENTER } from './camera';
import { portazoFrame, portazoSounds, type PortazoFrame } from './portazo';

const { at } = PORTAZO;
const every = (look: (frame: PortazoFrame, ms: number) => void) => {
  for (let ms = 0; ms <= at.end; ms += 10) look(portazoFrame(ms), ms);
};

describe('el portazo y la salida del baño', () => {
  it('empieza en el plano del baño y acaba en el del mostrador: no hay saltos al enlazar', () => {
    expect(portazoFrame(0)).toMatchObject({ place: 'bathroom', camera: CENTER, door: 0 });
    const last = portazoFrame(at.end);
    expect(last).toMatchObject({ place: 'shop', camera: CENTER, dust: null, letter: 1 });
    expect(last.pansin).toEqual({ way: 1, hop: 0, tilt: 0, arrived: true });
    expect(last.words.every(({ amount }) => amount === 0)).toBe(true);
  });

  it('del baño a la tienda se pasa justo con la puerta cerrada', () => {
    let before = portazoFrame(0);
    let changes = 0;
    every((frame) => {
      if (frame.place !== before.place) {
        changes++;
        expect(frame.door).toBe(1);
        expect(before.door).toBeGreaterThan(0.85);
      }
      before = frame;
    });
    expect(changes).toBe(1);
  });

  it('mientras está cerrada no se le ve, y sale cuando ya está abierta', () => {
    every(({ pansin, door }, ms) => {
      if (door === 1) expect(pansin === null || pansin.way === 0).toBe(true);
      if (pansin && pansin.way > 0.02 && ms < at.arrive - 600) expect(door).toBeLessThan(0.2);
    });
  });

  it('al final la puerta se queda entreabierta antes de que él llegue', () => {
    expect(portazoFrame(at.arrive - 10).door).toBeCloseTo(0.86);
    expect(portazoFrame(at.end).door).toBeCloseTo(0.86);
  });

  it('la cámara retrocede con él, sin tirones y sin enseñar el borde del dibujo', () => {
    let before = portazoFrame(at.open);
    every((frame, ms) => {
      const { x, y, zoom } = frame.camera;
      expect(Math.abs(x - GAME_WIDTH / 2)).toBeLessThanOrEqual(
        (MAX_GAME_WIDTH / 2) * (1 - 1 / zoom) + 1e-6,
      );
      expect(Math.abs(y - GAME_HEIGHT / 2)).toBeLessThanOrEqual(
        (GAME_HEIGHT / 2) * (1 - 1 / zoom) + 1e-6,
      );
      if (ms <= at.open) return;
      expect(Math.abs(x - before.camera.x), `${ms}`).toBeLessThan(12);
      expect(zoom).toBeLessThanOrEqual(before.camera.zoom);
      before = frame;
    });
  });

  it('suena el golpe, la cisterna, los tropiezos y la puerta, y todo existe', () => {
    const heard = portazoSounds(0, at.end);
    expect(heard).toEqual(
      expect.arrayContaining(['intro.portazo', 'intro.cisterna', 'puertaBano', 'pasos']),
    );
    for (const name of heard) expect(resolveSound(name), name).toBeDefined();
  });
});
