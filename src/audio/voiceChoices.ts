/** QUÉ VOZ tiene cada uno. Aparte de `seleccion.ts` porque las grabaciones por capas también hablan. */
import type { VoiceId } from './voices';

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
