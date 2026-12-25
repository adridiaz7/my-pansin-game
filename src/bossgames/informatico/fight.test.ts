import { describe, expect, it } from 'vitest';
import type { BossEvents, BossResult } from '../../core/boss';
import { createEventBus } from '../../core/events';
import { createRng } from '../../core/rng';
import { es } from '../../i18n/es';
import { SHOW } from '../shared/show';
import { createInformatico } from './fight';

function setup() {
  const bus = createEventBus<BossEvents>();
  const ended: BossResult[] = [];
  bus.on('bossEnded', (result) => ended.push(result));
  const all = createInformatico({
    bus,
    rng: createRng('pelea'),
    speed: 1,
    texts: es.boss.informatico,
  });
  return { ...all, ended };
}

type Setup = ReturnType<typeof setup>;

/** Echa el que toca y hace su gesto, sin que pase apenas tiempo. */
const cook = ({ ramen, fight }: Setup) => {
  while (ramen.popups.length) ramen.pressClose(ramen.popups.at(-1)!.id);
  while (ramen.stunned) fight.advance(20);
  ramen.drop(ramen.next!);
  while (ramen.work) {
    const { gesture } = ramen.work;
    if (gesture === 'tap') ramen.tap();
    else if (gesture === 'stir') ramen.stir();
    else {
      ramen.hold(true);
      fight.advance(100);
    }
  }
};
const toFinale = (all: Setup) => {
  while (all.ramen.pieces < all.ramen.total) cook(all);
};
const answerAll = ({ ramen, fight }: Setup) => {
  while (ramen.finale) {
    fight.advance(300);
    ramen.answer(ramen.finale.question.yes);
  }
};

describe('la pelea entera del informático', () => {
  it('al completar el ramen sale el intermedio, con las preguntas y el reloj parados', () => {
    const all = setup();
    toFinale(all);
    expect(all.fight.phase).toBe('intermission');
    const { leftMs } = all.fight;
    all.fight.advance(SHOW.intermission.durationMs - 100);
    expect(all.fight.leftMs).toBe(leftMs);
    expect(all.ramen.finale!.progress).toBe(0);
    all.fight.advance(100);
    expect(all.fight.phase).toBe('finale');
  });

  it('ganando las preguntas hay bis de ventanas, y se cobra al acabar el reloj', () => {
    const all = setup();
    const { fight, show, cascade, ended } = all;
    toFinale(all);
    fight.advance(SHOW.intermission.durationMs);
    answerAll(all);
    expect(fight.phase).toBe('announce');
    fight.advance(SHOW.encore.introMs);
    expect(fight.phase).toBe('encore');
    fight.advance(3_000);
    expect(cascade.windows.length).toBe(20);
    show.earn(5);
    expect(ended).toEqual([]);
    fight.advance(60_000);
    expect(ended).toHaveLength(1);
    expect(ended[0]).toMatchObject({ completed: true, pieces: 7, coins: 85, leftMs: 0 });
  });

  it('fallando el final no hay bis', () => {
    const all = setup();
    toFinale(all);
    all.fight.advance(SHOW.intermission.durationMs + 300);
    all.ramen.answer(!all.ramen.finale!.question.yes);
    expect(all.show.stage).toBe('done');
    expect(all.ended).toHaveLength(1);
    expect(all.ended[0]).toMatchObject({ completed: false, pieces: 6, coins: 69 });
  });
});
