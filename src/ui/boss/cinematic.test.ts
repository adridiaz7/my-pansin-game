import { describe, expect, it } from 'vitest';
import { findEffect } from '../../audio/sfx';
import { BOSS_UI, DAY_UI } from '../../config';
import { BOSS_IDS } from '../../core/bosses';
import { createBossIntro, outroFrame, outroSounds, readingMs, type BossIntro } from './cinematic';
import { OPENINGS } from './openings';

const { freezeMs, fleeMs, dropMs, silenceMs, knockMs, enterMs, talkMs, shrinkMs, rulesMs } =
  BOSS_UI.intro;
const guard = DAY_UI.pressGuardMs;
const opening = OPENINGS.alcalde;

const DROP_AT = freezeMs + fleeMs;
const LANDED_AT = DROP_AT + dropMs;
const KNOCKS_AT = LANDED_AT + silenceMs;
const OPEN_AT = KNOCKS_AT + 3 * knockMs;
const BIG_AT = OPEN_AT + opening.ms;
const RULES_AT = BIG_AT + enterMs + talkMs + shrinkMs;

const create = () => createBossIntro(opening, guard);
/** A esa altura de la entrada, con lo que ha sonado por el camino. */
function at(ms: number) {
  const intro = create();
  const sounds = intro.advance(ms);
  return { intro, sounds, frame: intro.frame };
}
const tapAfter = (intro: BossIntro, ms: number) => {
  intro.advance(ms);
  intro.skip();
  return intro.frame.stage;
};

describe('la persiana', () => {
  it('primero todos quietos, sin persiana ni jefe', () => {
    expect(at(freezeMs - 1).frame).toMatchObject({
      stage: 'freeze',
      fleeMs: 0,
      shake: 0,
      curtain: null,
      enter: 0,
      seated: false,
    });
  });

  it('tiembla el suelo y los clientes salen corriendo', () => {
    const { frame, sounds } = at(freezeMs + 100);
    expect(frame.stage).toBe('flee');
    expect(frame.fleeMs).toBe(100);
    expect(frame.shake).not.toBe(0);
    expect(sounds).toEqual(['empujon', 'pasos']);
  });

  it('cae de golpe, cada vez más deprisa, y al llegar abajo da un portazo', () => {
    const half = at(DROP_AT + dropMs / 2);
    expect(half.frame.stage).toBe('drop');
    expect(half.frame.curtain!.down).toBeLessThan(0.5);
    expect(half.sounds).not.toContain('portazo');
    const landed = at(LANDED_AT);
    expect(landed.frame.curtain).toMatchObject({ down: 1, lift: 0, knocks: 0, sinceLandMs: 0 });
    expect(landed.sounds).toContain('portazo');
  });

  it('la persiana se asienta y se va el polvo antes del primer golpe', () => {
    const { bounceMs, dustMs, shakeMs } = BOSS_UI.curtain;
    expect(silenceMs).toBeGreaterThan(Math.max(bounceMs, dustMs, shakeMs) + 200);
  });

  it('en el silencio no suena nada', () => {
    const { intro } = at(LANDED_AT);
    expect(intro.advance(silenceMs - 1)).toEqual([]);
    expect(intro.frame.stage).toBe('silence');
  });

  it('tres golpes, uno detrás de otro, cada uno con su sonido', () => {
    const { intro } = at(KNOCKS_AT - 1);
    for (let i = 1; i <= 3; i++) {
      expect(intro.advance(i === 1 ? 1 : knockMs)).toEqual(['embestida']);
      expect(intro.frame.curtain).toMatchObject({ knocks: i, sinceKnockMs: 0 });
    }
    expect(intro.frame.stage).toBe('knocks');
  });

  it('la abre a la manera del jefe y entonces desaparece', () => {
    const { intro } = at(OPEN_AT);
    expect(intro.frame).toMatchObject({ stage: 'open', curtain: { open: 0, lift: 0, knocks: 3 } });
    expect(intro.advance(opening.ms - 1)).toEqual(opening.cues.map(({ sound }) => sound));
    expect(intro.frame.curtain!.lift).toBeGreaterThan(0.9);
    intro.advance(1);
    expect(intro.frame).toMatchObject({ stage: 'big', curtain: null });
  });

  it('da igual avanzar de golpe o a poquitos', () => {
    const once = at(BIG_AT + 100);
    const many = create();
    const sounds: string[] = [];
    for (let i = 0; i < BIG_AT + 100; i++) sounds.push(...many.advance(1));
    expect(many.frame).toEqual(once.frame);
    expect(sounds).toEqual(once.sounds);
  });

  it('cada jefe tiene su apertura, y todos sus sonidos existen', () => {
    for (const id of BOSS_IDS) {
      const { cues, lift, ms } = OPENINGS[id];
      expect(ms).toBeGreaterThan(0);
      expect(lift(0)).toBeCloseTo(0);
      expect(lift(1)).toBeCloseTo(1);
      for (const { sound } of cues) expect(findEffect(sound), sound).toBeDefined();
    }
    const all = at(BIG_AT + enterMs + talkMs).sounds;
    for (const sound of all) expect(findEffect(sound), sound).toBeDefined();
  });
});

