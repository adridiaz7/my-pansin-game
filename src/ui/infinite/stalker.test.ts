import { describe, expect, it } from 'vitest';
import { ARRIVAL_MS } from './arrivalTimeline';
import { OMEN, PREY_X, SKY, Stalker, type StalkCue, type StalkInput } from './stalker';

const STEP_MS = 16;
const idle: StalkInput = { stalked: false, dread: 0, hunting: false };
const on = (dread = 0): StalkInput => ({ stalked: true, dread, hunting: false });
function run(stalker: Stalker, ms: number, input: StalkInput, look: () => void = () => {}) {
  const cues: StalkCue[] = [];
  for (let spent = 0; spent < ms; spent += STEP_MS) {
    stalker.update(STEP_MS, input);
    cues.push(...stalker.drain());
    look();
  }
  return cues;
}

describe('el jefe que acecha', () => {
  it('sin los tres desatascadores no se ve nada', () => {
    const stalker = new Stalker();
    expect(run(stalker, 3_000, idle)).toEqual([]);
    expect(stalker).toMatchObject({ visible: 0, body: 0, ember: 0, hush: 0, scary: false });
    expect(stalker.fogAt(200)).toBe(0);
  });

  it('avisa por orden: respira y se empañan todas; después, la brasa; y solo entonces sale la sombra', () => {
    const stalker = new Stalker();
    expect(run(stalker, OMEN.ember - 100, on())).toEqual(['breath']);
    expect(stalker.hush).toBeGreaterThan(0.5);
    expect(stalker.scary).toBe(true);
    for (const x of [159, 420, 570, 720]) expect(stalker.fogAt(x)).toBeGreaterThan(0.9);
    expect(stalker.ember).toBe(0);
    expect(run(stalker, 900, on())).toEqual(['ember']);
    expect(stalker.ember).toBeGreaterThan(0);
    expect(stalker).toMatchObject({ body: 0, x: SKY.x });
    run(stalker, 3_000, on());
    expect(stalker.body).toBe(1);
    expect(stalker.hush).toBe(0);
  });

  it('ronda la cola entera, sin salirse, y solo empaña a quien tiene cerca', () => {
    const stalker = new Stalker();
    run(stalker, OMEN.roams + 2_000, on(0.5));
    const seen: number[] = [];
    run(stalker, 60_000, on(0.5), () => {
      seen.push(stalker.x);
      // El color de la cara se tiene que seguir viendo.
      for (const x of [159, 420, 570, 720]) expect(stalker.fogAt(x)).toBeLessThanOrEqual(0.5);
      expect(stalker.fogAt(stalker.x + 150)).toBe(0);
    });
    expect(Math.min(...seen)).toBeGreaterThan(150);
    expect(Math.max(...seen)).toBeLessThan(760);
    expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(400);
  });

  it('con cada cliente que se va respira, pisa y crece', () => {
    const stalker = new Stalker();
    run(stalker, 8_000, on());
    let { height } = stalker;
    for (const dread of [0.34, 0.67]) {
      expect(run(stalker, 4_000, on(dread))).toEqual(['breath', 'step']);
      expect(stalker.height).toBeGreaterThan(height + 20);
      ({ height } = stalker);
    }
  });

  it('al acabarse la espera llega detrás del primero, esté donde esté, antes de que se vaya la luz', () => {
    for (let ms = 6_000; ms < 30_000; ms += 1_700) {
      const stalker = new Stalker();
      run(stalker, ms, on(0.7));
      const cues = run(stalker, ARRIVAL_MS.hunt, { stalked: false, dread: 1, hunting: true });
      expect(cues).toEqual(['breath']);
      expect(stalker.x).toBeCloseTo(PREY_X, 0);
    }
  });

  it('si se gasta un desatascador se esfuma, y al recuperarlo vuelve a avisar', () => {
    const stalker = new Stalker();
    run(stalker, 8_000, on());
    run(stalker, 800, idle);
    expect(stalker).toMatchObject({ visible: 0, body: 0, scary: false });
    expect(run(stalker, 1_000, on())).toEqual(['breath']);
  });
});
