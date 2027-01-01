import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOSS_MUSIC, DUEL_MUSIC, MENU_MUSIC, SHOP_MUSIC } from '../../src/audio/music';
import { es } from '../../src/i18n/es';

describe('los créditos', () => {
  it('citan toda la música que suena, con su autor y su licencia', () => {
    const { music } = es.credits;
    for (const title of [MENU_MUSIC, SHOP_MUSIC, DUEL_MUSIC, ...Object.values(BOSS_MUSIC)]) {
      expect(music).toContain(`«${title}»`);
    }
    for (const needed of [
      'Kevin MacLeod',
      'incompetech.com',
      'creativecommons.org/licenses/by/4.0',
    ]) {
      expect(music).toContain(needed);
    }
  });

  it('citan a todos los de Freesound que constan en CREDITOS.md', () => {
    const rows = readFileSync('CREDITOS.md', 'utf8').matchAll(
      /freesound\.org\/s\/\d+\/\) \| [^|]+ \| ([^| ]+) \|/g,
    );
    const authors = [...rows].map(([, author]) => author!);
    expect(authors.length).toBeGreaterThanOrEqual(20);
    for (const author of authors) expect(es.credits.sounds).toContain(author);
  });
});
