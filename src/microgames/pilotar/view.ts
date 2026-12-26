import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { DOOR_FRAME, type Rocket } from './logic';
import toiletUrl from './assets/pansin_vater.webp';
import standingUrl from './assets/pansin_volando.webp';
import runningUrl from './assets/pilotar_corre.webp';
import pantingUrl from './assets/pilotar_lengua.webp';
import smirkingUrl from './assets/pilotar_picara.webp';
import slammedUrl from './assets/pilotar_susto.webp';
import splatUrl from './assets/pilotar_mancha.webp';
import flyingUrl from './assets/pilotar_volando.webp';

/**
 * Dibujo de "¡Pilótalo!": Pansin, la puerta con patas y las manchas son imágenes; el chorro, por código.
 * Lee la lógica y la pinta: aquí no se decide nada.
 */

type Graphics = Phaser.GameObjects.Graphics;

const INK = 5;
const WALL = 0xb9825a;
const WALL_STRIPE = 0xa9714c;
const FLOOR = 0x7a4a30;
const STINK = 0x8fae3a;
const POO = { mid: 0x7a4a20, light: 0x9c6a2e };
const WHITE = 0xfffaf0;
const STAR = 0xf2d46a;

const STANDING = 'pilotar-parado';
const FLYING = 'pilotar-volando';
const SPLAT = 'pilotar-mancha';
const TOILET = 'pilotar-vater';
/** Alto en el juego; los archivos son mucho mayores, así que nunca se amplían. */
const PANSIN_HEIGHT = 128;
const FLYING_WIDTH = 150;
/** Volando hacia la derecha, el dibujo ya apunta un poco hacia arriba. */
const FLYING_TILT = 0.25;
/** Aire entre los dibujos y el borde de la zona. */
const EDGE = 7;

/** Un trozo de dibujo, en partes de 0 a 1. */
interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface DoorArt {
  key: string;
  url: string;
  /** El hueco (o la hoja, si está cerrada) dentro del dibujo. */
  hole: Box;
  /** El cartel de WC: en espejo no se leería, así que se pinta encima del derecho. */
  sign: Box;
}

/** La puerta con patas, según lo que esté haciendo. */
const DOORS = {
  running: {
    key: 'pilotar-corre',
    url: runningUrl,
    hole: { left: 0.387, right: 0.717, top: 0.245, bottom: 0.82 },
    sign: { left: 0.2, right: 0.32, top: 0.3, bottom: 0.41 },
  },
  panting: {
    key: 'pilotar-lengua',
    url: pantingUrl,
    hole: { left: 0.43, right: 0.827, top: 0.23, bottom: 0.808 },
    sign: { left: 0.16, right: 0.315, top: 0.31, bottom: 0.41 },
  },
  smirking: {
    key: 'pilotar-picara',
    url: smirkingUrl,
    hole: { left: 0.215, right: 0.765, top: 0.215, bottom: 0.82 },
    sign: { left: 0.35, right: 0.6, top: 0.315, bottom: 0.415 },
  },
  slammed: {
    key: 'pilotar-susto',
    url: slammedUrl,
    hole: { left: 0.24, right: 0.78, top: 0.21, bottom: 0.81 },
    sign: { left: 0.405, right: 0.66, top: 0.33, bottom: 0.43 },
  },
} satisfies Record<string, DoorArt>;
type DoorPose = keyof typeof DOORS;
/** El hueco dibujado es algo más estrecho que el que cuenta: se perdona rozar el marco. */
const HOLE_WIDTH = 0.9;
/** Alto del dintel con los ojos sobre el hueco, respecto al del hueco; contra el techo se aplasta. */
const LINTEL = 0.4;
/** Desde esta velocidad vuela inclinado, de cabeza. */
const TILT_SPEED = 60;
const PUFF = { everyMs: 35, lifeMs: 520 };
const LEG = 22;

export function preloadRocket(scene: Phaser.Scene): void {
  scene.load.image(STANDING, standingUrl);
  scene.load.image(FLYING, flyingUrl);
  scene.load.image(SPLAT, splatUrl);
  for (const { key, url } of Object.values(DOORS)) scene.load.image(key, url);
  scene.load.image(TOILET, toiletUrl);
}

interface Puff {
  x: number;
  y: number;
  bornMs: number;
}

