import * as Phaser from 'phaser';
import medalUrl from '../../../assets/sprites/infinito_medalla_fuerza.webp';
import handUrl from '../../microgames/duelo/assets/fuerza.webp';
import potUrl from '../../microgames/duelo/assets/olla.webp';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, INFINITE, MAX_GAME_WIDTH } from '../../config';
import type { ProductId } from '../../core/recipes';
import { es } from '../../i18n/es';
import type { Point } from '../coords';
import { SHOUT, TEXT } from '../fonts';
import { addText } from '../text';
import { bakeGlow } from './ArrivalView';
import { AWARD, cookFrame } from './forceTimeline';

const SOURCE = 'infinito_fuerza';
/** Su mano, recortada del jefe cuando la usa en el duelo. El brazo se pierde en la oscuridad. */
const HAND = { key: 'infinito_fuerza_mano', x: 6, y: 96, width: 210, height: 168 };
/** El aro es de su olla. `size`: el lado de la textura; `small`, la de la columna. */
const SEAL = { key: 'infinito_sello_fuerza', size: 440, small: 'infinito_sello_fuerza_mini' };
const MEDAL = 'infinito_medalla_fuerza';
/** El radio de su hueco, respecto al ancho con las asas. */
const HOLE = 0.283;
/** Lo que queda de él: la olla, sobre su ceniza. De ahí sale la medalla. */
const POT = { key: 'infinito_sello_olla', x: GAME_WIDTH / 2, y: 338, width: 150 };
/** En el hueco de la columna, entre Ventosín y el váter. */
const HOME: Point = { x: 896, y: 314 };
const HOME_SIZE = 62;
const PIPS_Y = 350;
/** Donde flota el pedido, y el cliente al que va. */
const TABLE: Point = { x: 424, y: 330 };
const CUSTOMER: Point = { x: 159, y: 84 };
const RED = { dough: 0x8c3a34, puff: [0xb8323a, 0xe2604f] };
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** La Fuerza: el sello en la columna, con los pedidos que lleva; cómo se gana, y cómo te hace uno. */
export class ForceView {
  private readonly glow: Phaser.GameObjects.Image;
  private readonly seal: Phaser.GameObjects.Image;
  private readonly ash: Phaser.GameObjects.Graphics;
  private readonly pot: Phaser.GameObjects.Image;
  private readonly pips: Phaser.GameObjects.Graphics;
  private readonly shade: Phaser.GameObjects.Rectangle;
  private readonly title: Phaser.GameObjects.Text;
  private readonly how: Phaser.GameObjects.Text;
  private readonly hand: Phaser.GameObjects.Image;
  private readonly halo: Phaser.GameObjects.Image;
  private readonly puffs: Phaser.GameObjects.Graphics;
  private readonly order: Phaser.GameObjects.Image;
  private timeMs = 0;
  private lit = 0;

  static load(scene: Phaser.Scene): void {
    scene.load.image(SOURCE, handUrl);
    scene.load.image(MEDAL, medalUrl);
    scene.load.image(POT.key, potUrl);
  }

