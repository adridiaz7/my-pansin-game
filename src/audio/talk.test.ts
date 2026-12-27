import { describe, expect, it } from 'vitest';
import { CLIENT_TYPE_IDS } from '../core/clients';
import { PRODUCT_IDS } from '../core/recipes';
import { es } from '../i18n/es';
import { clientLines } from './clientTalk';
import { speechSound } from './speech';
import { createTalk, pansinLine } from './talk';

function setup() {
  let now = 0;
  const said: string[] = [];
  const prepared: string[] = [];
  const talk = createTalk(
    {
      prepareSpeech: (key) => void prepared.push(key),
      say: (key, onStart) => {
        said.push(key);
        onStart?.();
      },
      hush: () => void said.push('(silencio)'),
    },
    () => now,
  );
  return { talk, said, prepared, wait: (ms: number) => (now += ms) };
}

describe('quién habla', () => {
  it('se prepara una sola vez, aunque se diga varias', () => {
    const { talk, said, prepared } = setup();
    const line = pansinLine('¡Agárrate!');
    talk.prepare(line);
    talk.say(line);
    talk.say(line);
    expect(prepared).toHaveLength(1);
    expect(said).toHaveLength(2);
  });

  it('un cliente no pisa a quien está hablando', () => {
    const { talk, said, wait } = setup();
    const { order } = clientLines({ id: 0, type: 'abuela', product: 'cafe' });
    const quake = pansinLine('¡Agárrate!');
    talk.say(quake);
    expect(talk.mutter(order)).toBe(false);
    wait(speechSound('pansin', quake.text, quake.mood).totalS * 1000);
    expect(talk.mutter(order)).toBe(true);
    talk.hush();
    expect(talk.mutter(order)).toBe(true);
    expect(said).toHaveLength(4);
  });

  it('la boca se abre y se cierra con las sílabas, y solo la de quien habla', () => {
    const { talk, wait } = setup();
    expect(talk.mouth('pansin')).toBeNull();
    const line = pansinLine('¡Han secuestrado a mi amada!');
    talk.say(line);
    const opens: number[] = [];
    for (let mouth = talk.mouth('pansin'); mouth; mouth = talk.mouth('pansin')) {
      opens.push(mouth.open);
      expect(talk.mouth('abuela')).toBeNull();
      wait(16);
    }
    expect(Math.max(...opens)).toBeGreaterThan(0.8);
    expect(Math.min(...opens)).toBeGreaterThanOrEqual(0);
    // Sube y baja varias veces: no se queda abierta.
    const flaps = opens.filter((open, i) => open < 0.4 && (opens[i - 1] ?? 0) >= 0.4).length;
    expect(flaps).toBeGreaterThanOrEqual(3);
  });

  it('si la voz aún se está calculando, la boca y el turno esperan a que suene', () => {
    let now = 0;
    let start = () => {};
    const talk = createTalk(
      { prepareSpeech: () => {}, hush: () => {}, say: (_, onStart) => void (start = onStart!) },
      () => now,
    );
    const line = pansinLine('Yo estaré en el baño. No preguntes.');
    talk.say(line);
    now = 2000;
    expect(talk.mouth('pansin')).toBeNull();
    start();
    expect(talk.mouth('pansin')).toMatchObject({ ms: 0 });
    now += speechSound(line.who, line.text, line.mood).totalS * 1000 - 1;
    expect(talk.mouth('pansin')).not.toBeNull();
    expect(talk.mutter(line)).toBe(false);
  });

  it('al callarle, cierra la boca', () => {
    const { talk, wait } = setup();
    talk.say(pansinLine('¡ME CAGO!'));
    wait(50);
    talk.hush();
    expect(talk.mouth('pansin')).toBeNull();
  });

  it('grita cuando la frase lleva exclamaciones', () => {
    expect(pansinLine('¡ME CAGO!').mood).toBe('alterado');
    expect(pansinLine('No preguntes.').mood).toBe('tranquilo');
  });
});

describe('lo que dicen los clientes', () => {
  it('todos piden, se quejan, dan las gracias y se van con su voz, y en poco tiempo', () => {
    for (const type of [...CLIENT_TYPE_IDS, 'enanos'] as const) {
      for (const [id, product] of PRODUCT_IDS.entries()) {
        for (const { who, text, mood } of Object.values(clientLines({ id, type, product }))) {
          expect(who).toBe(type);
          const { totalS } = speechSound(who, text, mood);
          expect(totalS, `${type}: ${text}`).toBeGreaterThan(0.1);
          expect(totalS, `${type}: ${text}`).toBeLessThan(2.6);
        }
      }
    }
  });

  it('dos seguidos no se quejan igual', () => {
    const [a, b] = [0, 1].map((id) => clientLines({ id, type: 'rana', product: 'cafe' }));
    expect(a!.hurry.text).not.toBe(b!.hurry.text);
    expect(es.clients.thanks.length).toBeGreaterThan(1);
  });
});
