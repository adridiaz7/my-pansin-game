import { STORY_DAYS } from '../config';
import { isBossId, type BossId } from '../core/bosses';
import type { Ending } from '../core/ransom';
import type { Difficulty } from '../microgames/types';

/**
 * Parámetros de desarrollo para probar y equilibrar un día: `?duracion=60&objetivo=60` (un día corto),
 * `dificultad=1..3`, `velocidad=1.2`, `dia=3`, `intro=0` (ni historia ni presentación del día) e
 * `historia=0` (sin la historia del principio). `anoche=1` repite solo la escena de entrada. `imprevistos=0` los quita e `imprevistos=todos` pone uno
 * en cada pedido. `jefe=0` lo quita y `jefe=ya` va directo a él, sin servicio;
 * `jefe=pedidos`, también, pero encadenando pedidos en vez de con su propio juego. `jefe=bohemio` (o
 * cualquier otro de `core/bosses`) trae a ese.
 * `punta=0` quita la hora punta y `punta=ya` la pone desde el principio, sea el día que sea.
 * `apagon=0` y `apagon=ya` hacen lo mismo con la luz. `suceso=pedo`, `papel` o `enanos` trae ese nada más
 * abrir. `bote=2000` abre con ese dinero. `final=completo`, `parcial` o `fallido` va directo a ese final.
 */
export interface DayParams {
  durationMs?: number;
  goal?: number;
  difficulty?: Difficulty;
  speed?: number;
  day?: number;
  pot?: number;
  intro?: boolean;
  story?: boolean;
  /** La escena de entrada sola, una y otra vez. */
  anoche?: boolean;
  /** Abre con la semana acabada, en ese final. */
  ending?: Ending;
  incidents?: 'none' | 'all';
  boss?: 'none' | 'now' | 'orders';
  bossId?: BossId;
  /** `false`: sin hora punta. `now`: desde que se abre. */
  rush?: false | 'now';
  /** `false`: sin apagones. `now`: a oscuras todo el día. */
  blackouts?: false | 'now';
  /** Uno, a los pocos segundos de abrir, sea el día que sea. */
  event?: DevEvent;
}

const EVENTS = { pedo: 'quake', papel: 'paper', enanos: 'dwarfs' } as const;
const FINALS = { completo: 'full', parcial: 'partial', fallido: 'failed' } as const;
export type DevEvent = (typeof EVENTS)[keyof typeof EVENTS];

export function parseDayParams(params: URLSearchParams): { values: DayParams; errors: string[] } {
  const values: DayParams = {};
  const errors: string[] = [];

  const read = (name: string, valid: (value: number) => boolean, use: (value: number) => void) => {
    const text = params.get(name);
    if (text === null) return;
    const value = Number(text);
    if (Number.isFinite(value) && valid(value)) use(value);
    else errors.push(`Valor no válido: ${name}=${text}`);
  };

  read(
    'duracion',
    (v) => v > 0,
    (v) => (values.durationMs = v * 1000),
  );
  read(
    'objetivo',
    (v) => Number.isInteger(v) && v > 0,
    (v) => (values.goal = v),
  );
  read(
    'dificultad',
    (v) => v === 1 || v === 2 || v === 3,
    (v) => (values.difficulty = v as Difficulty),
  );
  read(
    'velocidad',
    (v) => v > 0 && v <= 3,
    (v) => (values.speed = v),
  );
  read(
    'dia',
    (v) => Number.isInteger(v) && v >= 1 && v <= STORY_DAYS,
    (v) => (values.day = v),
  );
  read(
    'bote',
    (v) => Number.isInteger(v) && v >= 0,
    (v) => (values.pot = v),
  );
  if (params.get('intro') === '0') values.intro = false;
  if (params.get('historia') === '0') values.story = false;
  if (params.get('anoche') === '1') values.anoche = true;
  const final = params.get('final');
  if (final !== null) {
    if (final in FINALS) values.ending = FINALS[final as keyof typeof FINALS];
    else errors.push(`Valor no válido: final=${final}`);
  }
  const incidents = params.get('imprevistos');
  if (incidents === '0') values.incidents = 'none';
  else if (incidents === 'todos') values.incidents = 'all';
  else if (incidents !== null) errors.push(`Valor no válido: imprevistos=${incidents}`);
  const boss = params.get('jefe');
  if (boss === '0') values.boss = 'none';
  else if (boss === 'ya') values.boss = 'now';
  else if (boss === 'pedidos') values.boss = 'orders';
  else if (boss !== null && isBossId(boss)) {
    values.boss = 'now';
    values.bossId = boss;
  } else if (boss !== null) errors.push(`Valor no válido: jefe=${boss}`);
  const rush = params.get('punta');
  if (rush === '0') values.rush = false;
  else if (rush === 'ya') values.rush = 'now';
  else if (rush !== null) errors.push(`Valor no válido: punta=${rush}`);
  const blackouts = params.get('apagon');
  if (blackouts === '0') values.blackouts = false;
  else if (blackouts === 'ya') values.blackouts = 'now';
  else if (blackouts !== null) errors.push(`Valor no válido: apagon=${blackouts}`);
  const event = params.get('suceso');
  if (event !== null) {
    if (event in EVENTS) values.event = EVENTS[event as keyof typeof EVENTS];
    else errors.push(`Valor no válido: suceso=${event}`);
  }

  return { values, errors };
}
