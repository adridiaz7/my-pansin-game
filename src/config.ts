/** Resolución interna del juego en píxeles (ESPECIFICACIONES §3). */
export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

/** Fondo del lienzo vacío: un marrón de la paleta cálida. */
export const BACKGROUND_COLOR = '#3a2219';

/** Máximo tiempo real que avanza el reloj de golpe; evita saltos al volver de una pestaña oculta. */
export const CLOCK_MAX_STEP_MS = 100;

/** Umbrales de paciencia por defecto, como fracción de la barra (GDD §5.1). */
export const PATIENCE_THRESHOLDS = { calmAbove: 0.6, angryBelow: 0.3 };

/** Días del modo historia. */
export const STORY_DAYS = 7;

/** Ajustes de una instalación nueva; volúmenes de 0 a 1. */
export const DEFAULT_SETTINGS = {
  musicVolume: 0.7,
  sfxVolume: 0.8,
  voiceVolume: 0.8,
  language: 'es',
} as const;
