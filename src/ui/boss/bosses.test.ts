import { describe, expect, it } from 'vitest';
import { BOSS_ART, BOSS_TABLES, BOSS_WORLDS } from './bosses';

const FILES = Object.keys(import.meta.glob('../../../assets/backgrounds/{jefe,mesa}_*.webp')).map(
  (path) => path.split('/').pop()!.replace('.webp', ''),
);

describe('el reparto de jefes', () => {
  it('cada uno tiene su mundo y su mesa dibujados', () => {
    const bosses = Object.keys(BOSS_ART).length;
    expect(BOSS_WORLDS).toHaveLength(bosses);
    expect(new Set(BOSS_TABLES).size).toBe(bosses);
    expect(FILES).toEqual(expect.arrayContaining([...BOSS_WORLDS, ...BOSS_TABLES]));
  });
});
