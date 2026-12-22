import { describe, expect, it } from 'vitest';
import { createDayFlow } from './dayFlow';

const flow = (intro = true) => createDayFlow({ intro, pressGuardMs: 600 });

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

  it('acabar dos veces no reinicia la espera', () => {
    const day = flow(false);
    day.end();
    day.advance(16, false);
    day.advance(600, false);
    day.end();
    expect(day.phase).toBe('results');
  });
});
