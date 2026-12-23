import * as Phaser from 'phaser';
import { COLORS } from '../config';
import { INCIDENT_IDS } from '../core/incidents';
import { PRODUCT_IDS, RECIPES, type RecipeStep } from '../core/recipes';
import { es } from '../i18n/es';
import type { IncidentDefinition, MicrogameDefinition, MicrogameResult } from '../microgames/types';
import { addText } from '../ui/text';

/**
 * Sustitutos de microjuegos, solo en desarrollo: dos botones, acertar y fallar, para probar la tienda.
 * `?relleno=1` cubre los pasos sin hacer; `?relleno=todo` sustituye todos, así las pruebas de la tienda
 * no cambian cuando llega un microjuego nuevo.
 */

const BUTTON = { width: 240, height: 120, gap: 80 };
const DURATION_MS = 8000;

/** Centro de cada botón respecto al centro de la zona. */
export const STAND_IN_OFFSET = (BUTTON.width + BUTTON.gap) / 2;

export function standInSteps(real: readonly MicrogameDefinition[]): MicrogameDefinition[] {
  const steps = new Set<RecipeStep>(PRODUCT_IDS.flatMap((product) => RECIPES[product]));
  const isMissing = (wanted: string) => !real.some(({ id }) => id === wanted);
  return [
    ...[...steps].filter(isMissing).map((step): MicrogameDefinition => {
      const products = PRODUCT_IDS.filter((product) => RECIPES[product].includes(step));
      return { ...standIn(step), kind: 'step', products };
    }),
    ...INCIDENT_IDS.filter(isMissing).map(standIn),
  ];
}

/** Los dos botones valen para todo; un paso de receta, además, declara sus productos. */
function standIn(step: string): IncidentDefinition {
  return {
    kind: 'incident',
    sounds: [],
    id: step,
    name: step,
    instruction: es.standIn.instruction,
    usesActionButton: false,
    variants: 2,
    baseDurationMs: DURATION_MS,
    preload() {},
    create({ scene, area, input, durationMs }) {
      let elapsedMs = 0;
      let started = false;
      let resolve!: (result: MicrogameResult) => void;
      const result = new Promise<MicrogameResult>((done) => (resolve = done));
      const finish = (success: boolean) =>
        resolve({ success, score: success ? 1 : 0, timeLeftMs: durationMs - elapsedMs });

      const buttons = [true, false].map((success) => {
        const x = area.centerX + (success ? -1 : 1) * STAND_IN_OFFSET;
        const rect = new Phaser.Geom.Rectangle(
          x - BUTTON.width / 2,
          area.centerY - BUTTON.height / 2,
          BUTTON.width,
          BUTTON.height,
        );
        const back = scene.add.graphics();
        back.fillStyle(success ? COLORS.timer : COLORS.button).fillRectShape(rect);
        back.lineStyle(4, COLORS.ink).strokeRectShape(rect);
        const label = addText(
          scene,
          x,
          area.centerY,
          `${step}\n${success ? es.standIn.success : es.standIn.failure}`,
          {
            fontFamily: 'monospace',
            fontStyle: 'bold',
            fontSize: '28px',
            align: 'center',
            color: COLORS.text,
            stroke: '#1e130f',
            strokeThickness: 6,
          },
        ).setOrigin(0.5);
        return { success, rect, objects: [back, label] };
      });

      const off = input.on('pointerDown', ({ x, y }) => {
        const hit = buttons.find(({ rect }) => rect.contains(x, y));
        if (started && hit) finish(hit.success);
      });

      return {
        start() {
          started = true;
        },
        update(dtMs) {
          elapsedMs += dtMs;
          if (elapsedMs >= durationMs) finish(false);
        },
        result,
        destroy() {
          off();
          for (const { objects } of buttons) for (const object of objects) object.destroy();
        },
        testHooks: {
          playToWin(bot) {
            const { centerX, centerY } = buttons[0]!.rect;
            bot.pointerDown({ x: centerX, y: centerY, pointerId: 1 });
            bot.pointerUp({ x: centerX, y: centerY, pointerId: 1 });
          },
        },
      };
    },
  };
}
