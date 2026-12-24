import { describe, expect, it } from 'vitest';
import { BOSS_UI } from '../../config';
import { createBossIntro, outroFrame } from './cinematic';

const { darkMs, enterMs, talkMs, shrinkMs, rulesMs } = BOSS_UI.intro;
const BIG_MS = darkMs + enterMs + talkMs;

describe('la entrada del jefe', () => {
  it('primero se oscurece la tienda y suena la campanilla, sin nadie a la vista', () => {
    const intro = createBossIntro();
    intro.advance(darkMs - 1);
    expect(intro.frame).toMatchObject({ stage: 'dark', enter: 0, talking: false, seated: false });
    expect(intro.frame.shade).toBeGreaterThan(0.9);
  });

  it('entra en grande y habla cuando ya ha llegado', () => {
    const intro = createBossIntro();
    intro.advance(darkMs + enterMs / 2);
    expect(intro.frame.stage).toBe('big');
    expect(intro.frame.enter).toBeGreaterThan(0);
    expect(intro.frame.talking).toBe(false);
    intro.advance(enterMs / 2);
    expect(intro.frame).toMatchObject({ enter: 1, talking: true, shrink: 0, seated: false });
  });

  it('se encoge hasta su sitio y entonces se explican las reglas', () => {
    const intro = createBossIntro();
    intro.advance(BIG_MS + shrinkMs / 2);
    expect(intro.frame).toMatchObject({ stage: 'shrink', talking: false, seated: false });
    expect(intro.frame.shrink).toBeGreaterThan(0);
    intro.advance(shrinkMs / 2);
    expect(intro.frame).toMatchObject({ stage: 'rules', shrink: 1, seated: true });
    expect(intro.done).toBe(false);
    intro.advance(rulesMs);
    expect(intro.done).toBe(true);
  });

  it('un toque se salta la entrada, pero no las reglas; el segundo, también las reglas', () => {
    const intro = createBossIntro();
    intro.advance(darkMs);
    intro.skip();
    expect(intro.frame).toMatchObject({ stage: 'rules', seated: true });
    expect(intro.done).toBe(false);
    intro.skip();
    expect(intro.done).toBe(true);
  });

  it('da igual avanzar de golpe o a poquitos', () => {
    const [once, many] = [createBossIntro(), createBossIntro()];
    once.advance(BIG_MS + 100);
    for (let i = 0; i < BIG_MS + 100; i++) many.advance(1);
    expect(many.frame).toEqual(once.frame);
  });
});

describe('su despedida', () => {
  const { lookMs, enterMs: arriveMs } = BOSS_UI.outro;

  it('deja ver cómo ha quedado el objeto antes de salir en grande', () => {
    expect(outroFrame(lookMs)).toMatchObject({ shade: 0, enter: 0, talking: false });
    expect(outroFrame(lookMs + arriveMs)).toMatchObject({ shade: 1, enter: 1, talking: true });
  });
});
