import type * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { createRng } from '../../core/rng';

const TONES = [0x7d8a35, 0x94a044, 0x6b6a2a];
const PUFFS = 34;

/** La nube del pedo: sale del botón de Pansin y acaba tapando la pantalla entera. */
export class FartCloud {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly puffs: { x: number; y: number; radius: number; tone: number }[];

  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly from: { x: number; y: number },
  ) {
    this.g = scene.add.graphics().setDepth(depth);
    // Repartidas en rejilla, con algo de desorden: así no queda ningún hueco.
    const rng = createRng('nube');
    const columns = 9;
    this.puffs = Array.from({ length: PUFFS + 2 }, (_, i) => ({
      x:
        -(MAX_GAME_WIDTH - GAME_WIDTH) / 2 +
        (((i % columns) + rng.next() * 0.6) * MAX_GAME_WIDTH) / (columns - 1),
      y: ((Math.floor(i / columns) + rng.next() * 0.5) * GAME_HEIGHT) / 3,
      radius: 150 + rng.next() * 50,
      tone: TONES[i % TONES.length]!,
    }));
  }

  /** `cover`: de 0 a 1. Al despejarse (`clearing`), encoge en su sitio en vez de volver al botón. */
  update(cover: number, clearing: boolean): void {
    const g = this.g.clear();
    if (cover <= 0) return;
    const spots = this.puffs.map(({ x, y, radius, tone }) => ({
      x: clearing ? x : this.from.x + (x - this.from.x) * cover,
      y: clearing ? y : this.from.y + (y - this.from.y) * cover,
      radius: radius * (clearing ? cover : 0.15 + cover * 0.85),
      tone,
    }));
    // Primero toda la tinta y después los rellenos: las que se solapan forman una sola nube.
    g.fillStyle(COLORS.ink);
    for (const { x, y, radius } of spots) g.fillCircle(x, y, radius + 4);
    for (const { x, y, radius, tone } of spots) g.fillStyle(tone).fillCircle(x, y, radius);
  }

  destroy(): void {
    this.g.destroy();
  }
}
