import { describe, expect, it } from 'vitest';
import { AUDIO } from '../config';
import type { DayEvents } from '../core/day';
import { createEventBus } from '../core/events';
import type { ShopEvents } from '../core/shop';
import { es } from '../i18n/es';
import { endingSteps } from '../ui/story/ending';
import { STORY_STEPS } from '../ui/story/storySteps';
import { connectShopSounds, MOMENTS, STORY_STEP_SOUNDS, storySound } from './moments';
import { resolveSound } from './seleccion';
import { findEffect } from './sfx';

function setup() {
  const bus = createEventBus<ShopEvents & DayEvents>();
  const played: [string, number][] = [];
  connectShopSounds(bus, { play: (name, delayMs = 0) => void played.push([name, delayMs]) });
  /** Los datos que no miran los sonidos se omiten. */
  const emit = (name: keyof (ShopEvents & DayEvents), data: object = {}) =>
    bus.emit(name, data as never);
  return { emit, played };
}

describe('momentos con sonido', () => {
  it('todos apuntan a un efecto del catálogo', () => {
    for (const [moment, effect] of Object.entries(MOMENTS)) {
      expect(findEffect(effect), `${moment}: ${effect}`).toBeDefined();
    }
  });

  it('cliente que llega, contento, que se va y monedas, escalonados', () => {
    const { emit, played } = setup();
    emit('customerArrived');
    emit('customerServed');
    emit('moneyEarned');
    emit('customerLost');
    expect(played).toEqual([
      [MOMENTS.customerArrives, 0],
      [MOMENTS.customerHappy, AUDIO.delayMs.customer],
      [MOMENTS.coins, AUDIO.delayMs.coins],
      [MOMENTS.customerAngry, AUDIO.delayMs.customer],
    ]);
  });

  it('objetivo, racha que sube (no la que se rompe) y cierre', () => {
    const { emit, played } = setup();
    emit('goalReached');
    emit('streakChanged', { from: 0, to: 1 });
    emit('streakChanged', { from: 3, to: 0 });
    emit('doorsClosed');
    expect(played.map(([name]) => name)).toEqual([
      MOMENTS.goalReached,
      MOMENTS.streak,
      MOMENTS.doorsClose,
    ]);
  });

  it('sucesos, papel y enanos', () => {
    const { emit, played } = setup();
    for (const kind of ['rush', 'blackout', 'quake', 'paper', 'dwarfs']) {
      emit('eventStarted', { kind });
    }
    emit('paperEnded', { delivered: true });
    emit('paperEnded', { delivered: false });
    emit('dwarfsLeft', { clue: true, stolen: 0 });
    emit('dwarfsLeft', { clue: false, stolen: 10 });
    emit('dwarfsLeft', { clue: false, stolen: 0 });
    expect(played.map(([name]) => name)).toEqual([
      MOMENTS.rush,
      MOMENTS.blackout,
      MOMENTS.quake,
      MOMENTS.paper,
      MOMENTS.success,
      MOMENTS.failure,
      MOMENTS.success,
      MOMENTS.failure,
    ]);
  });

  it('los pasos de la historia con ruido existen, y sus sonidos también', () => {
    const finales = (['full', 'partial', 'failed'] as const).flatMap((e) => endingSteps(e, 0, 1));
    const steps = [...STORY_STEPS, ...finales].map(({ id }) => id);
    for (const [id, sound] of Object.entries(STORY_STEP_SOUNDS)) {
      expect(steps).toContain(id);
      expect(resolveSound(sound), sound).toBeDefined();
    }
  });

  it('cada onomatopeya de la historia tiene su efecto', () => {
    for (const text of Object.values(es.story.sounds)) {
      expect(resolveSound(storySound(text) ?? ''), text).toBeDefined();
    }
  });
});
