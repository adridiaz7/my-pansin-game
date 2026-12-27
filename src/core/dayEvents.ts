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
  /** Cuántos; `now`: a oscuras todo el día. */
  blackouts?: number | 'now';
  /** Cuántos pedos sísmicos. */
  quakes?: number;
  /** Cuántas veces se acaba el papel. */
  papers?: number;
  /** Cuántas veces vienen los enanos. */
  dwarfs?: number;
}

/** Lo que dura cada sorpresa. */
const SURPRISE_MS = { quake: QUAKE.totalMs, paper: PAPER.totalMs };

export function createAgenda(options: AgendaOptions): DayEvent[] {
  const { durationMs, rng, rush = false, blackouts = 0, dwarfs = 0 } = options;
  const { quakes = 0, papers = 0 } = options;
  const events: DayEvent[] = [];
  const rushFrom = rush === 'now' ? 0 : 1 - RUSH.lastFraction;
  if (rush) events.push({ kind: 'rush', fromMs: durationMs * rushFrom, toMs: Infinity });

  if (blackouts === 'now') events.push({ kind: 'blackout', fromMs: 0, toMs: Infinity });
  else {
    const { first, last } = BLACKOUT.start;
    for (let i = 0; i < blackouts; i++) {
      const fromMs = (first + ((last - first) * i) / Math.max(1, blackouts - 1)) * durationMs;
      const toMs = fromMs + BLACKOUT.lengthFraction * durationMs;
      events.push({ kind: 'blackout', fromMs, toMs });
    }
  }
  // Entran y ya: desde ahí son un cliente más.
  for (const at of DWARFS.at.slice(0, dwarfs)) {
    const fromMs = at * durationMs;
    events.push({ kind: 'dwarfs', fromMs, toMs: fromMs + 1 });
  }

  // Las sorpresas, en orden al azar y una por tramo: así no salen dos seguidas ni nada más abrir.
  const bag = [...Array<'quake'>(quakes).fill('quake'), ...Array<'paper'>(papers).fill('paper')];
  const { min } = SURPRISES;
  const max = rush === true ? Math.min(SURPRISES.max, rushFrom) : SURPRISES.max;
  // A cada una, lo que dura y su parte del tiempo que sobra.
  const busyMs = bag.reduce((sum, kind) => sum + SURPRISE_MS[kind], 0);
  const spareMs = Math.max(0, (max - min) * durationMs - busyMs) / Math.max(1, bag.length);
  let slotMs = min * durationMs;
  while (bag.length > 0) {
    const kind = pick(rng, bag);
    bag.splice(bag.indexOf(kind), 1);
    const fromMs = slotMs + rng.next() * spareMs;
    slotMs += SURPRISE_MS[kind] + spareMs;
    events.push({ kind, fromMs, toMs: fromMs + SURPRISE_MS[kind] });
  }
  return events.sort((a, b) => a.fromMs - b.fromMs);
}
