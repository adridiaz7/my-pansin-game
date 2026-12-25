/**
 * QUÉ SUENA. Es el único archivo que hay que tocar para cambiar un sonido del juego.
 *
 * Cada efecto del catálogo (`sfx.ts`) usa lo que ponga `CHOICES`; si no pone nada, su primera
 * variante, PROVISIONAL hasta que el autor elija en las mesas de sonidos.
 */
import { findEffect, type SfxVariant } from './sfx';
import type { VoiceId } from './voices';

/** El id de una variante del catálogo (`'acierto-2'`) o un archivo grabado. */
export type Choice = string | { readonly file: string };

/**
 * Lo elegido, por nombre de efecto. Ejemplo: `acierto: 'acierto-2'`.
 * Los archivos grabados aún no se reproducen (falta cargarlos en `webAudioBackend.ts`).
 */
export const CHOICES: Readonly<Partial<Record<string, Choice>>> = {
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

/**
 * Voz elegida por tipo de cliente o personaje (id de la propuesta en `voices.ts`). PROVISIONAL.
 * El luchador no tiene elección: ninguna propuesta le gustó al autor.
 */
export const VOICE_CHOICES: Readonly<Partial<Record<VoiceId, string>>> = {
  abuela: 'abuela-1',
  monja: 'monja-1',
  bailarina: 'bailarina-1',
  gallina: 'gallina-1',
  hamster: 'hamster-2',
  rana: 'rana-1',
  vater: 'vater-1',
  enanos: 'enanos-2',
  pansin: 'pansin-1',
  alcalde: 'alcalde-3',
  bohemio: 'bohemio-4',
  escritor: 'escritor-4',
  gigante: 'gigante-4',
  pirata: 'pirata-4',
  informatico: 'informatico-4',
  dormilon: 'dormilon-4',
};

export type SoundSource =
  | { readonly kind: 'zzfx'; readonly variant: SfxVariant }
  | { readonly kind: 'file'; readonly url: string };

export interface ResolvedSound {
  readonly source: SoundSource;
  /** true: nadie lo ha elegido (o lo elegido no existe) y suena la primera variante. */
  readonly provisional: boolean;
}

/** `undefined` si el nombre no tiene efecto en el catálogo. */
export function resolveSound(
  name: string,
  choices: Readonly<Partial<Record<string, Choice>>> = CHOICES,
): ResolvedSound | undefined {
  const effect = findEffect(name);
  if (!effect) return undefined;
  const choice = Object.hasOwn(choices, name) ? choices[name] : undefined;
  if (typeof choice === 'object') {
    return { source: { kind: 'file', url: choice.file }, provisional: false };
  }
  const chosen = effect.variantes.find((variant) => variant.id === choice);
  const variant = chosen ?? effect.variantes[0]!;
  return { source: { kind: 'zzfx', variant }, provisional: !chosen };
}
