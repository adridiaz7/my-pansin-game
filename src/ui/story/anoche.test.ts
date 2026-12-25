import { describe, expect, it } from 'vitest';
import { findEffect } from '../../audio/sfx';
import { ANOCHE, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { anocheFrame, anocheSounds } from './anoche';
import { CARRY, DOOR } from './anocheLayout';

const { at } = ANOCHE;
const frame = anocheFrame;
const heard = (from: number, to: number) => anocheSounds(from, to);
const LAND = at.title + ANOCHE.titleFallMs;

describe('las luces y el dormitorio', () => {
  it('empieza con las dos ventanas encendidas, el cartel y él sentado', () => {
    expect(frame(500)).toMatchObject({
      bedroomLight: 1,
      pansin: { pose: 'toilet', rise: 0 },
      carry: null,
      title: null,
      shoe: null,
      dawn: 0,
      fade: 0,
    });
    expect(frame(500).card).toBeGreaterThan(0.9);
    expect(frame(at.cramp).card).toBe(0);
    expect(frame(500).dwarfs).toEqual([0, 0, 0]);
  });

  it('se encoge y tiembla solo su ventana', () => {
    const cramp = frame(at.fart + 100);
    expect(cramp.pansin.hunch).toBeGreaterThan(0.5);
    expect(cramp.windowShake).not.toBe(0);
    expect(cramp.shake).toEqual({ x: 0, y: 0 });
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
    expect(heard(at.growl - 1, at.growl)).toEqual(['tripas']);
    expect(frame(at.growl + 350).pansin.hunch).toBeGreaterThan(0.5);
    expect(frame(at.growl + 350).windowShake).not.toBe(0);
    expect(word(at.growl + 350, 'cramp')).toBe(true);
  });

  it('dice que no va y, ya sentado, se le escapa', () => {
    expect(at.relief).toBeGreaterThan(at.no);
    expect(frame(at.relief).pansin).toMatchObject({ pose: 'toilet', rise: 0 });
    expect(heard(at.relief - 1, at.relief)).toEqual(['pedoSismico']);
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

describe('las sombras', () => {
  it('entran por la derecha, de fuera de la pantalla, y se van por la izquierda', () => {
    const halfWide = (MAX_GAME_WIDTH - GAME_WIDTH) / 2;
    expect(frame(at.carry).carry!.x - CARRY.halfLength).toBeGreaterThanOrEqual(
      GAME_WIDTH + halfWide,
    );
    expect(frame(at.gone - 1).carry!.x + CARRY.halfLength).toBeLessThan(-halfWide + 5);
    expect(frame(at.gone).carry).toBeNull();
    let last = Infinity;
    for (let ms = at.carry; ms < at.gone; ms += 50) {
      expect(frame(ms).carry!.x).toBeLessThanOrEqual(last);
      last = frame(ms).carry!.x;
    }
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

describe('el título y el amanecer', () => {
  it('cae, rebota y sacude la pantalla una sola vez, corta', () => {
    expect(frame(at.title - 1).title).toBeNull();
    expect(frame(at.title + 100).title!.fall).toBeLessThan(1);
    expect(frame(LAND).title).toMatchObject({ fall: 1 });
    expect(frame(LAND + ANOCHE.titleBounceMs / 2).title!.bounce).toBeGreaterThan(10);
    const shaking: number[] = [];
    for (let ms = 0; ms <= at.end; ms += 16) {
      const { x, y } = frame(ms).shake;
      if (x !== 0 || y !== 0) shaking.push(ms);
    }
    expect(shaking[0]).toBeGreaterThanOrEqual(LAND);
    expect(shaking.at(-1)).toBeLessThan(LAND + ANOCHE.shakeMs);
  });

  it('amanece y funde a negro del todo antes de acabar', () => {
    expect(frame(at.dawn).dawn).toBe(0);
    expect(frame(at.fade).dawn).toBe(1);
    expect(frame(at.end - 100).fade).toBe(1);
  });
});

describe('lo que suena', () => {
  it('cada cosa suena una vez, al cruzar su instante', () => {
    expect(heard(0, at.cramp - 1)).toEqual([]);
    expect(heard(at.cramp - 1, at.cramp)).toEqual(['tripas']);
    expect(heard(at.cramp, at.cramp)).toEqual([]);
    expect(heard(at.fart - 16, at.fart)).toEqual(['pedoSismico']);
    expect(heard(LAND - 16, LAND)).toEqual(['portazo']);
  });

  it('de tres en tres pasitos y luego a la carrera', () => {
    const count = (from: number, to: number) =>
      heard(from, to).filter((name) => name === 'pasos').length;
    expect(count(at.dwarfs[0]! - 1, at.lightsOut)).toBe(3);
    expect(count(at.carry - 1, at.gone)).toBeGreaterThan(8);
  });

  it('todo sale del catálogo y no depende de cuántos tramos se pida', () => {
    const whole = heard(-1, at.end);
    for (const name of whole) expect(findEffect(name), name).toBeDefined();
    const pieces: string[] = [];
    for (let ms = -1; ms < at.end; ms += 97) pieces.push(...heard(ms, ms + 97));
    expect(pieces).toEqual(whole);
  });
});
