/**
 * QUÉ SUENA. Es el único archivo que hay que tocar para cambiar un sonido del juego.
 *
 * Cada efecto del catálogo (`sfx.ts`) usa lo que ponga `CHOICES`; si no pone nada, su primera
 * variante, PROVISIONAL hasta que el autor elija en las mesas de sonidos.
 */
import { findGoofy } from './goofySfx';
import { findRecorded, type RecordedSound } from './recorded';
import { findEffect, type SfxVariant } from './sfx';
export { VOICE_CHOICES } from './voiceChoices';

/**
 * Lo elegido, por nombre de efecto: el id de una variante de `sfx.ts` o de
 * `goofySfx.ts`. Las grabaciones, en `recorded.ts`.
 */
export const CHOICES: Readonly<Partial<Record<string, string>>> = {
  // De dibujos animados (`goofySfx.ts`), del 2026-12-26: casi definitivos, a falta de oírlos en una partida.
  acierto: 'acierto-goofy-2',
  fallo: 'fallo-goofy-1',
  error: 'error-goofy-2',
  racha: 'racha-goofy-3',
  moneda: 'moneda-goofy-1',
  caja: 'caja-goofy-3',
  clienteContento: 'clienteContento-goofy-1',
  clienteEnfadado: 'clienteEnfadado-goofy-2',
  campanilla: 'campanilla-goofy-1',
  puertaBano: 'puertaBano-goofy-1',
  portazo: 'portazo-goofy-1',
  pasos: 'pasos-goofy-1',
  banoPansin: 'banoPansin-goofy-1',
  tripas: 'tripas-goofy-1',
  pedoSismico: 'pedoSismico-goofy-3',
  estornudo: 'estornudo-goofy-1',
  derrumbe: 'derrumbe-goofy-1',
  encajar: 'encajar-goofy-1',
  pestillo: 'pestillo-goofy-2',
  plop: 'plop-goofy-3',
  saltar: 'saltar-goofy-3',
  tocarBoton: 'tocarBoton-goofy-1',
  finDiaSuperado: 'finDiaSuperado-goofy-1',
  finDiaNoSuperado: 'finDiaNoSuperado-goofy-3',
  // Del mismo catálogo, propuestos: falta que los elija el autor en `/mesa-goofy.html`.
  corte: 'corte-goofy-1',
  masa: 'masa-goofy-1',
  crema: 'crema-goofy-1',
  sacar: 'sacar-goofy-1',
  paso: 'paso-goofy-1',
  // Sintéticos de `sfx.ts`.
  // Los del duelo son provisionales: faltan las grabaciones.
  'sable.enciende': 'sable.enciende-1',
  'sable.barrido': 'sable.barrido-1',
  'sable.choque': 'sable.choque-1',
  'sable.chispa': 'sable.chispa-1',
  apagon: 'apagon-2',
  encontrar: 'encontrar-1',
  apartar: 'apartar-1',
  moneda_coger: 'moneda_coger-1',
  moneda_soltar: 'moneda_soltar-1',
  chof: 'chof-3',
  zureo: 'zureo-2',
  plaf: 'plaf-1',
  aire: 'aire-2',
  picotazo: 'picotazo-1',
  suspiro: 'suspiro-1',
  agitar: 'agitar-3',
  lista: 'lista-1',
  enterrada: 'enterrada-1',
  coger: 'coger-1',
  cerrar: 'cerrar-3',
  chorro: 'chorro-2',
  // Hechos a posta para el café; el autor los deja a nuestro criterio (2026-12-26).
  llenar: 'llenar-goofy-1',
  rebosar: 'rebosar-goofy-1',
  listo: 'listo-1',
  empujon: 'empujon-3',
  embestida: 'embestida-3',
  abierta: 'abierta-1',
  // De los siete últimos imprevistos: propuestos, a falta de que los oiga el autor.
  culo1: 'culo1-1',
  culo2: 'culo2-1',
  culo3: 'culo3-1',
  culo4: 'culo4-1',
  culo5: 'culo5-1',
  foto: 'foto-1',
  rasgar: 'rasgar-1',
};

export type SoundSource =
  | { readonly kind: 'zzfx'; readonly variant: SfxVariant }
  | {
      readonly kind: 'recorded';
      readonly name: string;
      readonly sound: RecordedSound;
      /** Lo que suena si la grabación no está o aún se prepara. */
      readonly fallback?: SfxVariant;
    };

export interface ResolvedSound {
  readonly source: SoundSource;
  /** true: nadie lo ha elegido (o lo elegido no existe) y suena la primera variante. */
  readonly provisional: boolean;
}

/** `undefined` si el nombre no tiene efecto en el catálogo. */
export function resolveSound(
  name: string,
  choices: Readonly<Partial<Record<string, string>>> = CHOICES,
): ResolvedSound | undefined {
  const sound = findRecorded(name);
  if (sound) {
    const spare =
      sound.kind === 'clip' && sound.fallback
        ? resolveSound(sound.fallback, choices)?.source
        : undefined;
    const fallback = spare?.kind === 'zzfx' ? spare.variant : spare?.fallback;
    return {
      source: { kind: 'recorded', name, sound, ...(fallback && { fallback }) },
      provisional: false,
    };
  }
  const effect = findEffect(name);
  if (!effect) return undefined;
  const choice = Object.hasOwn(choices, name) ? choices[name] : undefined;
  const goofy = choice === undefined ? undefined : findGoofy(name, choice);
  if (goofy) {
    const sound = { kind: 'layered', sound: goofy } as const;
    const source = { kind: 'recorded', name, sound, fallback: effect.variantes[0]! } as const;
    return { source, provisional: false };
  }
  const chosen = effect.variantes.find((variant) => variant.id === choice);
  const variant = chosen ?? effect.variantes[0]!;
  return { source: { kind: 'zzfx', variant }, provisional: !chosen };
}
