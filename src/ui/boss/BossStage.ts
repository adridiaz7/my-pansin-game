import * as Phaser from 'phaser';
import {
  COLORS,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  MICROGAME_AREA,
  RENDER_SCALE,
} from '../../config';
import type { BossId } from '../../core/bosses';
import { SHOP_COUNTER_TEXTURE } from '../story/storySteps';
import { BOSS_ART, TABLE_BOX } from './bosses';

/** Lo que asoma a cada lado en las pantallas más anchas. */
const LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
const INK = 3;

/** Los dorados y granates de la asociación de vecinos, para lo que se le cuelga encima. */
const HALL = { frame: 0xddb66c, niche: 0x6e2a30, portrait: 0x7f343a };

/** Hacia dónde se acerca: al medio de la sala, algo por debajo. */
const ZOOM_AT = { x: GAME_WIDTH / 2, y: GAME_HEIGHT * 0.7 };

/** La mesa de juego: algo mayor que la zona, para que el microjuego no roce el borde. */
const TABLE_MARGIN = 10;
const { full } = MICROGAME_AREA.boss;
const TABLE = {
  x: full.x - TABLE_MARGIN,
  y: full.y - TABLE_MARGIN,
  width: full.width + TABLE_MARGIN * 2,
  height: full.height + TABLE_MARGIN * 2,
};

/** Detrás de la estatua: sobre la pared crema no se vería la silueta de lo que falta. */
const NICHE = { x: 334, width: 132, bottom: 126 };

/** Sus retratos: el mismo una y otra vez, que para eso es el presidente. */
const PORTRAIT = { texture: 'alcalde_tranquilo', width: 62, height: 58 };
/** Arriba, a la derecha: con la hornacina caben dos; sin ella, uno, porque ahí habla él. */
const NICHE_PORTRAITS = [
  { x: 640, y: 66 },
  { x: 732, y: 66 },
];
const PORTRAITS = [
  { x: -60, y: 150 },
  { x: 1020, y: 150 },
];

/**
 * El mundo del jefe (GDD §6.3): tapa la tienda entera. Delante, la mesa donde se juega, cada uno la suya.
 */
export class BossStage {
  private readonly world: Phaser.GameObjects.Container;
  private readonly board: Phaser.GameObjects.Container;

  /** `niche`: el hueco de la estatua pequeña del alcalde, para el juego que la construye con pedidos. */
  constructor(scene: Phaser.Scene, depth: number, { id, niche }: { id: BossId; niche: boolean }) {
    this.world = scene.add
      .container(0, 0, backdrop(scene, id, niche))
      .setDepth(depth)
      .setVisible(false);
    // La mesa va aparte: entra después que su mundo, con el juego.
    this.board = scene.add
      .container(0, 0, table(scene, id, niche))
      .setDepth(depth)
      .setVisible(false);
  }

  show(): void {
    this.world.setVisible(true);
  }

  /** Acerca su mundo alrededor de un punto de dentro, para que nunca asome un borde. */
  zoom(scale: number): void {
    this.world.setScale(scale).setPosition(ZOOM_AT.x * (1 - scale), ZOOM_AT.y * (1 - scale));
  }

  /** La mesa, `offsetY` por debajo de su sitio; con `alpha` a 0 no se ve. */
  rise(offsetY: number, alpha: number): void {
    this.board
      .setVisible(alpha > 0)
      .setAlpha(alpha)
      .setY(offsetY);
  }

  /** Cómo está ahora mismo, para las pruebas. */
  get placement() {
    return { zoom: this.world.scale, tableY: this.board.y, tableAlpha: this.board.alpha };
  }
}

function backdrop(scene: Phaser.Scene, id: BossId, niche: boolean) {
  const { world, portraits } = BOSS_ART[id];
  const image = scene.add
    .image(LEFT, 0, world)
    .setOrigin(0)
    .setScale(1 / RENDER_SCALE);
  if (!portraits) return [image];
  const hung = [...PORTRAITS, ...(niche ? NICHE_PORTRAITS : [{ x: 714, y: 66 }])].flatMap((at) =>
    portrait(scene, at),
  );
  if (!niche) return [image, ...hung];
  const alcove = scene.add.graphics();
  drawNiche(alcove);
  return [image, alcove, ...hung];
}

function drawNiche(g: Phaser.GameObjects.Graphics): void {
  const { x, width, bottom } = NICHE;
  g.fillStyle(COLORS.ink).fillRect(x - 8, 0, width + 16, bottom);
  g.fillStyle(HALL.frame).fillRect(x - 5, 0, width + 10, bottom);
  g.fillStyle(COLORS.ink).fillRect(x, 0, width, bottom);
  g.fillStyle(HALL.niche).fillRect(x + INK, 0, width - INK * 2, bottom);
}

function portrait(scene: Phaser.Scene, { x, y }: { x: number; y: number }) {
  const { texture, width, height } = PORTRAIT;
  const frame = scene.add.graphics();
  const box = (margin: number, color: number) =>
    frame
      .fillStyle(color)
      .fillRect(
        x - width / 2 - margin,
        y - height / 2 - margin,
        width + margin * 2,
        height + margin * 2,
      );
  box(9, COLORS.ink);
  box(6, HALL.frame);
  box(2, COLORS.ink);
  box(0, HALL.portrait);
  const image = scene.add.image(x, y + height / 2, texture).setOrigin(0.5, 1);
  image.setScale(height / image.height);
  return [frame, image];
}

/** Con el juego de pedidos, la madera del mostrador: está pensado para verse sobre ella. */
function table(scene: Phaser.Scene, id: BossId, orders: boolean) {
  if (!orders) {
    return [
      scene.add
        .image(TABLE_BOX.x, TABLE_BOX.y, BOSS_ART[id].table)
        .setOrigin(0)
        .setScale(1 / RENDER_SCALE),
    ];
  }
  const { x, y, width, height } = TABLE;
  const edge = scene.add
    .graphics()
    .fillStyle(COLORS.ink)
    .fillRect(x - INK, y - INK, width + INK * 2, height + INK * 2);
  const wood = scene.add
    .image(x, y, SHOP_COUNTER_TEXTURE)
    .setOrigin(0)
    .setScale(1 / RENDER_SCALE)
    .setCrop(0, 0, width * RENDER_SCALE, height * RENDER_SCALE);
  return [edge, wood];
}
