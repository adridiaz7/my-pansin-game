/** Los siete jefes, uno por día (GDD §6.3). */
export const BOSS_IDS = [
  'alcalde',
  'bohemio',
  'escritor',
  'gigante',
  'pirata',
  'informatico',
  'dormilon',
] as const;
export type BossId = (typeof BOSS_IDS)[number];

export const isBossId = (text: string): text is BossId =>
  (BOSS_IDS as readonly string[]).includes(text);
