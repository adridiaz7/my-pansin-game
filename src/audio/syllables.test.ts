import { describe, expect, it } from 'vitest';
import { planPhrase } from './syllables';

/** Las sílabas tal como se ven escritas en la frase. */
const written = (text: string) => planPhrase(text).map(({ from, to }) => text.slice(from, to));

describe('división en sílabas', () => {
  it.each([
    ['panadero', ['pa', 'na', 'de', 'ro']],
    ['chocolate', ['cho', 'co', 'la', 'te']],
    ['calle perro', ['ca', 'lle', 'pe', 'rro']],
    ['queso guiso', ['que', 'so', 'gui', 'so']],
    ['bien cuidado', ['bien', 'cui', 'da', 'do']],
    ['día leer', ['dí', 'a', 'le', 'er']],
    ['hombre atlas', ['hom', 'bre', 'a', 'tlas']],
    ['instante', ['ins', 'tan', 'te']],
    ['muy bien, y hoy', ['muy', 'bien', 'y', 'hoy']],
  ])('%s', (text, expected) => {
    expect(written(text)).toEqual(expected);
  });

  it('lee el valenciano: apóstrofos, diéresis, tildes abiertas, x, ny y tx', () => {
    const text = "xiquet l'aniversari veïns estàtua associació any cotxe";
    const plan = planPhrase(text, 'va');
    expect(plan.map(({ from, to }) => text.slice(from, to)).join(' ')).toBe(
      "xi quet l'a ni ver sa ri ve ïns es tà tua as so cia ció any co txe",
    );
    expect(plan[0]!.onset).toBe('ch');
    expect(plan.at(-1)!.onset).toBe('ch');
    expect(plan.at(-3)!.coda).toBe('ñ');
    expect(plan.filter((s) => s.stressed).map(({ from, to }) => text.slice(from, to))).toEqual([
      'quet',
      'sa',
      'ïns',
      'tà',
      'ció',
      'any',
      'co',
    ]);
  });

  it('saca las vocales reales, con diptongos y tildes', () => {
    expect(planPhrase('Vecinos, mamá').map((s) => s.vowels.join(''))).toEqual([
      'e',
      'i',
      'o',
      'a',
      'a',
    ]);
    expect(planPhrase('bien güey').map((s) => s.vowels.join(''))).toEqual(['ie', 'uei']);
  });

  it('distingue la consonante inicial y la final', () => {
    const onsets = (text: string) => planPhrase(text).map((s) => s.onset);
    expect(onsets('vaca que cena gente jamón')).toEqual(
      ['b', 'k', 'k', 's', 'n', 'j', 't', 'j', 'm'].map((c) => c),
    );
    expect(onsets('chiquillo rosa pero perro')).toEqual([
      'ch',
      'k',
      'y',
      'rr',
      's',
      'p',
      'r',
      'p',
      'rr',
    ]);
    expect(onsets('ahora hueso')).toEqual([null, null, 'r', 'w', 's']);
    expect(planPhrase('pan dos').map((s) => s.coda)).toEqual(['n', 's']);
  });

  it('marca la tónica según las reglas del español', () => {
    const stressed = (text: string) =>
      planPhrase(text)
        .filter((s) => s.stressed)
        .map(({ from, to }) => text.slice(from, to));
    expect(stressed('panadero reloj jamón árbol lunes')).toEqual(['de', 'loj', 'món', 'ár', 'lu']);
    expect(stressed('de la sal')).toEqual(['sal']);
  });

  it('pone pausas en comas, puntos y puntos suspensivos', () => {
    expect(planPhrase('sí, no. ya… ve tú').map((s) => s.pause)).toEqual([
      'coma',
      'punto',
      'suspensivos',
      'palabra',
      'punto',
    ]);
  });

  it('sube el tono al final de una pregunta y lo baja en una afirmación', () => {
    const question = planPhrase('¿Vienes mañana?').at(-1)!;
    const statement = planPhrase('Vienes mañana.').at(-1)!;
    expect(question.slide).toBeGreaterThan(1.15);
    expect(statement.slide).toBeLessThan(1);
  });

  it('da fuerza a las exclamaciones y a las MAYÚSCULAS', () => {
    expect(planPhrase('¡Fuera!').every((s) => s.emphasis)).toBe(true);
    expect(planPhrase('es MÍO ya').map((s) => s.emphasis)).toEqual([false, true, true, false]);
    expect(planPhrase('Yo').some((s) => s.emphasis)).toBe(false);
  });

  it('alarga las letras repetidas sin multiplicar sílabas', () => {
    const [no] = planPhrase('nooo');
    expect(planPhrase('nooo')).toHaveLength(1);
    expect(no!.stretch).toBeGreaterThan(1.5);
    expect(planPhrase('no')[0]!.stretch).toBe(1);
  });

  it('las onomatopeyas sin vocal son un sonido sostenido', () => {
    const [zzz, mmm] = planPhrase('Zzz… mmm');
    expect(zzz).toMatchObject({ hum: true, onset: 's' });
    expect(mmm).toMatchObject({ hum: true, onset: 'm' });
    expect(zzz!.stretch).toBeGreaterThan(1);
  });

  it('dice las cifras y no se rompe con símbolos', () => {
    expect(planPhrase('47').map((s) => s.vowels.join(''))).toEqual(['ua', 'o', 'ie', 'e']);
    expect(planPhrase('100 %… +€ :( @#')).not.toHaveLength(0);
    for (const junk of ['', '   ', '¡¿?!', '…', '+-*/', '🍞']) expect(planPhrase(junk)).toEqual([]);
  });
});
