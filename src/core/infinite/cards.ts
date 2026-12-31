/**
 * Las cartas del infinito: mejoras que duran la partida y actúan solas. Hay sencillas (gratis, al entrar en una
 * dimensión) y fuertes (se compran al vencer al miniboss), repartidas en tres caminos que se pueden mezclar. Aquí
 * está cuáles son; qué hace cada una, en `cardRules.ts`; su texto, en `i18n/es.ts`; y sus números, en `config.ts`.
 */
import { INFINITE } from '../../config';
import { pick, type Rng } from '../rng';

export const CARD_IDS = [
  'mano',
  'buche',
  'salpicadura',
  'estornudo',
  'ojo',
  'fontanero',
  'calcetin',
  'arte',
  'llevar',
] as const;
export type CardId = (typeof CARD_IDS)[number];
export type CardKind = 'simple' | 'strong';
export type CardPath = 'calma' | 'dinero' | 'chapuza';

export const CARDS: Readonly<Record<CardId, { path: CardPath; kind: CardKind }>> = {
  mano: { path: 'calma', kind: 'simple' },
  buche: { path: 'calma', kind: 'simple' },
  salpicadura: { path: 'calma', kind: 'strong' },
  estornudo: { path: 'dinero', kind: 'simple' },
  ojo: { path: 'dinero', kind: 'simple' },
  fontanero: { path: 'dinero', kind: 'strong' },
  calcetin: { path: 'chapuza', kind: 'simple' },
  arte: { path: 'chapuza', kind: 'simple' },
  llevar: { path: 'chapuza', kind: 'strong' },
};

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
