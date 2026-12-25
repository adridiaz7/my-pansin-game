import { describe, expect, it } from 'vitest';
import { createDayFlow } from './dayFlow';

const BOSS_OUTRO_MS = 1_500;

const flow = (intro = true) =>
  createDayFlow({
    intro,
    pressGuardMs: 600,
    bossOutroMs: BOSS_OUTRO_MS,
  });

describe('las fases del día en pantalla', () => {
  it('no hay servicio hasta que se abre la tienda', () => {
    const day = flow();
    day.advance(10_000, false);
    expect(day.phase).toBe('intro');
    day.open();
    expect(day.phase).toBe('service');
  });

  it('sin presentación se empieza sirviendo', () => {
    expect(flow(false).phase).toBe('service');
  });

  it('al acabar espera a que se cierre el microjuego antes de evaluar', () => {
    const day = flow(false);
    day.end();
    day.advance(16, true);
    expect(day.phase).toBe('wrapUp');
    day.advance(16, false);
    expect(day.phase).toBe('results');
  });

  it('en la evaluación ignora los toques un momento, para no pulsar sin querer', () => {
    const day = flow(false);
    day.end();
    day.advance(16, false);
    expect(day.canPress).toBe(false);
    day.advance(599, false);
    expect(day.canPress).toBe(false);
    day.advance(1, false);
    expect(day.canPress).toBe(true);
  });

  it('el jefe se presenta antes de pelear, y la pelea empieza cuando se le dice', () => {
    const day = flow(false);
    day.fight();
    expect(day.phase).toBe('service');
    day.bossArrives();
    day.advance(60_000, false);
    expect(day.phase).toBe('bossIntro');
    day.fight();
    expect(day.phase).toBe('boss');
  });

  it('la despedida del jefe se puede saltar, pero no antes de que se cierre el microjuego', () => {
    const day = flow(false);
    day.bossArrives();
    day.fight();
    day.skipOutro();
    expect(day.phase).toBe('boss');
    day.end();
    day.skipOutro();
    day.advance(16, true);
    expect(day.phase).toBe('wrapUp');
    day.advance(16, false);
    expect(day.phase).toBe('results');
  });

  it('si queda algo por ver de la despedida, se salta el resto y espera solo eso', () => {
    const day = flow(false);
    day.bossArrives();
    day.fight();
    day.end();
    day.skipOutro(900);
    day.advance(899, false);
    expect(day.phase).toBe('wrapUp');
    day.advance(1, false);
    expect(day.phase).toBe('results');
  });

  it('tras el jefe se ve un momento cómo ha quedado su objeto', () => {
    const day = flow(false);
    day.bossArrives();
    day.fight();
    day.end();
    day.advance(5_000, true);
    day.advance(BOSS_OUTRO_MS - 1, false);
    expect(day.phase).toBe('wrapUp');
    day.advance(1, false);
    expect(day.phase).toBe('results');
  });

  it('acabar dos veces no reinicia la espera', () => {
    const day = flow(false);
    day.end();
    day.advance(16, false);
    day.advance(600, false);
    day.end();
    expect(day.phase).toBe('results');
  });
});
