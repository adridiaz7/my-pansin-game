import { describe, expect, it } from 'vitest';
import type { Layered } from '../../audio/recorded';
import { resolveSound } from '../../audio/seleccion';
import { ANOCHE, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { anocheFrame, anocheSounds } from './anoche';
import { BEDROOM, CARRY, DOOR } from './anocheLayout';

const { at } = ANOCHE;
const frame = anocheFrame;
const heard = (from: number, to: number) => anocheSounds(from, to);

describe('las luces y el dormitorio', () => {
  it('empieza con las dos ventanas encendidas, el cartel y él sentado', () => {
    expect(frame(500)).toMatchObject({
      bedroomLight: 1,
      pansin: { pose: 'toilet', rise: 0 },
      carry: null,
      shoe: null,
    });
    expect(frame(500).card).toBeGreaterThan(0.9);
    expect(frame(at.cramp).card).toBe(0);
    expect(frame(500).dwarfs).toEqual([0, 0, 0]);
  });

  it('se encoge y tiembla solo su ventana', () => {
    const cramp = frame(at.fart + 100);
    expect(cramp.pansin.hunch).toBeGreaterThan(0.5);
    expect(cramp.windowShake).not.toBe(0);
    expect(frame(at.dwarfs[0]!).windowShake).toBe(0);
  });

  it('los cabezones asoman uno a uno', () => {
    const asoman = (ms: number) => frame(ms).dwarfs.filter((amount) => amount > 0).length;
    expect(at.dwarfs.map((ms) => asoman(ms + 300))).toEqual([1, 2, 3]);
  });

  it('se apaga la luz, salen estrellitas y ella le llama', () => {
    expect(frame(at.lightsOut - 1)).toMatchObject({ bedroomLight: 1, stars: null, shout: 0 });
    expect(frame(at.lightsOut + 300).bedroomLight).toBe(0);
    expect(frame(at.lightsOut + 300).stars).not.toBeNull();
    expect(frame(at.shout + 500).shout).toBe(1);
  });
});

describe('la duda', () => {
  it('se levanta de golpe con los brazos en alto', () => {
    expect(frame(at.standUp + 400)).toMatchObject({ pansin: { pose: 'drama', rise: 1 }, yes: 1 });
  });

  it('se lo piensa, de pie, y se sienta despacio', () => {
    expect(frame(at.doubt + 100).pansin).toMatchObject({ pose: 'belly', rise: 1 });
    const half = frame(at.sit + 450).pansin.rise;
    expect(half).toBeGreaterThan(0.2);
    expect(half).toBeLessThan(0.8);
    expect(frame(at.no + 700)).toMatchObject({ pansin: { pose: 'toilet', rise: 0 }, no: 1 });
  });
});

describe('por qué no va', () => {
  const word = (ms: number, id: string) => frame(ms).words.some((written) => written.id === id);

  it('le rugen las tripas mientras duda: se encoge y tiembla su ventana', () => {
    expect(at.growl).toBeGreaterThanOrEqual(at.doubt);
    expect(at.growl).toBeLessThan(at.sit);
    expect(heard(at.growl - 1, at.growl)).toEqual(['intro.tripas']);
    expect(frame(at.growl + 350).pansin.hunch).toBeGreaterThan(0.5);
    expect(frame(at.growl + 350).windowShake).not.toBe(0);
    expect(word(at.growl + 350, 'cramp')).toBe(true);
  });

  it('dice que no va y, ya sentado, se le escapa', () => {
    expect(at.relief).toBeGreaterThan(at.no);
    expect(frame(at.relief).pansin).toMatchObject({ pose: 'toilet', rise: 0 });
    expect(heard(at.relief - 1, at.relief)).toEqual(['intro.pedo']);
    expect(frame(at.relief + 300).no).toBe(1);
    expect(word(at.relief + 300, 'fart')).toBe(true);
    expect(frame(at.relief + 120).windowShake).not.toBe(0);
  });

  it('las sombras esperan a que acabe', () => {
    expect(at.carry - at.relief).toBeGreaterThanOrEqual(800);
    expect(word(at.carry, 'fart')).toBe(false);
    expect(frame(at.carry).windowShake).toBe(0);
  });
});

describe('la escalada', () => {
  const { runMs, upMs, inMs } = ANOCHE.climb;
  const sill = BEDROOM.y + BEDROOM.height;

  it('cada uno llega por la izquierda, trepa hasta su ventana y se mete antes de asomar', () => {
    at.dwarfs.forEach((peek, i) => {
      const start = peek - runMs - upMs - inMs;
      const climber = (ms: number) => frame(ms).climbers[i];
      expect(climber(start - 1)).toBeNull();
      expect(climber(start)!.x).toBeLessThan(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2);
      expect(climber(start + runMs / 2)).toMatchObject({ y: CARRY.groundY, stage: 'run' });
      const half = climber(start + runMs + upMs / 2)!;
      expect(half.stage).toBe('climb');
      expect(half.y).toBeLessThan(CARRY.groundY);
      expect(half.y).toBeGreaterThan(sill);
      expect(climber(peek - 1)).toMatchObject({ stage: 'in' });
      expect(climber(peek)).toBeNull();
    });
  });

  it('trepa sin bajar nunca', () => {
    let last = Infinity;
    for (let ms = at.dwarfs[0]! - upMs - inMs; ms < at.dwarfs[0]! - inMs; ms += 20) {
      const { y } = frame(ms).climbers[0]!;
      expect(y).toBeLessThanOrEqual(last);
      last = y;
    }
  });
});

describe('las sombras', () => {
  it('salen por la puerta, pequeñas, y se van por la izquierda ya en primer plano', () => {
    const halfWide = (MAX_GAME_WIDTH - GAME_WIDTH) / 2;
    expect(frame(at.carry).carry).toEqual({ x: DOOR.x + DOOR.width / 2, depth: 0 });
    expect(frame(at.slow).carry!.depth).toBe(1);
    expect(frame(at.gone - 1).carry!.x + CARRY.halfLength).toBeLessThan(-halfWide + 5);
    expect(frame(at.gone).carry).toBeNull();
    let last = Infinity;
    for (let ms = at.carry; ms < at.gone; ms += 50) {
      expect(frame(ms).carry!.x).toBeLessThanOrEqual(last);
      last = frame(ms).carry!.x;
    }
  });

  it('la puerta se abre para que salgan y se cierra detrás', () => {
    expect(frame(at.carry - 300).door).toBe(0);
    expect(frame(at.carry + 100).door).toBe(1);
    expect(frame(at.shoe).door).toBe(0);
    expect(heard(at.carry - 1, at.carry)).toContain('intro.portazo');
  });

  it('el zapato cae delante de la puerta y ahí se queda', () => {
    expect(frame(at.shoe - 1).shoe).toBeNull();
    expect(frame(at.shoe + 1).shoe!.fall).toBeLessThan(0.1);
    const landed = frame(at.end).shoe!;
    expect(landed.fall).toBe(1);
    expect(landed.x).toBeGreaterThan(DOOR.x);
    expect(landed.x).toBeLessThan(DOOR.x + DOOR.width);
  });
});

describe('lo que suena', () => {
  it('cada cosa suena una vez, al cruzar su instante', () => {
    // Hasta el retortijón, solo los grillos.
    expect(heard(0, at.cramp - 1)).toEqual(['intro.noche']);
    expect(heard(at.cramp - 1, at.cramp)).toEqual(['intro.tripas']);
    expect(heard(at.cramp, at.cramp)).toEqual([]);
    expect(heard(at.fart - 16, at.fart)).toEqual(['intro.pedo']);
  });

  it('un ruidito por cada cabezón, y corren como Pansin: al llegar cada uno y, al llevársela, dos seguidas', () => {
    const count = (name: string) => heard(-1, at.end).filter((sound) => sound === name).length;
    expect(count('intro.asoman')).toBe(3);
    expect(count('pasos')).toBe(3 + 2);
  });

  it('dice que ya va al levantarse y, tras el suspiro, que no va', () => {
    expect(heard(at.standUp - 1, at.standUp)).toEqual(['intro.yavoy']);
    expect(heard(at.sit - 1, at.no)).toEqual(['intro.suspiro', 'intro.novoy']);
  });

  it('la pelea llena la oscuridad, de las primeras estrellas a que él se levante', () => {
    const { sound } = resolveSound('intro.pelea')!.source as { sound: Layered };
    const lastsMs =
      1000 * Math.max(...sound.sound.layers.map((layer) => (layer.at ?? 0) + layer.durationS));
    const from = at.lightsOut + 150;
    expect(heard(from - 1, from)).toEqual(['intro.pelea']);
    expect(from + lastsMs).toBeGreaterThan(at.standUp - 150);
    expect(from + lastsMs).toBeLessThanOrEqual(at.standUp);
    expect(heard(at.shout - 1, at.shout)).toEqual(['intro.pansiiin']);
  });

  it('todo sale del catálogo y no depende de cuántos tramos se pida', () => {
    const whole = heard(-1, at.end);
    for (const name of whole) expect(resolveSound(name), name).toBeDefined();
    const pieces: string[] = [];
    for (let ms = -1; ms < at.end; ms += 97) pieces.push(...heard(ms, ms + 97));
    expect(pieces).toEqual(whole);
  });
});
