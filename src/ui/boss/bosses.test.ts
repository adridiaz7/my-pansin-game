import { describe, expect, it } from 'vitest';
import { BOSS_ART, BOSS_SPRITES, BOSS_TABLES, BOSS_WORLDS, drawingFor } from './bosses';

const FILES = Object.keys(import.meta.glob('../../../assets/backgrounds/{jefe,mesa}_*.webp')).map(
  (path) => path.split('/').pop()!.replace('.webp', ''),
);

const SPRITES = Object.keys(import.meta.glob('../../../assets/sprites/*.webp')).map((path) =>
  path.split('/').pop()!.replace('.webp', ''),
);

describe('el reparto de jefes', () => {
  it('todas sus poses están dibujadas', () => {
    expect(SPRITES).toEqual(expect.arrayContaining(BOSS_SPRITES));
  });

  it('quien no tiene pose de discurso usa la de su manía, y quien no la tiene de contento, la tranquila', () => {
    const { alcalde, bohemio } = BOSS_ART;
    expect(drawingFor(alcalde, 'speech').texture).toBe('alcalde_grande_discurso');
    expect(drawingFor(alcalde, 'angry').texture).toBe('alcalde_grande_indignado');
    expect(drawingFor(bohemio, 'speech')).toEqual(drawingFor(bohemio, 'quirk'));
    expect(drawingFor(bohemio, 'angry').texture).toBe('bohemio_grande_pierde');
    expect(drawingFor(bohemio, 'happy').texture).toBe('bohemio_grande_gana');
    expect(drawingFor(alcalde, 'happy')).toEqual(drawingFor(alcalde, 'calm'));
  });

  it('cada uno tiene su mundo y su mesa dibujados', () => {
    const bosses = Object.keys(BOSS_ART).length;
    expect(BOSS_WORLDS).toHaveLength(bosses);
    expect(new Set(BOSS_TABLES).size).toBe(bosses);
    expect(FILES).toEqual(expect.arrayContaining([...BOSS_WORLDS, ...BOSS_TABLES]));
  });
});
