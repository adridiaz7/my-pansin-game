/**
 * La agenda de sucesos de una jornada (GDD §9): cuándo empieza y acaba cada uno. Se decide al abrir; el
 * día solo la va cumpliendo.
 */
import { BLACKOUT, DWARFS, PAPER, QUAKE, RUSH, SURPRISES } from '../config';
import { pick, type Rng } from './rng';

export type DayEventKind = 'rush' | 'blackout' | 'quake' | 'paper' | 'dwarfs';

export interface DayEvent {
  readonly kind: DayEventKind;
  readonly fromMs: number;
  /** `Infinity`: hasta que se va el último cliente. */
  readonly toMs: number;
}

export interface AgendaOptions {
  durationMs: number;
  rng: Rng;
  /** `now`: desde que se abre. */
  rush?: boolean | 'now';
  /** `now`: a oscuras todo el día. */
  blackouts?: boolean | 'now';
  /** Cuántos pedos sísmicos. */
  quakes?: number;
  /** Cuántas veces se acaba el papel. */
  papers?: number;
  dwarfs?: boolean;
}

/** Lo que dura cada sorpresa. */
const SURPRISE_MS = { quake: QUAKE.totalMs, paper: PAPER.totalMs };

export function createAgenda(options: AgendaOptions): DayEvent[] {
  const { durationMs, rng, rush = false, blackouts = false, dwarfs = false } = options;
  const { quakes = 0, papers = 0 } = options;
  const events: DayEvent[] = [];
  const rushFrom = rush === 'now' ? 0 : 1 - RUSH.lastFraction;
  if (rush) events.push({ kind: 'rush', fromMs: durationMs * rushFrom, toMs: Infinity });

  if (blackouts === 'now') events.push({ kind: 'blackout', fromMs: 0, toMs: Infinity });
  else if (blackouts) {
    for (const start of BLACKOUT.startFractions) {
      const fromMs = start * durationMs;
      const toMs = fromMs + BLACKOUT.lengthFraction * durationMs;
      events.push({ kind: 'blackout', fromMs, toMs });
    }
  }
  // Entran y ya: desde ahí son un cliente más.
  if (dwarfs) {
    const fromMs = DWARFS.at * durationMs;
    events.push({ kind: 'dwarfs', fromMs, toMs: fromMs + 1 });
  }

  // Las sorpresas, en orden al azar y una por tramo: así no salen dos seguidas ni nada más abrir.
  const bag = [...Array<'quake'>(quakes).fill('quake'), ...Array<'paper'>(papers).fill('paper')];
  const { min } = SURPRISES;
  const max = rush === true ? Math.min(SURPRISES.max, rushFrom) : SURPRISES.max;
  const slotMs = ((max - min) * durationMs) / Math.max(1, bag.length);
  for (let slot = 0; bag.length > 0; slot++) {
    const kind = pick(rng, bag);
    bag.splice(bag.indexOf(kind), 1);
    const spareMs = Math.max(0, slotMs - SURPRISE_MS[kind]);
    const fromMs = min * durationMs + slot * slotMs + rng.next() * spareMs;
    events.push({ kind, fromMs, toMs: fromMs + SURPRISE_MS[kind] });
  }
  return events.sort((a, b) => a.fromMs - b.fromMs);
}
