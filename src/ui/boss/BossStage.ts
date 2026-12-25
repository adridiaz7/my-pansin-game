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
import { BOSS_ART } from './bosses';
import { bossSurface } from './surfaces';

/** Lo que asoma a cada lado en las pantallas más anchas. */
const LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
const RIGHT = LEFT + MAX_GAME_WIDTH;
const INK = 3;

/** La asociación de vecinos: paredes crema y zócalo granate. */
const HALL = {
  wall: 0xd9bd8c,
  stripe: 0xcfb07c,
  wainscot: 0x6e2a30,
  panel: 0x7f343a,
  rail: 0xddb66c,
  floor: 0x5a3a26,
  flags: [0xb04a34, 0xe0c060, 0xf7dcc0],
};
const WAINSCOT_Y = 330;
const FLOOR_Y = 478;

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
 * El mundo del jefe (GDD §6.3): tapa la tienda entera. El del alcalde, la asociación de vecinos, está
 * dibujado por código hasta que haya imagen (PROMPTS §12.8); los que aún no la tienen son un color liso.
 * Sobre qué se juega lo decide `table`.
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
  const { world } = BOSS_ART[id];
  if (world === 'hall') return hallBackdrop(scene, niche);
  if ('texture' in world) {
    return [
      scene.add
        .image(LEFT, 0, world.texture)
        .setOrigin(0)
        .setScale(1 / RENDER_SCALE),
    ];
  }
  return [
    scene.add.graphics().fillStyle(world.color).fillRect(LEFT, 0, MAX_GAME_WIDTH, GAME_HEIGHT),
  ];
}

function hallBackdrop(scene: Phaser.Scene, niche: boolean) {
  const hall = scene.add.graphics();
  drawHall(hall);
  if (niche) drawNiche(hall);
  const portraits = [...PORTRAITS, ...(niche ? NICHE_PORTRAITS : [{ x: 714, y: 66 }])];
  return [hall, ...portraits.flatMap((at) => portrait(scene, at))];
}

function drawHall(g: Phaser.GameObjects.Graphics): void {
  g.fillStyle(HALL.wall).fillRect(LEFT, 0, MAX_GAME_WIDTH, WAINSCOT_Y);
  g.fillStyle(HALL.stripe);
  for (let x = LEFT; x < RIGHT; x += 48) g.fillRect(x, 0, 24, WAINSCOT_Y);

  g.fillStyle(HALL.wainscot).fillRect(LEFT, WAINSCOT_Y, MAX_GAME_WIDTH, FLOOR_Y - WAINSCOT_Y);
  g.lineStyle(INK, COLORS.ink, 0.6);
  for (let x = LEFT + 8; x < RIGHT; x += 80) {
    g.fillStyle(HALL.panel).fillRect(x, WAINSCOT_Y + 26, 64, FLOOR_Y - WAINSCOT_Y - 42);
    g.strokeRect(x, WAINSCOT_Y + 26, 64, FLOOR_Y - WAINSCOT_Y - 42);
  }
  g.fillStyle(COLORS.ink).fillRect(LEFT, WAINSCOT_Y - INK, MAX_GAME_WIDTH, 10 + INK * 2);
  g.fillStyle(HALL.rail).fillRect(LEFT, WAINSCOT_Y, MAX_GAME_WIDTH, 10);
  g.fillStyle(COLORS.ink).fillRect(LEFT, FLOOR_Y - INK, MAX_GAME_WIDTH, INK);
  g.fillStyle(HALL.floor).fillRect(LEFT, FLOOR_Y, MAX_GAME_WIDTH, GAME_HEIGHT - FLOOR_Y);

  // Banderines de la última verbena, que nadie ha quitado.
  const flag = 30;
  g.lineStyle(INK, COLORS.ink);
  for (let i = 0; LEFT + i * flag < RIGHT; i++) {
    const x = LEFT + i * flag;
    const y = 6 + Math.abs(Math.sin((i / 8) * Math.PI)) * 9;
    g.fillStyle(HALL.flags[i % HALL.flags.length]!);
    g.fillTriangle(x + 3, y, x + flag - 3, y, x + flag / 2, y + 22);
    g.strokeTriangle(x + 3, y, x + flag - 3, y, x + flag / 2, y + 22);
  }
}

function drawNiche(g: Phaser.GameObjects.Graphics): void {
  const { x, width, bottom } = NICHE;
  g.fillStyle(COLORS.ink).fillRect(x - 8, 0, width + 16, bottom);
  g.fillStyle(HALL.rail).fillRect(x - 5, 0, width + 10, bottom);
  g.fillStyle(COLORS.ink).fillRect(x, 0, width, bottom);
  g.fillStyle(HALL.wainscot).fillRect(x + INK, 0, width - INK * 2, bottom);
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
  box(6, HALL.rail);
  box(2, COLORS.ink);
  box(0, HALL.panel);
  const image = scene.add.image(x, y + height / 2, texture).setOrigin(0.5, 1);
  image.setScale(height / image.height);
  return [frame, image];
}

/** La madera la usan los que no tienen superficie propia y el juego de pedidos, pensado para verse sobre ella. */
function table(scene: Phaser.Scene, id: BossId, orders: boolean) {
  const own = orders ? undefined : bossSurface(scene, id);
  if (own) return [own];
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
