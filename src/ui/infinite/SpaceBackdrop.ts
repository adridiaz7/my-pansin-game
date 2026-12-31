import * as Phaser from 'phaser';
import {
  COLORS,
  COUNTER_TOP,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  RENDER_SCALE,
} from '../../config';
import { createRng } from '../../core/rng';
import { SHOP_COUNTER_TEXTURE } from '../story/storySteps';

const LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
const SPACE = 0x1b1a33;
const COUNTER_TINT = 0xa9aede;
/** La basura que pasa flotando: dibujos que ya están cargados. Sin váteres: aquí significan peligro. */
const JUNK = [
  { texture: 'producto_barra', y: 84, speed: -0.017, spin: 0.0005, scale: 0.34 },
  { texture: 'producto_cafe', y: 26, speed: 0.02, spin: -0.0006, scale: 0.26 },
  { texture: 'producto_magdalena', y: 66, speed: -0.009, spin: -0.0003, scale: 0.28 },
];

/** Una órbita de basura espacial en lugar de la pared, y el mostrador de siempre con luz de luna. */
export class SpaceBackdrop {
  private readonly junk: Phaser.GameObjects.Image[];
  private readonly counter: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, wallDepth: number, counterDepth: number) {
    const sky = scene.add.graphics().setDepth(wallDepth);
    sky.fillStyle(SPACE).fillRect(LEFT, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    // Siempre las mismas estrellas: son decorado.
    const rng = createRng('orbita');
    for (let i = 0; i < 90; i++) {
      const [x, y] = [LEFT + rng.next() * MAX_GAME_WIDTH, rng.next() * COUNTER_TOP.rush];
      sky.fillStyle(COLORS.flour, 0.3 + rng.next() * 0.6).fillCircle(x, y, 0.8 + rng.next());
    }
    sky.fillStyle(0xc98a45).fillCircle(268, 150, 62);
    sky.lineStyle(4, COLORS.ink).strokeCircle(268, 150, 62);
    sky.lineStyle(7, 0xe0c060, 0.9).strokeEllipse(268, 128, 190, 30);

    this.junk = JUNK.map(({ texture, scale }) =>
      scene.add.image(0, 0, texture).setScale(scale).setAlpha(0.85).setDepth(wallDepth),
    );
    this.counter = scene.add.container(0, 0).setDepth(counterDepth);
    const wood = scene.add
      .image(LEFT, COUNTER_TOP.normal, SHOP_COUNTER_TEXTURE)
      .setOrigin(0)
      .setScale(1 / RENDER_SCALE)
      .setTint(COUNTER_TINT);
    const line = scene.add
      .graphics()
      .fillStyle(COLORS.ink)
      .fillRect(LEFT, COUNTER_TOP.normal, MAX_GAME_WIDTH, 2);
    this.counter.add([wood, line]);
  }

  /** `lowered`: de 0 a 1, cuánto baja el mostrador para hacerle sitio al miniboss. */
  update(timeMs: number, lowered: number): void {
    this.counter.setY(lowered * (COUNTER_TOP.rush - COUNTER_TOP.normal));
    const width = MAX_GAME_WIDTH + 120;
    this.junk.forEach((image, i) => {
      const { y, speed, spin } = JUNK[i]!;
      const x = Phaser.Math.Wrap(i * 310 + timeMs * speed, 0, width);
      image.setPosition(LEFT - 60 + x, y + Math.sin(timeMs / 1700 + i) * 6);
      image.setRotation(timeMs * spin);
    });
  }
}
