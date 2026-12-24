/**
 * Voces de los once clientes de la segunda tanda (GDD §5.4). PROVISIONALES: dos por cliente, copiadas de un
 * mismo molde para que todo compile; las define el diseñador de sonido y las elige el autor en la mesa.
 */
import type { VoiceProposal } from './voices';

const placeholder = (id: string, nombre: string, tono: number): readonly VoiceProposal[] =>
  [1, 2].map((n) => ({
    id: `${id}-${n}`,
    nombre: `${nombre} ${n} (provisional)`,
    descripcion: 'Molde provisional.',
    frase: 'Buenos días, ¿queda pan?',
    tono: tono * (n === 1 ? 1 : 1.2),
    velocidad: 3,
    onda: 'triangle',
    variacion: 0.3,
    coros: 1,
    filtro: 1200,
    efecto: 'ninguno',
  }));

export const NEW_VOICES = {
  funcionaria: placeholder('funcionaria', 'Funcionaria', 300),
  abueloRadio: placeholder('abueloRadio', 'Abuelo de la radio', 150),
  opera: placeholder('opera', 'Cantante de ópera', 520),
  caballero: placeholder('caballero', 'Caballero', 170),
  momia: placeholder('momia', 'Momia', 130),
  mago: placeholder('mago', 'Mago conejo', 360),
  buzo: placeholder('buzo', 'Buzo', 480),
  medioSenor: placeholder('medioSenor', 'Medio señor', 190),
  alien: placeholder('alien', 'Marciana', 620),
  dibujo: placeholder('dibujo', 'Dibujo infantil', 700),
  centauro: placeholder('centauro', 'Centauro', 140),
} as const;
