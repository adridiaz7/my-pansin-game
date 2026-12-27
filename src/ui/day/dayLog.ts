import { SHOP } from '../../config';
import type { ClientTypeId } from '../../core/clients';
import type { DaySummary } from '../../core/day';
import type { DayEvent, DayEventKind } from '../../core/dayEvents';
import type { IncidentId } from '../../core/incidents';
import type { Difficulty } from '../../microgames/types';
import type { ProductId, RecipeStep } from '../../core/recipes';

/**
 * El registro de la jornada, para ajustar el equilibrio: qué se jugó, cuánto costó y quién se fue.
 * Sale como texto para copiarlo y pegarlo. Los tiempos son de juego, desde que se abre.
 */
export interface DayLogHeader {
  day: number;
  seed: string;
  durationMs: number;
  goal: number;
  /** Cómo se reparte: "1" o "1, con 30 % en 2". */
  difficulty: string;
  speed: number;
  /** Los sucesos del día. */
  events?: readonly DayEvent[];
}

export interface StepRecord {
  customerId: number;
  step: RecipeStep | IncidentId;
  product: ProductId;
  /** `null`: cortado antes de acabar. */
  success: boolean | null;
  playedMs: number;
  durationMs: number;
  difficulty: Difficulty;
  speed: number;
  /** Empezó o acabó sin luz. */
  dark?: boolean;
  /** Acabó con la pantalla temblando. */
  shaking?: boolean;
}

export interface DayLog {
  arrived(atMs: number, customer: { id: number; type: ClientTypeId; product: ProductId }): void;
  left(atMs: number, id: number, how: 'served' | 'patience' | 'retries', patience: number): void;
  step(atMs: number, record: StepRecord): void;
  /** Tiempo sin ningún pedido en marcha, con o sin gente esperando. */
  idle(dtMs: number, hasCustomers: boolean): void;
  text(summary: DaySummary): string;
}

const seconds = (ms: number) => (ms / 1000).toFixed(1);

const EVENT: Record<DayEventKind, string> = {
  rush: 'hora punta',
  blackout: 'apagón',
  quake: 'pedo sísmico',
  paper: 'sin papel',
  dwarfs: 'enanos',
};

const RESULT = { true: 'acierto', false: 'fallo', null: 'cortado' };

export function createDayLog(header: DayLogHeader): DayLog {
  const customers = new Map<number, { line: string; end: string }>();
  const steps: (StepRecord & { atMs: number })[] = [];
  const idleMs = { waiting: 0, empty: 0 };

  const byMicrogame = () =>
    [...new Set(steps.map(({ step }) => step))].map((id) => {
      const count = (success: boolean | null) =>
        steps.filter((record) => record.step === id && record.success === success).length;
      return `  ${id}: ${count(true)} aciertos, ${count(false)} fallos, ${count(null)} cortados`;
    });

  return {
    arrived(atMs, { id, type, product }) {
      customers.set(id, {
        line: `  c${id} ${type} ${product} llega ${seconds(atMs)}s`,
        end: 'sin atender',
      });
    },
    left(atMs, id, how, patience) {
      const customer = customers.get(id);
      if (!customer) return;
      const at = `a los ${seconds(atMs)}s`;
      customer.end =
        how === 'served'
          ? `servido ${at} con ${Math.round(patience * 100)}%`
          : `perdido por ${how === 'patience' ? 'paciencia' : 'reintentos'} ${at}`;
    },
    step(atMs, record) {
      steps.push({ ...record, atMs });
    },
    idle(dtMs, hasCustomers) {
      idleMs[hasCustomers ? 'waiting' : 'empty'] += dtMs;
    },
    text(summary) {
      const { day, seed, durationMs, goal, difficulty, speed } = header;
      const { min, max } = SHOP.arrivalIntervalMs;
      return [
        `Pansin, día ${day} · semilla ${seed}`,
        `Valores: duración ${durationMs / 1000}s, objetivo ${goal}, dificultad ${difficulty}, ` +
          `velocidad ${speed}, llegadas cada ${min / 1000}-${max / 1000}s`,
        `Sucesos: ${(header.events ?? []).map(({ kind, fromMs }) => `${EVENT[kind]} ${seconds(fromMs)}s`).join(', ') || 'ninguno'}`,
        `Resultado: ${summary.reason}, ${summary.stars} estrellas, ${summary.earned}/${goal} monedas ` +
          `(propinas ${summary.tips}, racha ${summary.streakEarned} con máximo ${summary.streakBest}), reputación ${summary.reputationStart}->${summary.reputationEnd}`,
        `Bote: ${summary.potStart}->${summary.potEnd}${summary.stolen ? `, robado ${summary.stolen}` : ''}${summary.clue ? ', con la pista' : ''}`,
        `Clientes: ${summary.served} servidos (${summary.perfect} perfectos), ` +
          `${summary.lostByPatience} perdidos por paciencia y ${summary.lostByRetries} por reintentos; ` +
          `pasos fallados ${summary.failedSteps}; acabó a los ${seconds(summary.elapsedMs)}s`,
        summary.boss
          ? `Jefe: ${summary.boss.pieces}/${summary.boss.total} trozos, ${summary.boss.coins} monedas`
          : 'Jefe: no ha venido',
        `Tiempo parado: ${seconds(idleMs.waiting)}s con clientes, ${seconds(idleMs.empty)}s sin nadie`,
        'Por microjuego:',
        ...byMicrogame(),
        'Cola:',
        ...[...customers.values()].map(({ line, end }) => `${line}, ${end}`),
        'Pasos (usado/disponible):',
        ...steps.map(
          (record) =>
            `  ${seconds(record.atMs)}s ${record.step} ${record.product} c${record.customerId} ` +
            `${RESULT[`${record.success}`]} ${seconds(record.playedMs)}/${seconds(record.durationMs)}s n${record.difficulty} x${record.speed.toFixed(2)}${record.dark ? ' a oscuras' : ''}${record.shaking ? ' temblando' : ''}`,
        ),
      ].join('\n');
    },
  };
}