describe('el primer jefe', () => {
  const { closedMs, missingMs } = BOSS_UI.intro;
  const first = () => createBossIntro(opening, guard, talkMs, true);

  it('da el portazo, calla un momento, Pansin cae en que falta alguien y sigue lo de siempre', () => {
    const intro = first();
    expect(intro.advance(1)).toEqual(['portazo']);
    expect(intro.frame).toMatchObject({ stage: 'closed', missing: 0, fleeMs: 0, curtain: null });
    expect(intro.advance(closedMs - 2)).toEqual([]);
    expect(intro.frame.stage).toBe('closed');
    intro.advance(1 + missingMs / 2);
    expect(intro.frame).toMatchObject({ stage: 'missing', missing: 1, shake: 0 });
    intro.advance(missingMs / 2);
    expect(intro.frame).toMatchObject({ stage: 'freeze', missing: 0 });
    expect(intro.advance(freezeMs)).toEqual(['empujon', 'pasos']);
    expect(intro.frame.stage).toBe('flee');
  });

  it('también se salta de un toque', () => {
    expect(tapAfter(first(), guard)).toBe('big');
  });
});

describe('su presentación', () => {
  it('entra en grande, sin oscurecer nada, y habla cuando ya ha llegado', () => {
    const { intro, frame } = at(BIG_AT + enterMs / 2);
    expect(frame).toMatchObject({ stage: 'big', shade: 0, talking: false });
    expect(frame.enter).toBeGreaterThan(0);
    intro.advance(enterMs / 2);
    expect(intro.frame).toMatchObject({ enter: 1, talking: true, shrink: 0, seated: false });
  });

  it('se encoge hasta su sitio y entonces se explican las reglas', () => {
    const { intro } = at(RULES_AT - shrinkMs / 2);
    expect(intro.frame).toMatchObject({ stage: 'shrink', talking: false, seated: false });
    intro.advance(shrinkMs / 2);
    expect(intro.frame).toMatchObject({ stage: 'rules', shrink: 1, seated: true });
    expect(intro.done).toBe(false);
    intro.advance(rulesMs);
    expect(intro.done).toBe(true);
  });
});

describe('saltarla', () => {
  it('un toque lleva a la presentación, otro a las reglas y otro a la pelea', () => {
    const intro = create();
    expect(tapAfter(intro, guard)).toBe('big');
    expect(intro.frame.curtain).toBeNull();
    expect(tapAfter(intro, guard)).toBe('rules');
    expect(intro.done).toBe(false);
    tapAfter(intro, guard);
    expect(intro.done).toBe(true);
  });

  it('machacando no se pierde ni la presentación ni las reglas', () => {
    const intro = create();
    expect(tapAfter(intro, guard - 1)).toBe('flee');
    expect(tapAfter(intro, 1)).toBe('big');
    expect(tapAfter(intro, 0)).toBe('big');
    expect(tapAfter(intro, guard)).toBe('rules');
    tapAfter(intro, 0);
    expect(intro.done).toBe(false);
  });

  it('la guarda también vale cuando cada parte llega sola', () => {
    expect(tapAfter(at(BIG_AT).intro, guard - 1)).toBe('big');
    expect(tapAfter(at(RULES_AT).intro, guard - 1)).toBe('rules');
    expect(at(RULES_AT).intro.done).toBe(false);
  });

  it('saltando no suena de golpe lo que se ha dejado atrás', () => {
    const intro = create();
    tapAfter(intro, guard);
    expect(intro.advance(1)).toEqual([]);
  });
});