  constructor(scene: Phaser.Scene, depth: { table: number; column: number; award: number }) {
    bake(scene);
    const light = bakeGlow(scene);
    const shine = (at: number) =>
      scene.add
        .image(0, 0, light)
        .setDepth(at)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setVisible(false);
    this.halo = shine(depth.table);
    this.hand = scene.add.image(0, 0, HAND.key).setDepth(depth.table).setFlipX(true);
    this.order = scene.add.image(0, 0, SEAL.key).setDepth(depth.table);
    this.puffs = scene.add.graphics().setDepth(depth.table);
    this.shade = scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, MAX_GAME_WIDTH, GAME_HEIGHT, 0x03020a)
      .setDepth(depth.award - 1);
    this.glow = shine(depth.column);
    this.pips = scene.add.graphics().setDepth(depth.column);
    this.seal = scene.add.image(HOME.x, HOME.y, SEAL.key).setDepth(depth.award);
    this.ash = scene.add.graphics().setDepth(depth.award);
    drawAsh(this.ash);
    this.pot = scene.add.image(POT.x, POT.y, POT.key).setDepth(depth.award);
    this.pot.setScale(POT.width / this.pot.width);
    const text = (y: number, size: number, style: typeof SHOUT | typeof TEXT) =>
      addText(scene, GAME_WIDTH / 2, y, '', {
        ...style,
        fontSize: `${size}px`,
        color: COLORS.text,
        stroke: '#1e130f',
        strokeThickness: size / 5,
      })
        .setOrigin(0.5)
        .setDepth(depth.award);
    this.title = text(424, 54, SHOUT).setText(es.infinite.force.gained).setColor('#e0c060');
    this.how = text(472, 24, TEXT).setText(es.infinite.force.how);
  }

  update(
    dtMs: number,
    state: {
      owned: boolean;
      count: number;
      ready: boolean;
      /** Lo que lleva saliendo el sello, si se acaba de ganar. */
      awardMs: number | null;
      cooking: { ms: number; product: ProductId } | null;
    },
  ): void {
    this.timeMs += dtMs;
    this.drawSeal(dtMs, state);
    this.drawCooking(state.cooking);
  }

  private drawSeal(
    dtMs: number,
    { owned, count, ready, awardMs, cooking }: Parameters<ForceView['update']>[1],
  ): void {
    const { seal, glow, pips, shade, title, how, timeMs } = this;
    const awarding = awardMs !== null;
    const shown = owned || awarding;
    pips.clear().setVisible(shown && !awarding);
    seal.setVisible(shown);
    glow.setVisible(shown);
    for (const part of [shade, title, how, this.ash, this.pot]) part.setVisible(awarding);
    if (!shown) return;
    const face = awarding ? SEAL.key : SEAL.small;
    if (seal.texture.key !== face) seal.setTexture(face);
    if (awarding) {
      const appear = Math.min(1, awardMs / 200);
      const rise = ease(Math.min(1, Math.max(0, (awardMs - AWARD.rises) / 600)));
      const fly = ease(
        Math.min(1, Math.max(0, (awardMs - AWARD.flies) / (AWARD.ends - AWARD.flies))),
      );
      const big = mix(70, 230, rise) * (1 + 0.03 * Math.sin(timeMs / 180));
      const size = mix(big, HOME_SIZE, fly);
      seal
        .setPosition(mix(GAME_WIDTH / 2, HOME.x, fly), mix(mix(POT.y, 190, rise), HOME.y, fly))
        .setDisplaySize(size, size)
        .setRotation(fly * Math.PI * 2)
        .setVisible(rise > 0)
        // Sale de dentro: hasta que asoma, la tapa la olla.
        .setDepth(this.pot.depth + (rise < 0.55 ? -0.5 : 0.5));
      // Tiembla hasta que la suelta.
      const rattle = awardMs < AWARD.rises ? Math.sin(awardMs / 14) : 0;
      this.pot.setPosition(POT.x + rattle * 2.5, POT.y).setRotation(rattle * 0.05);
      for (const part of [this.pot, this.ash]) part.setAlpha(appear * (1 - fly));
      glow
        .setPosition(seal.x, seal.y)
        .setScale(size / 90)
        .setAlpha(0.8 * rise);
      shade.setAlpha(0.78 * appear * (1 - fly));
      const words = Math.min(1, Math.max(0, (awardMs - AWARD.shines) / 160)) * (1 - fly);
      title.setAlpha(words).setScale(1 + 0.4 * (1 - words));
      how.setAlpha(Math.min(1, Math.max(0, (awardMs - AWARD.shines - 400) / 250)) * (1 - fly));
      return;
    }
    // Se va encendiendo cuando está a punto, y arde mientras actúa.
    const wanted = cooking ? 1 : ready ? 0.75 : count === INFINITE.force.every - 1 ? 0.3 : 0;
    this.lit += (wanted - this.lit) * (1 - Math.exp(-dtMs / 180));
    const beat = ready || cooking ? 1 + 0.07 * Math.sin(timeMs / 110) : 1;
    seal
      .setPosition(HOME.x, HOME.y)
      .setDisplaySize(HOME_SIZE * beat, HOME_SIZE * beat)
      .setRotation(0);
    glow
      .setPosition(HOME.x, HOME.y)
      .setScale(0.62 * beat)
      .setAlpha(this.lit);
    for (let i = 0; i < INFINITE.force.every; i++) {
      const x = HOME.x + (i - (INFINITE.force.every - 1) / 2) * 14;
      pips.fillStyle(COLORS.ink).fillCircle(x, PIPS_Y, 6);
      pips.fillStyle(i < count ? 0xff5a48 : 0x3a3550).fillCircle(x, PIPS_Y, 3.8);
    }
  }

  /** Su mano sale de la oscuridad, levanta el pedido y lo amasa a distancia. Tú, ni tocarlo. */
  private drawCooking(cooking: { ms: number; product: ProductId } | null): void {
    const { hand, halo, order, timeMs } = this;
    const puffs = this.puffs.clear();
    for (const part of [hand, halo, order]) part.setVisible(cooking !== null);
    if (!cooking) return;
    const { lift, punch, wide, done, pop, flight, hand: reach } = cookFrame(cooking.ms);
    const squeeze = { x: 1 + (wide ? 0.26 : -0.24) * punch, y: 1 + (wide ? -0.24 : 0.26) * punch };
    const at = {
      x: mix(TABLE.x, CUSTOMER.x, flight),
      y: mix(mix(430, TABLE.y, lift) + Math.sin(timeMs / 260) * 5, CUSTOMER.y, flight),
    };
    const key = `producto_${cooking.product}`;
    if (order.texture.key !== key) order.setTexture(key);
    const size = mix(190, 60, flight) * (1 + 0.45 * pop) * mix(0.55, 1, lift);
    const fit = size / Math.max(order.width, order.height);
    order
      .setPosition(at.x, at.y)
      .setScale(fit * squeeze.x, fit * squeeze.y)
      .setRotation(done ? flight * 5 : Math.sin(timeMs / 420) * 0.09);
    // Hasta que no está hecho es solo masa.
    if (done) order.clearTint();
    else order.setTint(RED.dough);
    halo
      .setPosition(at.x, at.y)
      .setScale(1.5 * lift * (1 - 0.6 * flight) + 0.5 * pop)
      .setAlpha(0.85 * lift);
    hand
      .setPosition(mix(-90, 118, reach), 322 + Math.sin(timeMs / 300) * 6)
      .setScale(0.95 * (1 - 0.1 * punch))
      .setRotation(-0.08 + 0.1 * punch)
      .setAlpha(reach);
    for (let i = 0; i < 12; i++) {
      const turn = (i * Math.PI) / 6 + timeMs / 400;
      const x = at.x + Math.cos(turn) * 165;
      const y = at.y + Math.sin(turn) * 68;
      puffs.fillStyle(RED.puff[i % 2]!, 0.75 * lift * (1 - flight)).fillEllipse(x, y, 16, 11);
    }
  }
}

