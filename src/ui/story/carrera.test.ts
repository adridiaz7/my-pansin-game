import { describe, expect, it } from 'vitest';
import { resolveSound } from '../../audio/seleccion';
import { CARRERA } from '../../config';
import { CENTER } from './camera';
import { carreraFrame, carreraSounds } from './carrera';

const { at, farts } = CARRERA;

describe('la huida al baño', () => {
  it('sale de donde estaba y acaba encerrado', () => {
    expect(carreraFrame(0)).toMatchObject({ place: 'shop', camera: CENTER, door: 0.86 });
    expect(carreraFrame(0).pansin).toMatchObject({ way: 1, hop: 0, arrived: false });
    expect(carreraFrame(at.slam)).toMatchObject({ pansin: null, door: 1 });
    const last = carreraFrame(at.end);
    expect(last.dust).toBeNull();
    expect(last.words.every(({ amount }) => amount === 0)).toBe(true);
  });

  it('va siempre hacia el baño, y llega con la puerta abierta', () => {
    let before = 1;
    for (let ms = 0; ms < at.slam; ms += 10) {
      const { way } = carreraFrame(ms).pansin!;
      expect(way).toBeLessThanOrEqual(before);
      before = way;
    }
    expect(before).toBe(0);
    expect(carreraFrame(at.inside).door).toBeLessThan(0.1);
  });

  it('los pedos van cada vez más seguidos', () => {
    const gaps = farts.slice(1).map((ms, i) => ms - farts[i]!);
    for (const [i, gap] of gaps.slice(1).entries()) expect(gap).toBeLessThan(gaps[i]!);
    expect(farts.at(-1)).toBeLessThan(at.slam);
  });

  it('todo lo que suena existe, y el portazo cae justo con la puerta', () => {
    for (const sound of carreraSounds(-1, at.end)) expect(resolveSound(sound), sound).toBeDefined();
    expect(carreraSounds(at.slam - 1, at.slam)).toEqual(['intro.portazo']);
  });
});
