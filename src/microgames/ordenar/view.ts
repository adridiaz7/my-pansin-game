import type * as Phaser from 'phaser';
import underwearUrl from '../abanicar/assets/abanicar_calzoncillo.webp';
import cloudUrl from '../aguantar/assets/aguantar_nube.webp';
import { COLORS } from '../../config';
import { INK, PAINT, shape, Stage, type G } from '../stage';
import splatUrl from '../trile/assets/trile_mancha.webp';
import type { Laundry } from './logic';

const ART = {
  'ordenar-calzoncillo': underwearUrl,
  'ordenar-mancha': splatUrl,
  'ordenar-nube': cloudUrl,
};
const WIDTH = 130;
const LINE_Y = 104;
/** Una mancha por grado de suciedad, y cada vez mayores: se cuentan de un vistazo. */
const STAINS = [
  [0, 58, 26],
  [-36, 44, 32],
  [36, 48, 38],
  [-18, 74, 44],
  [16, 28, 50],
] as const;
/** De qué color está la tela en cada grado: se ordena por el tono, sin contar manchas. */
const CLOTH = [0xffffff, 0xf7e08a, 0xe0b04a, 0xb97a35, 0x86562c, 0x5c3a20] as const;
/** Lo que tarda la prenda en llegar a su sitio. */
const FOLLOW = 0.3;
/** El vaivén de la ropa tendida, y lo que se tuerce al correr por la cuerda. En grados. */
const SWAY = { angle: 2.2, ms: 430, drag: 0.22, most: 16 };

export const preloadLaundry = (scene: Phaser.Scene) => Stage.load(scene, ART, 'tiles');

export class LaundryView extends Stage {
  private readonly items: Map<
    number,
    {
      body: Phaser.GameObjects.Container;
      cloth: Phaser.GameObjects.Image;
      stains: Phaser.GameObjects.Image[];
    }
  >;

  constructor(
    scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    private readonly game: Laundry,
  ) {
    super(scene, area, ART);
    const { width, height } = area;
    this.room('tiles', 0xacd4e8, height - 44);
    const g = this.graphics();
    g.lineStyle(8, COLORS.ink).lineBetween(8, LINE_Y, width - 8, LINE_Y);
    g.lineStyle(3, PAINT.paper).lineBetween(8, LINE_Y, width - 8, LINE_Y);
    // Qué va a cada lado: a la izquierda reluce, a la derecha apesta.
    const y = height - 82;
    g.lineStyle(10, COLORS.ink).lineBetween(150, y, width - 170, y);
    shape(g, COLORS.ink, [
      [width - 178, y - 18],
      [width - 146, y],
      [width - 178, y + 18],
    ]);
    drawSparkle(g, 96, y, 36);
    this.image('ordenar-nube', width - 92, y, 84);
    this.items = new Map(
      game.line.map(({ id }, slot) => {
        const body = this.group(game.slotX(slot), LINE_Y);
        const cloth = this.image('ordenar-calzoncillo', 0, 46, WIDTH, body);
        const stains = STAINS.map(([x, sy, size]) =>
          this.image('ordenar-mancha', x, sy, size, body),
        );
        const pins = this.graphics(body);
        for (const x of [-44, 44]) {
          pins.fillStyle(0xd9a35c).fillRect(x - 6, -14, 12, 30);
          pins.lineStyle(INK, COLORS.ink).strokeRect(x - 6, -14, 12, 30);
        }
        this.popIn(body, slot * 2);
        return [id, { body, cloth, stains }];
      }),
    );
  }

  draw(timeMs: number): void {
    const { game } = this;
    const { held } = game;
    for (const [slot, { id, dirt }] of game.line.entries()) {
      const { body, cloth, stains } = this.items.get(id)!;
      cloth.setTint(CLOTH[dirt]!);
      stains.forEach((stain, i) => stain.setVisible(i < dirt));
      if (held?.id === id) {
        body.setPosition(held.x, LINE_Y + 22).setAngle(Math.sin(timeMs / 80) * 4);
        this.root.bringToTop(body);
        continue;
      }
      // Avisa antes de mancharse: tiembla.
      const warned = game.victim === id && !game.worsened;
      const goal = game.slotX(slot);
      const drag = game.result ? 0 : (body.x - goal) * SWAY.drag;
      const sway =
        Math.sin(timeMs / SWAY.ms + slot * 0.9) * SWAY.angle +
        Math.max(-SWAY.most, Math.min(SWAY.most, drag));
      body.x = game.result ? goal : body.x + (goal - body.x) * FOLLOW;
      body.setY(LINE_Y).setAngle(warned ? Math.sin(timeMs / 22) * 9 : sway);
    }
  }
}

function drawSparkle(g: G, x: number, y: number, r: number): void {
  const points = Array.from({ length: 8 }, (_, i) => {
    const radius = i % 2 ? r * 0.35 : r;
    const angle = (i * Math.PI) / 4;
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius] as const;
  });
  shape(g, PAINT.gold, points);
}
