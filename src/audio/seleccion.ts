/**
 * QUÉ SUENA. Es el único archivo que hay que tocar para cambiar un sonido del juego.
 *
 * Cada efecto del catálogo (`sfx.ts`) usa lo que ponga `CHOICES`; si no pone nada, su primera
 * variante, PROVISIONAL hasta que el autor elija en las mesas de sonidos.
 */
import { findRecorded, type RecordedSound } from './recorded';
import { findEffect, type SfxVariant } from './sfx';
export { VOICE_CHOICES } from './voiceChoices';

/**
 * Lo elegido, por nombre de efecto: el id de una variante del catálogo. Las grabaciones, en `recorded.ts`.
 */
export const CHOICES: Readonly<Partial<Record<string, string>>> = {
  // Selección PROVISIONAL del autor (puede cambiar tras la mesa de sonidos). Sin elegir, siguen
  // sin estar aquí: acierto, finDiaSuperado, finDiaNoSuperado, puertaBano, portazo, pasos,
  // banoPansin, tripas, pedoSismico, estornudo, caja, derrumbe, encajar, pestillo.
  tocarBoton: 'tocarBoton-3',
  fallo: 'fallo-3',
  racha: 'racha-1',
  moneda: 'moneda-1',
  clienteContento: 'clienteContento-3',
  clienteEnfadado: 'clienteEnfadado-3',
  campanilla: 'campanilla-1',
  apagon: 'apagon-2',
  saltar: 'saltar-2',
  encontrar: 'encontrar-1',
  error: 'error-2',
  apartar: 'apartar-1',
  moneda_coger: 'moneda_coger-1',
  moneda_soltar: 'moneda_soltar-1',
  plop: 'plop-1',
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
  rebosar: 'rebosar-2',
  listo: 'listo-1',
  empujon: 'empujon-3',
  embestida: 'embestida-3',
  abierta: 'abierta-1',
};

export type SoundSource =
  | { readonly kind: 'zzfx'; readonly variant: SfxVariant }
  | {
      readonly kind: 'recorded';
      readonly name: string;
      readonly sound: RecordedSound;
      /** Lo que suena si la grabación no está. */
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
      sound.kind === 'clip' && sound.fallback ? resolveSound(sound.fallback) : undefined;
    const fallback = spare?.source.kind === 'zzfx' ? spare.source.variant : undefined;
    return {
      source: { kind: 'recorded', name, sound, ...(fallback && { fallback }) },
      provisional: false,
    };
  }
  const effect = findEffect(name);
  if (!effect) return undefined;
  const choice = Object.hasOwn(choices, name) ? choices[name] : undefined;
  const chosen = effect.variantes.find((variant) => variant.id === choice);
  const variant = chosen ?? effect.variantes[0]!;
  return { source: { kind: 'zzfx', variant }, provisional: !chosen };
}
