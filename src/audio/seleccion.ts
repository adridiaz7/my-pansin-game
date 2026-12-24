/**
 * QUÉ SUENA. Es el único archivo que hay que tocar para cambiar un sonido del juego.
 *
 * Cada efecto del catálogo (`sfx.ts`) usa lo que ponga `CHOICES`; si no pone nada, su primera
 * variante, PROVISIONAL hasta que el autor elija en las mesas de sonidos.
 */
import { findEffect, type SfxVariant } from './sfx';

/** El id de una variante del catálogo (`'acierto-2'`) o un archivo grabado. */
export type Choice = string | { readonly file: string };

/**
 * Lo elegido, por nombre de efecto. Ejemplo: `acierto: 'acierto-2'`.
 * Los archivos grabados aún no se reproducen (falta cargarlos en `webAudioBackend.ts`).
 */
export const CHOICES: Readonly<Partial<Record<string, Choice>>> = {};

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