/** El montón de ceniza bajo la olla, con alguna brasa. */
function drawAsh(g: Phaser.GameObjects.Graphics): void {
  const floor = POT.y + 46;
  // Montones de distinta altura, planos por abajo: primero el contorno y encima el relleno.
  const heaps = [
    [-84, 40, 17],
    [-46, 52, 30],
    [8, 64, 36],
    [58, 50, 27],
    [96, 32, 13],
  ] as const;
  const heap = (x: number, rx: number, ry: number) => {
    const points = Array.from({ length: 17 }, (_, i) => {
      const turn = Math.PI * (1 + i / 16);
      return new Phaser.Math.Vector2(POT.x + x + Math.cos(turn) * rx, floor + Math.sin(turn) * ry);
    });
    g.fillPoints(points, true);
  };
  g.fillStyle(COLORS.ink).fillRoundedRect(POT.x - 128, floor - 3, 260, 7, 3);
  for (const [x, rx, ry] of heaps) heap(x, rx + 4, ry + 4);
  g.fillStyle(0x6d6862);
  for (const [x, rx, ry] of heaps) heap(x, rx, ry);
  g.fillStyle(0x8d8780);
  for (const [x, rx, ry] of heaps) heap(x - 5, rx * 0.6, ry * 0.62);
  for (let i = 0; i < 14; i++) {
    const turn = i * 2.4;
    const x = POT.x + Math.cos(turn) * (70 + (i % 4) * 14);
    const y = floor - 4 - (i % 3) * 4;
    g.fillStyle([0xe8571c, 0x4a4642, 0xa9a39b][i % 3]!).fillRect(x, y, 5, 2.5);
  }
}

/** La mano, con el brazo fundiéndose en negro, y el sello: un trozo de su olla con esa misma mano. */
function bake(scene: Phaser.Scene): void {
  if (scene.textures.exists(SEAL.key)) return;
  const boss = scene.textures.get(SOURCE).getSourceImage() as HTMLImageElement;
  const { x, y, width, height } = HAND;
  const hand = scene.textures.createCanvas(HAND.key, width, height)!;
  const h = hand.context;
  // El guante es casi negro: sobre el fondo oscuro no se vería.
  h.filter = 'brightness(1.7) contrast(1.05)';
  h.drawImage(boss, x, y, width, height, 0, 0, width, height);
  h.filter = 'none';
  h.globalCompositeOperation = 'destination-in';
  const fade = h.createLinearGradient(width * 0.66, 0, width, 0);
  fade.addColorStop(0, '#000');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  h.fillStyle = fade;
  h.fillRect(0, 0, width, height);
  hand.refresh();

  const { size } = SEAL;
  const medal = scene.textures.get(MEDAL).getSourceImage() as HTMLImageElement;
  const coin = scene.textures.createCanvas(SEAL.key, size, size)!;
  const c = coin.context;
  const middle = size / 2;
  c.imageSmoothingQuality = 'high';
  const tall = (size * medal.height) / medal.width;
  c.drawImage(medal, 0, middle - tall / 2, size, tall);
  const hole = size * HOLE;
  const field = c.createRadialGradient(middle, middle * 0.85, 10, middle, middle, hole);
  field.addColorStop(0, '#e0433a');
  field.addColorStop(1, '#4a0e16');
  c.beginPath();
  c.arc(middle, middle, hole, 0, Math.PI * 2);
  c.fillStyle = field;
  c.fill();
  c.clip();
  c.translate(middle + size * 0.02, middle + size * 0.03);
  c.rotate(0.95);
  const wide = hole * 2.25;
  const high = (wide * height) / width;
  c.drawImage(hand.getSourceImage() as HTMLCanvasElement, -wide * 0.43, -high * 0.53, wide, high);
  coin.refresh();

  // En la columna se ve pequeña: reducida aquí queda más limpia.
  const side = HOME_SIZE * 2;
  const small = scene.textures.createCanvas(SEAL.small, side, side)!;
  small.context.imageSmoothingQuality = 'high';
  small.context.drawImage(coin.getSourceImage() as HTMLCanvasElement, 0, 0, side, side);
  small.refresh();
}
