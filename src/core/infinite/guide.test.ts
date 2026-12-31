import { describe, expect, it } from 'vitest';
import { createGuide, type Guide, type GuideLine } from './guide';

/** Pasa todas las frases pendientes y devuelve cuáles eran. */
function listen(guide: Guide): GuideLine[] {
  const heard: GuideLine[] = [];
  while (guide.line) {
    heard.push(guide.line);
    guide.next();
  }
  return heard;
}
const afterHug = () => {
  const guide = createGuide(true);
  listen(guide);
  guide.notice('hugged');
  listen(guide);
  return guide;
};
const asButton = () => {
  const guide = afterHug();
  guide.notice('bocataAsked');
  listen(guide);
  guide.notice('bocataServed');
  listen(guide);
  return guide;
};

describe('guía de la primera partida', () => {
  it('empieza con la bronca y después pide el abrazo', () => {
    const guide = createGuide(true);
    expect(guide.wantsHug).toBe(false);
    expect(listen(guide)).toEqual(['scold', 'excuse', 'squeeze']);
    expect(guide.wantsHug).toBe(true);
    expect(guide.form).toBe('none');
  });

  it('del abrazo sale un gas sin cara, que no dice nada', () => {
    const guide = createGuide(true);
    listen(guide);
    guide.notice('hugged');
    expect(guide.wantsHug).toBe(false);
    expect(guide.form).toBe('puff');
    expect(listen(guide)).toEqual(['whatsThat', 'notMine']);
    guide.notice('customerLost');
    expect(guide.line).toBeNull();
  });

  it('habla con el primer bocata y, al servirlo, se convierte en el botón', () => {
    const guide = afterHug();
    expect(guide.showsFart).toBe(false);
    guide.notice('bocataAsked');
    expect(guide.form).toBe('face');
    expect(listen(guide)).toEqual(['halt', 'comeFrom']);
    guide.notice('bocataServed');
    // Hasta que no lo ha explicado, no hay botón.
    expect(guide.showsFart).toBe(false);
    expect(listen(guide)).toEqual(['moreLeft']);
    expect(guide.form).toBe('button');
    expect(guide.showsFart).toBe(true);
  });

  it('los fragmentos salen en la columna cuando los explica', () => {
    const guide = asButton();
    expect(guide.showsFragments).toBe(false);
    guide.notice('fragment');
    expect(guide.showsFragments).toBe(true);
    expect(listen(guide)).toEqual(['plunger', 'plungerUse']);
  });

  it('explica cada cosa una sola vez', () => {
    const guide = asButton();
    for (const event of ['customerLost', 'fragment', 'charged'] as const) {
      guide.notice(event);
      expect(listen(guide).length).toBeGreaterThan(0);
      guide.notice(event);
      expect(listen(guide)).toEqual([]);
    }
    guide.notice('bocataAsked');
    guide.notice('bocataServed');
    expect(listen(guide)).toEqual([]);
  });

  it('si pasan dos cosas a la vez, las cuenta seguidas', () => {
    const guide = asButton();
    guide.notice('fragment');
    guide.notice('charged');
    expect(listen(guide)).toEqual(['plunger', 'plungerUse', 'ready']);
  });

  it('si se cambia de dimensión sin escucharle, no sigue con lo de antes', () => {
    const guide = asButton();
    guide.notice('fragment');
    guide.notice('charged');
    guide.hush();
    expect(guide.line).toBeNull();
    // Lo que ya estaba en la columna, ahí sigue.
    expect(guide).toMatchObject({ showsFart: true, showsFragments: true });
  });

  it('en las siguientes partidas no sale: todo está puesto y nadie habla', () => {
    const guide = createGuide(false);
    expect(guide).toMatchObject({
      form: 'button',
      wantsHug: false,
      showsFart: true,
      showsFragments: true,
      line: null,
    });
    for (const event of ['bocataAsked', 'bocataServed', 'fragment', 'charged'] as const) {
      guide.notice(event);
    }
    expect(guide.line).toBeNull();
  });
});
