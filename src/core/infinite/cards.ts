/**
 * Las cartas del infinito: mejoras que duran la partida. Hay sencillas (gratis, al entrar en una dimensión) y
 * potentes (se compran al vencer al miniboss). Aquí solo está qué hace cada una; su texto, en `i18n/es.ts`.
 */
import { INFINITE } from '../../config';
import { pick, type Rng } from '../rng';

export const CARD_IDS = [
  'cinturon',
  'propina',
  'chorizo',
  'colchon',
  'lenta',
  'oro',
  'enchufe',
  'aplauso',
] as const;
export type CardId = (typeof CARD_IDS)[number];
export type CardKind = 'simple' | 'strong';

export interface Effects {
  /** Lo que aguantan los clientes que llegan. */
  patience: number;
  money: number;
  /** Lo mismo, solo en los pedidos sin fallos. */
  perfectMoney: number;
  /** Velocidad de los microjuegos. */
  speed: number;
  /** Bocatas que hacen falta para el pedo. */
  bocatas: number;
  /** Fragmentos con los que se entra en cada dimensión. */
  startFragments: number;
  /** El primer cliente harto de cada dimensión no cae al váter. */
  spare: boolean;
  /** Cada racha de perfectos calma a la cola. */
  applause: boolean;
}

export const CARDS: Readonly<
  Record<CardId, { kind: CardKind; apply(effects: Effects): Partial<Effects> }>
> = {
  cinturon: { kind: 'simple', apply: ({ patience }) => ({ patience: patience * 1.3 }) },
  propina: { kind: 'simple', apply: ({ money }) => ({ money: money * 1.3 }) },
  chorizo: { kind: 'simple', apply: ({ bocatas }) => ({ bocatas: Math.max(1, bocatas - 1) }) },
  colchon: { kind: 'simple', apply: () => ({ spare: true }) },
  lenta: { kind: 'strong', apply: ({ speed }) => ({ speed: speed * 0.8 }) },
  oro: { kind: 'strong', apply: ({ perfectMoney }) => ({ perfectMoney: perfectMoney * 2 }) },
  enchufe: {
    kind: 'strong',
    apply: ({ startFragments }) => ({ startFragments: startFragments + 1 }),
  },
  aplauso: { kind: 'strong', apply: () => ({ applause: true }) },
};

export function effectsOf(hand: readonly CardId[]): Effects {
  let effects: Effects = {
    patience: 1,
    money: 1,
    perfectMoney: 1,
    speed: 1,
    bocatas: INFINITE.bocatas,
    startFragments: 0,
    spare: false,
    applause: false,
  };
  for (const id of hand) effects = { ...effects, ...CARDS[id].apply(effects) };
  return effects;
}

/** Las que se ofrecen: del tipo que toca, distintas y que no se tengan ya. */
export function drawCards(rng: Rng, kind: CardKind, hand: readonly CardId[]): CardId[] {
  const left = CARD_IDS.filter((id) => CARDS[id].kind === kind && !hand.includes(id));
  const offer: CardId[] = [];
  while (offer.length < INFINITE.offer && left.length > 0) {
    const id = pick(rng, left);
    left.splice(left.indexOf(id), 1);
    offer.push(id);
  }
  return offer;
}
