import { describe, expect, it } from 'vitest';
import { resolveSound } from '../../audio/seleccion';
import { ENDING, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import type { Ending } from '../../core/ransom';
import { es } from '../../i18n/es';
import { endingEndMs, endingFrame, endingSounds, endingSteps, SACK_X } from './ending';

const { at } = ENDING;
const ENDINGS: Ending[] = ['full', 'partial', 'failed'];
const OUT_LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;

describe.each(ENDINGS)('lo común a los tres: %s', (ending) => {
  const frame = (ms: number) => endingFrame(ending, ms);

  it('empieza con la calle vacía, las luces apagadas y el cartel', () => {
    const first = frame(700);
    expect(first).toMatchObject({ pansin: null, sack: null, dwarfs: [], box: null, rain: 0 });
    expect(first.street).toMatchObject({ bedroomLight: 0, bathroomLight: 0, carry: null });
    expect(first.card).toBe(1);
  });

  it('Pansin sale con el saco, lo deja y corre al baño', () => {
    expect(frame(at.out + 500).pansin).toMatchObject({ holding: true });
    expect(frame(at.drop + 100)).toMatchObject({ sack: { x: SACK_X }, pansin: { holding: false } });
    expect(frame(at.cramp + 300).pansin!.pose).toBe('belly');
    const inside = frame(at.toilet + 300);
    expect(inside.pansin).toBeNull();
    expect(inside.street.bathroomLight).toBe(1);
  });

  it('llegan tres enanos y se cuenta el dinero, de cero a todo', () => {
    expect(frame(at.arrived).dwarfs).toHaveLength(3);
    expect(frame(at.arrived).dwarfs.every(({ x }) => x < SACK_X && x > 0)).toBe(true);
    expect(frame(at.count - 1).counted).toBeNull();
    expect(frame(at.count + 1).counted).toBeCloseTo(0, 1);
    expect(frame(at.verdict).counted).toBe(1);
  });

  it('se van con el saco y no queda ninguno a la vista', () => {
    const { flee } = ENDING[ending];
    expect(frame(flee - 1).sack).not.toBeNull();
    const gone = frame(flee + ENDING.fleeMs);
    expect(gone.sack).toBeNull();
    expect(gone.dwarfs).toEqual([]);
  });

  it('acaba en negro, con Pansin en la calle', () => {
    const end = endingEndMs(ending);
    expect(frame(end).fade).toBe(1);
    expect(frame(end - ENDING.fadeMs).fade).toBe(0);
    expect(frame(end - ENDING.fadeMs).pansin).not.toBeNull();
    expect(end).toBeLessThanOrEqual(25_000);
  });

  it('nadie da saltos mientras se le ve', () => {
    let before = frame(0);
    for (let ms = 20; ms <= endingEndMs(ending); ms += 20) {
      const now = frame(ms);
      if (before.pansin && now.pansin) {
        expect(Math.abs(now.pansin.x - before.pansin.x)).toBeLessThan(20);
      }
      before = now;
    }
  });

  it('cada ruido existe y suena una sola vez, se mire de golpe o a trozos', () => {
    const end = endingEndMs(ending);
    const all = endingSounds(ending, 0, end);
    for (const sound of all) expect(() => resolveSound(sound), sound).not.toThrow();
    const pieces: string[] = [];
    for (let ms = 0; ms < end; ms += 17) {
      pieces.push(...endingSounds(ending, ms, Math.min(end, ms + 17)));
    }
    expect(pieces).toEqual(all);
  });
});

describe('lo que cambia', () => {
  it('completo: la traen a hombros, él responde y esta vez sí sale', () => {
    const { carry, dropped, yes, out } = ENDING.full;
    expect(endingFrame('full', carry + 1).street.carry!.x).toBeLessThan(OUT_LEFT);
    expect(endingFrame('full', dropped - 1).street.carry).not.toBeNull();
    const down = endingFrame('full', dropped + 400);
    expect(down.street.carry).toBeNull();
    expect(down.amada).not.toBeNull();
    expect(down.dwarfs.map(({ pose }) => pose)).toEqual(['tired', 'tired', 'tired']);
    expect(endingFrame('full', yes + 400).yes).toBe(1);
    expect(endingFrame('full', out + 500).pansin!.pose).toBe('happy');
    // Con cara de pocos amigos hasta que él contesta.
    expect(endingFrame('full', yes - 1).amada!.mood).toBe('angry');
    expect(endingFrame('full', yes).amada!.mood).toBe('happy');
    expect(endingSounds('full', 0, endingEndMs('full'))).toContain('intro.yavoy');
  });

  it('a medias: vuelve uno solo y deja una caja', () => {
    const { back, box } = ENDING.partial;
    expect(endingFrame('partial', back + 400).dwarfs).toHaveLength(1);
    expect(endingFrame('partial', back + 400).dwarfs[0]!.holding).toBe('box');
    expect(endingFrame('partial', box + 300).box).not.toBeNull();
    expect(endingFrame('partial', endingEndMs('partial')).amada).toBeNull();
  });

  it('fallido: no vuelve nadie y se pone a llover', () => {
    const { rain } = ENDING.failed;
    expect(endingFrame('failed', rain - 1).rain).toBe(0);
    expect(endingFrame('failed', endingEndMs('failed')).rain).toBe(1);
    expect(endingFrame('failed', endingEndMs('failed'))).toMatchObject({ box: null, amada: null });
  });

  it('fallido: Pansin sale tranquilo y, ya bajo la lluvia, se echa a llorar', () => {
    const { out } = ENDING.failed;
    expect(endingFrame('failed', out + 500).pansin!.pose).toBe('calm');
    expect(endingFrame('failed', endingEndMs('failed')).pansin!.pose).toBe('crying');
  });
});

describe('los pasos', () => {
  it('primero la calle, con la cuenta de verdad, y luego la viñeta con sus frases', () => {
    for (const ending of ENDINGS) {
      const [street, ...panels] = endingSteps(ending, 1234, 2600);
      expect(street).toEqual({
        kind: 'cutscene',
        id: `final-${ending}`,
        ending: { ending, pot: 1234, price: 2600 },
      });
      const texts = panels.map((step) => ('text' in step ? step.text : undefined));
      expect(texts).toEqual([...es.finale[ending].lines]);
    }
  });

  it('el completo acaba con la última broma', () => {
    expect(es.finale.full.lines.at(-1)).toBe('…Espera. Ahora vengo.');
  });
});
