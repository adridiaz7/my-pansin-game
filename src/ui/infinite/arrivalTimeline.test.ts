import { describe, expect, it } from 'vitest';
import { ENTRY, Film, OPENING } from '../../microgames/duelo/film';
import { createDuel } from '../../microgames/duelo/logic';
import { createRng } from '../../core/rng';
import { ARRIVAL_MS, arrivalFrame, CUES, cuesBetween } from './arrivalTimeline';

/** Dónde se ve a alguien en el primer fotograma del duelo, en píxeles de juego. */
function firstShot() {
  const duel = createDuel({
    difficulty: 1,
    speed: 1,
    variant: 0,
    durationMs: 60_000,
    rng: createRng('a'),
  });
  const { body, camera } = new Film(duel, () => undefined, { x: 0, y: 0 });
  return {
    x: ((body.x - camera.x) * camera.zoom + 640) * 0.75,
    y: ((body.y - camera.y) * camera.zoom + 360) * 0.75,
    scale: body.scale * camera.zoom * 0.75,
  };
}

describe('la llegada del jefe', () => {
  it.each(['shadow', 'again', 'ready'] as const)(
    'al acabar "%s", su sombra está justo donde empieza el duelo, y a oscuras',
    (stage) => {
      const { x, y, scale, dark, glow } = arrivalFrame(stage, ARRIVAL_MS[stage]);
      const shot = firstShot();
      expect(x).toBeCloseTo(shot.x);
      expect(y).toBeCloseTo(shot.y);
      expect(scale).toBeCloseTo(shot.scale);
      expect(dark).toBe(1);
      expect(glow).toBe(0);
    },
  );

  it('en el duelo no se mueve del sitio mientras sale de las sombras', () => {
    const duel = createDuel({
      difficulty: 1,
      speed: 1,
      variant: 0,
      durationMs: 60_000,
      rng: createRng('a'),
    });
    const film = new Film(duel, () => undefined, { x: 0, y: 0 });
    const { x, y, scale } = { ...film.body };
    for (let ms = 0; ms < ENTRY.emerge * 1_000; ms += 16) {
      duel.update(16);
      film.advance(16);
      expect(film.body).toMatchObject({ x, y, scale });
      expect(film.camera).toEqual(OPENING.camera);
    }
  });

  it('se acerca a cada paso y nunca se aleja', () => {
    let before = 0;
    for (let ms = 0; ms <= ARRIVAL_MS.shadow; ms += 20) {
      const { scale } = arrivalFrame('shadow', ms);
      expect(scale).toBeGreaterThanOrEqual(before);
      before = scale;
    }
  });

  it('anda despacio: más de un segundo entre paso y paso, y se ve venir cada zancada', () => {
    const steps = CUES.shadow.filter(([, cue]) => cue === 'step').map(([ms]) => ms);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i]! - steps[i - 1]!).toBeGreaterThan(1_000);
    }
    const [first] = steps;
    const halfway = arrivalFrame('shadow', first! + 250).scale;
    expect(halfway).toBeGreaterThan(arrivalFrame('shadow', first!).scale);
    expect(halfway).toBeLessThan(arrivalFrame('shadow', first! + 1_000).scale);
  });

  it('cada sonido se oye una vez, se avance como se avance', () => {
    const heard = [];
    for (let ms = 0; ms < ARRIVAL_MS.shadow; ms += 37) {
      heard.push(...cuesBetween('shadow', ms, ms + 37));
    }
    expect(heard).toEqual(CUES.shadow.map(([, cue]) => cue));
  });

  it('al vencerlo vuelve la luz', () => {
    expect(arrivalFrame('fall', 0).dark).toBe(1);
    expect(arrivalFrame('fall', ARRIVAL_MS.fall).dark).toBe(0);
  });
});