describe('su despedida', () => {
  const { lookMs, enterMs: arriveMs, talkMs: sayMs, closeMs } = BOSS_UI.outro;
  const closeAt = lookMs + arriveMs + sayMs;

  it('deja ver cómo ha quedado el objeto antes de salir en grande', () => {
    expect(outroFrame(lookMs)).toMatchObject({ shade: 0, enter: 0, talking: false });
    expect(outroFrame(lookMs + arriveMs)).toMatchObject({
      shade: 1,
      enter: 1,
      talking: true,
      curtain: null,
    });
  });

  it('al terminar vuelve a caer la persiana, abollada, y da su portazo', () => {
    expect(outroFrame(closeAt + 1).curtain).toMatchObject({ knocks: 3, lift: 0 });
    expect(outroFrame(closeAt + closeMs).curtain!.down).toBe(1);
    expect(outroSounds(0, closeAt)).toEqual([]);
    expect(outroSounds(closeAt, closeAt + closeMs)).toEqual(['portazo']);
    expect(outroSounds(closeAt + closeMs, closeAt + closeMs + 100)).toEqual([]);
  });
});

describe('las transiciones de su entrada', () => {
  const { worldZoom, settleMs, riseMs, popMs } = BOSS_UI.transition;

  it('la música calla mientras sube la persiana y entra cuando aparece él', () => {
    expect(at(OPEN_AT).frame.music).toBe(false);
    expect(at(BIG_AT - 1).frame.music).toBe(false);
    expect(at(BIG_AT).frame.music).toBe(true);
  });

  it('saltando la persiana, la música entra con la presentación', () => {
    const intro = create();
    tapAfter(intro, guard);
    expect(intro.frame.music).toBe(true);
  });

  it('su mundo se acerca mientras sube la persiana y se asienta después', () => {
    expect(at(BIG_AT).frame.zoom).toBeCloseTo(worldZoom);
    expect(at(BIG_AT + settleMs).frame.zoom).toBe(1);
    expect(at(RULES_AT).frame.zoom).toBe(1);
  });

  it('la mesa sube con las reglas, también si se ha saltado todo', () => {
    expect(at(RULES_AT).frame.rise).toBe(0);
    expect(at(RULES_AT + riseMs).frame.rise).toBe(1);
    const intro = create();
    tapAfter(intro, guard);
    tapAfter(intro, guard);
    expect(intro.frame).toMatchObject({ stage: 'rules', rise: 0, zoom: 1, speech: 0, plaque: 0 });
    intro.advance(riseMs);
    expect(intro.frame.rise).toBe(1);
    // La mesa llega antes de que un toque pueda empezar la pelea.
    expect(riseMs).toBeLessThan(guard);
  });

  it('una frase larga se queda el tiempo de leerla; una corta, lo de siempre', () => {
    const long = 'a'.repeat(160);
    expect(readingMs('Zzz…')).toBe(talkMs);
    expect(readingMs(long)).toBe(160 * BOSS_UI.intro.readMsPerLetter);
    // Si la voz tarda más que la lectura, espera a que acabe de hablar.
    expect(readingMs(long, 9_000)).toBe(9_000 + BOSS_UI.intro.afterVoiceMs);
    const intro = createBossIntro(opening, guard, readingMs(long));
    intro.advance(BIG_AT + enterMs + readingMs(long) - 1);
    expect(intro.frame.stage).toBe('big');
    intro.advance(1);
    expect(intro.frame.stage).toBe('shrink');
  });

  it('el bocadillo y las reglas salen y se quitan poco a poco', () => {
    const talkAt = BIG_AT + enterMs;
    expect(at(talkAt + popMs / 2).frame.speech).toBeCloseTo(0.5);
    expect(at(talkAt + popMs).frame.speech).toBe(1);
    expect(at(talkAt + talkMs - popMs / 2).frame.speech).toBeCloseTo(0.5);
    expect(at(RULES_AT + popMs / 2).frame.rules).toBeCloseTo(0.5);
    expect(at(RULES_AT + rulesMs - popMs / 2).frame.rules).toBeCloseTo(0.5);
  });
});
