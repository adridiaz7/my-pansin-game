import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { ProductId } from '../../core/recipes';
import type { Toast } from './logic';

/** Dibujo de "¡Dorado!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

const TONES = { raw: 0xf7dcc0, golden: 0xc4924f, burnt: 0x24150f };
const TRAY = 0x444046;
const SMOKE = 0xa09a92;
const INK_WIDTH = 4;

interface Shape {
  width: number;
  height: number;
  radius: number;
  cuts: number;
}

/** Aspecto de cada producto. Con darle forma a otro, el microjuego ya sabe prepararlo. */
const SHAPES: Partial<Record<ProductId, Shape>> = {
  pan_rebanadas: { width: 210, height: 190, radius: 46, cuts: 0 },
  barra: { width: 420, height: 110, radius: 55, cuts: 5 },
};

/** Productos que sabe preparar: los que tienen forma. */
export const PRODUCTS = Object.keys(SHAPES) as ProductId[];

const POP = { rise: 26, durationMs: 160 };

export class ToastView {
  /** Zona que se puede tocar: el pan. */
  readonly target: Phaser.Geom.Rectangle;
  private readonly tray: Phaser.GameObjects.Graphics;
  private readonly bread: Phaser.GameObjects.Graphics;
  private readonly smoke: Phaser.GameObjects.Graphics;
  private readonly shape: Shape;
  private readonly center: { x: number; y: number };

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    product: ProductId,
  ) {
    this.shape = SHAPES[product]!;
    const { width, height } = this.shape;
    this.center = { x: area.centerX, y: area.centerY + 20 };
    this.target = new Phaser.Geom.Rectangle(
      this.center.x - width / 2,
      this.center.y - height / 2,
      width,
      height,
    );
    this.tray = scene.add.graphics();
    this.bread = scene.add.graphics().setPosition(this.center.x, this.center.y);
    this.smoke = scene.add.graphics();
    this.drawTray();
  }

  /** `timeMs` es tiempo de juego, para que el humo se pare con la pausa. */
  draw({ progress }: Toast, timeMs: number): void {
    const { width, height, radius, cuts } = this.shape;
    const [x, y] = [-width / 2, -height / 2];
    const color =
      progress <= 1
        ? mix(TONES.raw, TONES.golden, progress)
        : mix(TONES.golden, TONES.burnt, progress - 1);
    const g = this.bread.clear();
    g.fillStyle(color).fillRoundedRect(x, y, width, height, radius);
    // Luz arriba a la izquierda, como en los personajes.
    g.fillStyle(0xffffff, 0.18).fillRoundedRect(x + 16, y + 12, width * 0.55, 16, 8);
    g.lineStyle(INK_WIDTH, COLORS.ink).strokeRoundedRect(x, y, width, height, radius);
    for (let i = 0; i < cuts; i++) {
      const cutX = x + (width * (i + 1)) / (cuts + 1);
      g.lineBetween(cutX - 12, y + height * 0.7, cutX + 12, y + height * 0.3);
    }
    this.drawSmoke(progress - 1, timeMs);
  }

  /** El pan salta al sacarlo. */
  pop(): void {
    this.scene.tweens.add({
      targets: this.bread,
      y: this.center.y - POP.rise,
      duration: POP.durationMs,
      ease: 'Back.easeOut',
    });
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.bread);
    this.tray.destroy();
    this.bread.destroy();
    this.smoke.destroy();
  }

  private drawTray(): void {
    const { x, y, width, height } = this.target;
    const rect = [x - 40, y + height - 20, width + 80, 44, 14] as const;
    this.tray
      .fillStyle(TRAY)
      .fillRoundedRect(...rect)
      .lineStyle(INK_WIDTH, COLORS.ink)
      .strokeRoundedRect(...rect);
  }

  /** Tres columnas de humo que crecen según se quema. */
  private drawSmoke(burn: number, timeMs: number): void {
    const g = this.smoke.clear();
    if (burn <= 0) return;
    for (let i = 0; i < 3; i++) {
      const rise = (timeMs / 900 + i / 3) % 1;
      g.fillStyle(SMOKE, burn * (1 - rise)).fillCircle(
        this.center.x + (i - 1) * 50,
        this.target.y - rise * 45,
        8 + rise * 12,
      );
    }
  }
}

function mix(from: number, to: number, amount: number): number {
  const { r, g, b } = Phaser.Display.Color.Interpolate.ColorWithColor(
    Phaser.Display.Color.ValueToColor(from),
    Phaser.Display.Color.ValueToColor(to),
    100,
    amount * 100,
  );
  return Phaser.Display.Color.GetColor(r, g, b);
}