export class RocketView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly splats: Phaser.GameObjects.Container;
  /** Detrás de la puerta: su sombra y las rayas de velocidad. */
  private readonly door: Graphics;
  /** Dintel, hueco y patas: cada trozo se estira por su cuenta. */
  private readonly doorParts: Phaser.GameObjects.Image[];
  private readonly sign: Phaser.GameObjects.Image;
  private readonly sweat: Graphics;
  private readonly toilet: Phaser.GameObjects.Image;
  private readonly trail: Graphics;
  private readonly pansin: Phaser.GameObjects.Image;
  private readonly fx: Graphics;
  private readonly ending = { t: 0 };
  private puffs: Puff[] = [];
  private lastPuffMs = 0;
  private drawnSplats = -1;
  private flown = false;
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
  ) {
    this.root = scene.add.container(area.x, area.y);
    const room = scene.add.graphics();
    this.paintRoom(room, area.width, area.height);
    this.splats = scene.add.container();
    this.door = scene.add.graphics();
    this.doorParts = [0, 1, 2].map(() => scene.add.image(0, 0, DOORS.running.key).setOrigin(0));
    this.sign = scene.add.image(0, 0, DOORS.running.key);
    this.sweat = scene.add.graphics();
    this.toilet = scene.add.image(0, 0, TOILET).setOrigin(0.5, 1).setVisible(false);
    this.trail = scene.add.graphics();
    this.pansin = scene.add.image(0, 0, STANDING);
    this.fx = scene.add.graphics();
    const { splats, door, doorParts, sign, sweat, toilet, trail, pansin, fx } = this;
    this.root.add([room, splats, door, ...doorParts, sign, sweat, toilet, trail, pansin, fx]);
  }

  /** `timeMs` es tiempo de juego, para que todo se pare con la pausa. */
  draw(rocket: Rocket, timeMs: number): void {
    if (this.finished) return;
    this.flown ||= rocket.thrusting;
    this.drawSplats(rocket);
    this.drawDoor(rocket, timeMs);
    this.drawPansin(rocket, timeMs);
    this.drawTrail(rocket, timeMs);
    this.drawHints(rocket, timeMs);
  }

  /** Remate: al váter de un portazo, o al suelo sobre su propio charco. Ya no habrá `update`. */
  finish(rocket: Rocket, success: boolean, timeMs: number): void {
    this.draw(rocket, timeMs);
    this.finished = true;
    this.puffs = [];
    this.ending.t = 0;
    this.paintEnding(rocket, success);
    this.scene.tweens.add({
      targets: this.ending,
      t: 1,
      duration: 650,
      onUpdate: () => this.paintEnding(rocket, success),
    });
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.tweens.killTweensOf(this.ending);
    this.root.destroy(true);
  }

  private paintRoom(g: Graphics, width: number, height: number): void {
    const floor = height - 8 - LEG;
    g.fillStyle(WALL).fillRoundedRect(4, 4, width - 8, height - 8, 18);
    g.fillStyle(WALL_STRIPE);
    for (let x = 36; x < width - 40; x += 62) g.fillRect(x, 8, 20, floor - 8);
    g.fillStyle(FLOOR).fillRect(6, floor, width - 12, height - 6 - floor);
    g.lineStyle(3, COLORS.ink).lineBetween(6, floor, width - 6, floor);
    for (let x = 90; x < width; x += 130) g.lineBetween(x, floor, x - 22, height - 6);
    g.lineStyle(INK + 1, COLORS.ink).strokeRoundedRect(4, 4, width - 8, height - 8, 18);
  }

  private drawSplats({ bounces, splats, width, height }: Rocket): void {
    if (bounces === this.drawnSplats) return;
    this.drawnSplats = bounces;
    this.splats.removeAll(true);
    splats.forEach((splat, i) => {
      // Aplastada contra la pared que ha tocado, y siempre dentro.
      const flat = splat.wall === 'left' || splat.wall === 'right';
      const x = flat
        ? splat.wall === 'left'
          ? 26
          : width - 26
        : Phaser.Math.Clamp(splat.x, 56, width - 56);
      const y = flat
        ? Phaser.Math.Clamp(splat.y, 56, height - 78)
        : splat.wall === 'top'
          ? 24
          : height - 24;
      const image = this.scene.add.image(x, y, SPLAT).setFlipX(i % 2 === 1);
      this.splats.add(image.setDisplaySize(flat ? 36 : 80, flat ? 80 : 34));
    });
  }

  private drawDoor(rocket: Rocket, timeMs: number, pose?: DoorPose): void {
    const { door, hole, height } = rocket;
    const g = this.door.clear();
    const sweat = this.sweat.clear();
    const crouch = door.state === 'crouching';
    const panting = !pose && door.state === 'panting';
    const running = !pose && door.state === 'running';
    const dip = crouch ? 10 : panting ? 4 + Math.sin(timeMs / 70) * 4 : 0;
    const bob = running ? Math.abs(Math.sin(timeMs / 60)) * -5 : 0;
    const { x } = door;
    const top = door.y - hole.height / 2 + dip + bob;
    const bottom = door.y + hole.height / 2 + bob + Math.min(dip, 4);
    // Sombra en el suelo: en el aire se ve dónde va a caer.
    g.fillStyle(COLORS.ink, 0.35).fillEllipse(x, height - 12, hole.width * 0.9, 10);
    this.placeDoor(rocket, DOORS[pose ?? (panting || crouch ? 'panting' : 'running')], top, bottom);
    if (panting) {
      for (const side of [-1, 1]) {
        const fall = (timeMs / 400 + side / 4) % 1;
        const sx = x + side * (44 + fall * 14);
        sweat.fillStyle(COLORS.sweat).fillCircle(sx, top - DOOR_FRAME + fall * 30, 6);
      }
    }
    if (running) {
      // Rayas de velocidad detrás.
      const back = x - door.direction * (hole.width / 2 + 78);
      g.lineStyle(5, WHITE);
      for (const dy of [30, 70, 110]) {
        const from = Phaser.Math.Clamp(back, 10, rocket.width - 10);
        const end = Phaser.Math.Clamp(back - door.direction * 34, 10, rocket.width - 10);
        g.lineBetween(from, top + dy, end, top + dy);
      }
    }
  }

  /** Encaja el hueco dibujado en el de la lógica: ahí es donde hay que entrar. */
  private placeDoor(
    { door, hole, width, height }: Rocket,
    art: DoorArt,
    top: number,
    bottom: number,
  ) {
    const texture = this.scene.textures.get(art.key);
    const source = texture.getSourceImage();
    const scaleX = (hole.width * HOLE_WIDTH) / ((art.hole.right - art.hole.left) * source.width);
    const lintel = Math.max(top - (bottom - top) * LINTEL, EDGE);
    const spans = [
      [0, art.hole.top, lintel, top],
      [art.hole.top, art.hole.bottom, top, bottom],
      [art.hole.bottom, 1, bottom, Math.min(bottom + 30, height - EDGE)],
    ] as const;
    // El dibujo corre hacia la derecha: hacia la izquierda, en espejo.
    const mirror = door.direction < 0 ? -1 : 1;
    const middle = ((art.hole.left + art.hole.right) / 2) * source.width * scaleX;
    const left = door.x - mirror * middle;
    // Lo que se saldría de la zona, un brazo o la hoja, se recorta contra la pared.
    const inside = [EDGE, width - EDGE].map((edge) =>
      Phaser.Math.Clamp((mirror * (edge - left)) / scaleX, 0, source.width),
    );
    const [from, to] = [Math.min(...inside), Math.max(...inside)];
    spans.forEach(([v0, v1, y0, y1], i) => {
      const frame = `trozo-${i}`;
      const cut = Math.round(v0 * source.height);
      const tall = Math.round(v1 * source.height) - cut;
      if (!texture.has(frame)) texture.add(frame, 0, 0, cut, source.width, tall);
      this.doorParts[i]!.setTexture(art.key, frame)
        .setPosition(left, y0)
        .setScale(mirror * scaleX, (y1 - y0) / tall)
        .setCrop(from, 0, to - from, tall);
    });
    // El cartel, del derecho, si entra entero en la zona.
    const { sign } = art;
    const [u, v] = [(sign.left + sign.right) / 2, (sign.top + sign.bottom) / 2];
    const x = left + mirror * u * source.width * scaleX;
    const half = ((sign.right - sign.left) / 2) * source.width * scaleX;
    if (!texture.has('cartel')) {
      const [w, h] = [sign.right - sign.left, sign.bottom - sign.top];
      texture.add(
        'cartel',
        0,
        Math.round(sign.left * source.width),
        Math.round(sign.top * source.height),
        Math.round(w * source.width),
        Math.round(h * source.height),
      );
    }
    const scaleY = (bottom - top) / ((art.hole.bottom - art.hole.top) * source.height);
    this.sign
      .setTexture(art.key, 'cartel')
      .setPosition(x, top + (v - art.hole.top) * source.height * scaleY)
      .setScale(scaleX, scaleY)
      .setVisible(mirror < 0 && x - half > EDGE && x + half < width - EDGE);
  }

  private drawPansin({ pansin, width, height }: Rocket, timeMs: number): void {
    const speed = Math.hypot(pansin.vx, pansin.vy);
    const flying = speed > TILT_SPEED;
    if (flying) {
      // De cabeza hacia donde va, en espejo si es hacia la izquierda.
      const mirror = pansin.vx < 0 ? -1 : 1;
      const course = Math.atan2(pansin.vy, pansin.vx * mirror);
      const scale = FLYING_WIDTH / this.pansin.setTexture(FLYING).width;
      this.pansin.setScale(mirror * scale, scale).setRotation(mirror * (course + FLYING_TILT));
    } else {
      // Parado, se retuerce de las tripas.
      const scale = PANSIN_HEIGHT / this.pansin.setTexture(STANDING).height;
      this.pansin.setScale(scale).setRotation(Math.sin(timeMs / 90) * 0.07);
    }
    this.place(pansin.x, pansin.y, this.pansin.rotation, width, height);
  }

  /** Coloca el dibujo sin que se salga de la zona, girado como esté. */
  private place(x: number, y: number, angle: number, width: number, height: number): void {
    const { displayWidth, displayHeight } = this.pansin;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const halfX = (cos * Math.abs(displayWidth) + sin * displayHeight) / 2 + 2;
    const halfY = (sin * Math.abs(displayWidth) + cos * displayHeight) / 2 + 2;
    this.pansin.setPosition(
      Phaser.Math.Clamp(x, halfX, width - halfX),
      Phaser.Math.Clamp(y, halfY, height - halfY),
    );
  }

  /** El chorro que lo propulsa y el reguero que deja. */
  private drawTrail(rocket: Rocket, timeMs: number): void {
    const g = this.trail.clear();
    const { pansin, aim, width, height } = rocket;
    const [dx, dy] = [aim.x - pansin.x, aim.y - pansin.y];
    const distance = Math.hypot(dx, dy) || 1;
    // Sale por detrás: al lado contrario de hacia donde empuja.
    const back = { x: -dx / distance, y: -dy / distance };
    if (rocket.thrusting && timeMs - this.lastPuffMs >= PUFF.everyMs) {
      this.lastPuffMs = timeMs;
      this.puffs.push({ x: pansin.x + back.x * 56, y: pansin.y + back.y * 56, bornMs: timeMs });
    }
    this.puffs = this.puffs.filter(({ bornMs }) => timeMs - bornMs < PUFF.lifeMs);
    this.puffs.forEach(({ x, y, bornMs }, i) => {
      const life = (timeMs - bornMs) / PUFF.lifeMs;
      const radius = 6 + 14 * Math.sin(life * Math.PI * 0.85) + (i % 3) * 2;
      const cx = Phaser.Math.Clamp(x + ((i % 5) - 2) * 4, radius + 8, width - radius - 8);
      const cy = Phaser.Math.Clamp(y + life * 26, radius + 8, height - radius - 8);
      g.fillStyle(COLORS.ink, 1 - life * life).fillCircle(cx, cy, radius + 3);
      g.fillStyle(i % 2 ? POO.mid : POO.light, 1 - life * life).fillCircle(cx, cy, radius);
    });
    if (!rocket.thrusting) return;
    for (let i = 0; i < 14; i++) {
      // Cada gota sale de la tobera y se aleja abriéndose, en bucle.
      const life = (timeMs / 260 + i * 0.618) % 1;
      const along = 44 + life * 74;
      const across = (((i * 7) % 9) - 4) * (2 + life * 6);
      const radius = 10 - life * 6 + (i % 3);
      const x = pansin.x + back.x * along - back.y * across;
      const y = pansin.y + back.y * along + back.x * across;
      g.fillStyle(COLORS.ink).fillCircle(
        Phaser.Math.Clamp(x, 20, width - 20),
        Phaser.Math.Clamp(y, 20, height - 20),
        radius + 3,
      );
      g.fillStyle(i % 2 ? POO.mid : POO.light).fillCircle(
        Phaser.Math.Clamp(x, 20, width - 20),
        Phaser.Math.Clamp(y, 20, height - 20),
        radius,
      );
    }
  }

  /** Antes del primer dedo, la flecha a la puerta; con el dedo puesto, la diana a la que va. */
  private drawHints(rocket: Rocket, timeMs: number): void {
    const g = this.fx.clear();
    const { door, hole, pansin, aim, width, height } = rocket;
    if (rocket.thrusting) {
      const x = Phaser.Math.Clamp(aim.x, 30, width - 30);
      const y = Phaser.Math.Clamp(aim.y, 30, height - 30);
      const radius = 18 + Math.sin(timeMs / 90) * 3;
      g.lineStyle(8, COLORS.ink).strokeCircle(x, y, radius);
      g.lineStyle(4, WHITE).strokeCircle(x, y, radius);
      return;
    }
    if (this.flown) return;
    const from = pansin.x + 90;
    const to = Math.max(from + 40, door.x - hole.width / 2 - 40);
    const push = Math.sin(timeMs / 140) * 10;
    for (let x = from; x + 34 < to; x += 64) {
      const tip = x + push + 30;
      const arrow = [
        new Phaser.Math.Vector2(tip - 30, door.y - 22),
        new Phaser.Math.Vector2(tip, door.y),
        new Phaser.Math.Vector2(tip - 30, door.y + 22),
      ];
      g.lineStyle(14, COLORS.ink).strokePoints(arrow, false);
      g.lineStyle(7, STAR).strokePoints(arrow, false);
    }
  }

  private paintEnding(rocket: Rocket, success: boolean): void {
    const { t } = this.ending;
    this.trail.clear();
    const g = this.fx.clear();
    const { door, hole, pansin, width, height } = rocket;
    if (success) {
      this.pansin.setVisible(false);
      const slam = t < 0.4;
      const y = door.y - hole.height / 2;
      this.drawDoor(rocket, 0, slam ? 'slammed' : 'running');
      if (slam) for (const part of [...this.doorParts, this.sign]) part.x += Math.sin(t * 90) * 4;
      const toiletHeight = hole.height - 14;
      this.toilet
        .setScale(toiletHeight / this.toilet.height)
        .setPosition(door.x + 8, door.y + hole.height / 2)
        .setVisible(!slam);
      // Estrellas del portazo, por encima del marco para no taparle.
      for (const side of [-1, 1]) {
        const sx = Phaser.Math.Clamp(door.x + side * (hole.width / 2 - 4), 42, width - 42);
        this.star(g, sx, y - 58 - (side + 1) * 10, 20 + (1 - t) * 12);
      }
      return;
    }
    // Se desploma en su charco, y la puerta se ríe.
    this.drawDoor(rocket, t * 900, 'smirking');
    const floor = height - 34;
    const x = Phaser.Math.Clamp(pansin.x, 130, width - 130);
    const drop = Math.min(1, t * 1.8);
    const angle = (Math.PI / 2) * drop;
    const upright = PANSIN_HEIGHT / this.pansin.setTexture(STANDING).height;
    this.pansin.setScale(upright).setRotation(angle);
    this.place(x, pansin.y + (floor - 26 - pansin.y) * drop * drop, angle, width, height);
    const puddle = this.trail;
    const size = 60 + 130 * t;
    puddle.fillStyle(COLORS.ink).fillEllipse(x, floor + 8, size + 10, 40);
    puddle.fillStyle(POO.mid).fillEllipse(x, floor + 8, size, 32);
    puddle.fillStyle(POO.light).fillEllipse(x - size * 0.2, floor + 4, size * 0.3, 9);
    if (drop < 1) return;
    // Vaharadas que suben del charco.
    for (const side of [-1, 0, 1]) {
      const sx = x + side * 62;
      const base = floor - 62 - (side ? 0 : 30);
      const wave = Array.from({ length: 7 }, (_, i) => {
        const sway = Math.sin(i * 1.6 + t * 12 + side) * 9;
        return new Phaser.Math.Vector2(sx + sway, base - i * 9);
      });
      g.lineStyle(9, COLORS.ink).strokePoints(wave, false);
      g.lineStyle(4, STINK).strokePoints(wave, false);
    }
  }

  private star(g: Graphics, x: number, y: number, radius: number): void {
    const points = Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? radius : radius * 0.55;
      return new Phaser.Math.Vector2(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    });
    g.fillStyle(STAR).fillPoints(points, true);
    g.lineStyle(4, COLORS.ink).strokePoints(points, true);
  }
}
