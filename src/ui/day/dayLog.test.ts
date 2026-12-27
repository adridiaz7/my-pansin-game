import { describe, expect, it } from 'vitest';
import type { DaySummary } from '../../core/day';
import { createDayLog } from './dayLog';

const summary: DaySummary = {
  outcome: 'failed',
  reason: 'goalMissed',
  stars: 1,
  goal: 300,
  earned: 40,
  tips: 6,
  potStart: 0,
  potEnd: 40,
  stolen: 0,
  clue: false,
  reputationStart: 60,
  reputationEnd: 49,
  served: 2,
  perfect: 1,
  lostByPatience: 1,
  lostByRetries: 0,
  failedSteps: 1,
  bestStreak: 1,
  streakBest: 4,
  streakEarned: 20,
  boss: { coins: 57, pieces: 5, total: 7 },
  elapsedMs: 310_000,
};

const header = {
  day: 2,
  seed: 's/dia-2',
  durationMs: 300_000,
  goal: 300,
  difficulty: '1',
  speed: 1,
};

describe('el resumen copiable', () => {
  it('lleva la semilla y los valores usados', () => {
    const text = createDayLog(header).text(summary);
    expect(text).toContain('día 2');
    expect(text).toContain('semilla s/dia-2');
    expect(text).toContain('objetivo 300');
    expect(text).toContain('dificultad 1');
    expect(text).toContain('racha 20 con máximo 4');
    expect(text).toContain('Jefe: 5/7 trozos, 57 monedas');
    expect(createDayLog(header).text({ ...summary, boss: null })).toContain('Jefe: no ha venido');
  });

  it('cuenta aciertos y fallos por microjuego, con el tiempo usado', () => {
    const log = createDayLog(header);
    const step = { customerId: 1, step: 'amasar', product: 'barra' } as const;
    log.step(2_000, {
      ...step,
      success: true,
      playedMs: 3_000,
      durationMs: 6_000,
      difficulty: 2,
      speed: 1.2,
    });
    log.step(9_000, {
      ...step,
      success: false,
      playedMs: 6_000,
      durationMs: 6_000,
      difficulty: 2,
      speed: 1.2,
    });
    log.step(12_000, {
      ...step,
      success: null,
      playedMs: 500,
      durationMs: 6_000,
      difficulty: 2,
      speed: 1.2,
    });
    const text = log.text(summary);
    expect(text).toContain('amasar: 1 aciertos, 1 fallos, 1 cortados');
    expect(text).toContain('2.0s amasar barra c1 acierto 3.0/6.0s n2');
    expect(text).toContain('cortado');
  });

  it('dice quién se fue, cuándo y por qué', () => {
    const log = createDayLog(header);
    log.arrived(1_000, { id: 1, type: 'abuela', product: 'barra' });
    log.left(61_000, 1, 'patience', 0);
    log.arrived(2_000, { id: 2, type: 'monja', product: 'tarta' });
    log.left(20_000, 2, 'served', 0.55);
    const text = log.text(summary);
    expect(text).toContain('c1 abuela barra llega 1.0s, perdido por paciencia a los 61.0s');
    expect(text).toContain('c2 monja tarta llega 2.0s, servido a los 20.0s con 55%');
  });

  it('separa el tiempo parado con gente esperando del de la tienda vacía', () => {
    const log = createDayLog(header);
    log.idle(1_500, true);
    log.idle(4_000, false);
    expect(log.text(summary)).toContain('parado: 1.5s con clientes, 4.0s sin nadie');
  });
});
