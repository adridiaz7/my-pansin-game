import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

const noMathRandom = {
  object: 'Math',
  property: 'random',
  message: 'Usa el RNG con semilla (src/core/rng.ts).',
};

const useClock = 'La lógica no usa el tiempo real: usa el reloj simulado (src/core/clock.ts).';
const noBrowser = 'La lógica pura no conoce el navegador (ESPECIFICACIONES §4).';

export default defineConfig(
  globalIgnores([
    'dist',
    'coverage',
    'test-results',
    'playwright-report',
    'tools',
    'bocetos',
    '.claude',
    '.worktrees',
  ]),
  {
    files: ['**/*.{ts,js}'],
    extends: [js.configs.recommended, tseslint.configs.recommended, prettier],
  },
  {
    files: ['src/**/*.ts'],
    rules: { 'no-restricted-properties': ['error', noMathRandom] },
  },
  {
    // Lógica pura: ni Phaser, ni capas superiores, ni tiempo real, ni navegador.
    files: ['src/core/**/*.ts', 'src/microgames/*/logic.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['phaser', 'phaser/*'], message: 'La lógica pura nunca importa Phaser.' },
            {
              group: ['**/scenes/**', '**/ui/**', '**/platform/**', '**/audio/**', '**/view'],
              message: 'La presentación usa la lógica, nunca al revés.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['Date', 'performance', 'setTimeout', 'setInterval', 'requestAnimationFrame'].map(
          (name) => ({ name, message: useClock }),
        ),
        ...['window', 'document', 'navigator', 'localStorage', 'Phaser'].map((name) => ({
          name,
          message: noBrowser,
        })),
      ],
    },
  },
);
