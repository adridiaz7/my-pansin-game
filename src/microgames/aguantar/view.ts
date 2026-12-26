import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Door } from './logic';
import doorUrl from './assets/aguantar_puerta.webp';
import pansinUrl from './assets/aguantar_pansin.webp';
import throneUrl from './assets/aguantar_trono.webp';
import fingersUrl from './assets/aguantar_dedos.webp';
import cloudUrl from './assets/aguantar_nube.webp';
import handUrl from './assets/aguantar_mano.webp';

/**
 * Dibujo de "¡Aguanta!": la puerta, Pansin, sus dedos, las manos y las nubes son imágenes; la pared y el
 * pestillo, por código. Lee el estado de la lógica y lo pinta: aquí no se decide nada.
 */

type Graphics = Phaser.GameObjects.Graphics;
type Image = Phaser.GameObjects.Image;
type Point = Phaser.Math.Vector2;

const ART = {
  door: 'aguantar-puerta',
  pansin: 'aguantar-pansin',
  throne: 'aguantar-trono',
  fingers: 'aguantar-dedos',
  cloud: 'aguantar-nube',
  hand: 'aguantar-mano',
};

const INK = 6;
const WALL = 0xb9825a;
const WALL_STRIPE = 0xa9714c;
const WAINSCOT = 0x7a4a30;
const FRAME = 0xddb66c;
const WOOD_EDGE = 0x5a3018;
/** Hoja vista por detrás: el mismo dibujo, oscurecido. */
const BACK_TINT = 0xa08878;
const INSIDE = { dark: 0x3c4a20, glow: 0x8fae3a, light: 0xc8dc6a };
const SLEEVE = 0xf7f0e0;
const WHITE = 0xfffaf0;
const METAL = { light: 0xd8d0c0, dark: 0x7c7876 };
const ALERT = 0xb04a34;
const STAR = 0xf2d46a;

/** Ancho del hueco y margen hasta el borde superior de la zona. */
const DOORWAY = { width: 230, top: 32, floor: 20 };
/** Cuánto recorre el canto libre al abrirse, como parte del ancho de la puerta. */
const SWING = 0.8;
/** Rendija mínima mientras no esté cerrada: si no, parece ganado antes de tiempo. */
const CRACK = 18;
/** Apertura que se dibuja al perder: la puerta, doblada hacia el otro lado. */
const FLUNG = 1.65;
/** Lo que dura a la vista el empujón de una pulsación. */
const JAB_MS = 120;
const CLOUDS = { count: 11, cycleMs: 1700 };
/**
 * Trozos de la puerta dibujada que se apilan, en partes de su alto. Es más esbelta que el hueco: se le
 * quitan dos franjas de tabla lisa para no tener que ensancharla.
 */
const DOOR_SLICES = [
  [0, 0.39],
  [0.5, 0.66],
  [0.76, 1],
] as const;
/** El ojo abierto de Pansin en su dibujo, de 0 a 1: es lo que tiene que asomar por la rendija. */
const PANSIN_EYE = { x: 0.71, y: 0.265 };

export function preloadDoor(scene: Phaser.Scene): void {
  scene.load.image(ART.door, doorUrl);
  scene.load.image(ART.pansin, pansinUrl);
  scene.load.image(ART.throne, throneUrl);
  scene.load.image(ART.fingers, fingersUrl);
  scene.load.image(ART.cloud, cloudUrl);
  scene.load.image(ART.hand, handUrl);
}

export class DoorView {
  /** Zona que se puede tocar: la puerta, su marco y las manos. */
  readonly target: Phaser.Geom.Rectangle;
  private readonly root: Phaser.GameObjects.Container;
  /** Detrás de la pared, así que solo se ve por el hueco. */
  private readonly inside: Graphics;
  private readonly pansin: Image;
  private readonly sweat: Graphics;
  /** La hoja, con el origen en la bisagra: estrecharla es abrirla. */
  private readonly leaf: Phaser.GameObjects.Container;
  /** El canto de la hoja y el soporte del pestillo. */
  private readonly door: Graphics;
  private readonly fingers: Image;
  private readonly clouds: Phaser.GameObjects.Container;
  private cloudsUsed = 0;
  private readonly hands: Image[];
  private readonly fx: Graphics;
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  /** Lo que solo adornan los tweens del final. */
  private readonly ending = { rebound: 0, bolt: 0, burst: 0 };
  private readonly left: number;
  private readonly floor: number;
  private readonly width: number;
  private readonly height: number;
  private state: 'playing' | 'closed' | 'flung' = 'playing';
  private aperture = 0.5;

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
  ) {
    this.width = area.width;
    this.height = area.height;
    const center = Math.round(area.width * 0.47);
    this.left = center - DOORWAY.width / 2;
    this.floor = area.height - DOORWAY.floor;
    this.target = new Phaser.Geom.Rectangle(area.x + center - 210, area.y, 420, area.height);

    this.root = scene.add.container(area.x, area.y);
    this.inside = this.graphics();
    this.pansin = this.image(ART.pansin);
    this.sweat = this.graphics();
    const wall = this.graphics();
    this.leaf = scene.add.container(this.left, DOORWAY.top, this.doorSlices());
    this.root.add(this.leaf);
    this.door = this.graphics();
    this.fingers = this.image(ART.fingers).setOrigin(1, 0);
    this.clouds = scene.add.container();
    this.root.add(this.clouds);
    this.hands = [-1, 1].map((side) => this.image(ART.hand).setFlipX(side < 0));
    this.fx = this.graphics();
    this.paintWall(wall);
  }

  /** `timeMs` es tiempo de juego, para que todo se pare con la pausa. */
  draw({ aperture, mood, presses, idleMs }: Door, timeMs: number): void {
    if (this.state !== 'playing') return;
    this.aperture = aperture;
    const jab = presses > 0 ? Math.max(0, 1 - idleMs / JAB_MS) : 0;
    const warn = mood === 'warn';
    const lunge = mood === 'lunge';
    // Sin sacudir la cámara: tiemblan la puerta y Pansin.
    const shake = warn ? Math.sin(timeMs / 14) * 5 : lunge ? Math.sin(timeMs / 11) * 8 : 0;
    const bulge = warn ? 14 + Math.sin(timeMs / 40) * 4 : lunge ? 8 : 0;
    this.paintInside(timeMs, shake, warn || lunge);
    this.paintDoor(aperture, shake - jab * 3, bulge);
    this.paintFingers(aperture, shake);
    this.paintClouds(aperture, timeMs);
    this.fx.clear();
    this.paintHands(aperture, jab, shake);
    this.paintAlarm(warn, lunge, timeMs);
  }

  /** Pestillo echado o puerta de par en par. Se ve de inmediato; los tweens solo lo adornan. */
  finish(success: boolean): void {
    this.state = success ? 'closed' : 'flung';
    this.ending.rebound = success ? 1 : 0;
    this.ending.bolt = success ? 0.6 : 0;
    this.ending.burst = success ? 0 : 0.75;
    this.paintEnding();
    this.scene.tweens.add({
      targets: this.ending,
      rebound: 0,
      bolt: success ? 1 : 0,
      burst: success ? 0 : 1,
      duration: 380,
      ease: 'Quad.easeOut',
      onUpdate: () => this.paintEnding(),
    });
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.ending);
    for (const object of this.objects) object.destroy();
    this.root.destroy();
  }

  private image(key: string): Image {
    const image = this.scene.add.image(0, 0, key).setScale(0.5);
    this.objects.push(image);
    this.root.add(image);
    return image;
  }

  private doorSlices(): Image[] {
    const texture = this.scene.textures.get(ART.door);
    const { width, height } = texture.getSourceImage();
    const shown = DOOR_SLICES.reduce((sum, [from, to]) => sum + to - from, 0);
    const scale = (this.floor - DOORWAY.top) / shown;
    let y = 0;
    return DOOR_SLICES.map(([from, to], i) => {
      const frame = `trozo-${i}`;
      const top = Math.round(from * height);
      if (!texture.has(frame)) texture.add(frame, 0, 0, top, width, Math.round(to * height) - top);
      const slice = this.scene.add.image(0, y, ART.door, frame).setOrigin(0);
      slice.setDisplaySize(DOORWAY.width, (to - from) * scale);
      y += (to - from) * scale;
      return slice;
    });
  }

  private graphics(): Graphics {
    const graphics = this.scene.add.graphics();
    this.objects.push(graphics);
    this.root.add(graphics);
    return graphics;
  }

  private paintEnding(): void {
    const { rebound, bolt, burst } = this.ending;
    this.fx.clear();
    this.fingers.setVisible(false);
    for (const hand of this.hands) hand.setVisible(false);
    this.beginClouds();
    this.sweat.clear();
    this.inside.clear();
    this.paintDoorway();
    if (this.state === 'closed') {
      const bounce = Math.abs(Math.sin(rebound * Math.PI * 3)) * rebound * 0.07;
      this.paintDoor(bounce, 0, 0);
      this.pansin.setVisible(false);
      this.paintHands(bounce, 0, 0);
      this.paintBolt(bolt);
      this.star(this.left + DOORWAY.width + 22, this.boltY() - 66, 24 + rebound * 12);
      this.star(this.left - 8, this.floor - 80, 16 + rebound * 8);
      return;
    }
    this.paintThrone();
    this.paintDoor(FLUNG, 0, 0);
    this.paintBurst(burst);
  }

  private paintWall(g: Graphics): void {
    const { width, height, left, floor } = this;
    const right = left + DOORWAY.width;
    const { top } = DOORWAY;
    // La pared rodea el hueco sin taparlo: cuatro trozos.
    const pieces = [
      [4, 4, left - 4, height - 8],
      [right, 4, width - 4 - right, height - 8],
      [left, 4, DOORWAY.width, top - 4],
      [left, floor, DOORWAY.width, height - 4 - floor],
    ] as const;
    g.fillStyle(WALL);
    for (const [x, y, w, h] of pieces) g.fillRect(x, y, w, h);
    g.fillStyle(WALL_STRIPE);
    for (let x = 34; x < width - 30; x += 58) {
      if (x + 18 > left - 16 && x < right + 16) continue;
      g.fillRect(x, 8, 18, floor - 92);
    }
    g.fillStyle(WAINSCOT);
    g.fillRect(4, floor - 84, left - 4, height - 4 - (floor - 84));
    g.fillRect(right, floor - 84, width - 4 - right, height - 4 - (floor - 84));
    g.fillRect(left, floor, DOORWAY.width, height - 4 - floor);
    g.lineStyle(4, COLORS.ink);
    g.lineBetween(4, floor - 84, left, floor - 84);
    g.lineBetween(right, floor - 84, width - 4, floor - 84);
    g.lineBetween(4, floor, width - 4, floor);
    this.paintPaperRoll(g, right + 150, 120);
    this.paintPortrait(g, Math.max(72, left - 130), 100);
    // Marco.
    for (const [x, y, w, h] of [
      [left - 18, top - 18, 18, floor - top + 18],
      [right, top - 18, 18, floor - top + 18],
      [left - 18, top - 18, DOORWAY.width + 36, 18],
    ] as const) {
      g.fillStyle(FRAME).fillRect(x, y, w, h);
      g.lineStyle(4, COLORS.ink).strokeRect(x, y, w, h);
    }
    // La hembra del pestillo, en el marco.
    g.fillStyle(METAL.dark).fillRoundedRect(right + 14, this.boltY() - 16, 34, 32, 6);
    g.lineStyle(4, COLORS.ink).strokeRoundedRect(right + 14, this.boltY() - 16, 34, 32, 6);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(4, 4, width - 8, height - 8, 18);
  }

  private paintPaperRoll(g: Graphics, x: number, y: number): void {
    g.fillStyle(WHITE).fillRect(x - 26, y, 52, 70);
    g.lineStyle(4, COLORS.ink).strokeRect(x - 26, y, 52, 70);
    for (let row = y + 46; row < y + 70; row += 12) g.lineBetween(x - 26, row, x + 26, row);
    g.fillStyle(WHITE).fillEllipse(x, y, 66, 46).strokeEllipse(x, y, 66, 46);
    g.fillStyle(WAINSCOT).fillEllipse(x, y, 22, 16).strokeEllipse(x, y, 22, 16);
  }

  /** Un cuadrito de un pan, para que se note de quién es la casa. */
  private paintPortrait(g: Graphics, x: number, y: number): void {
    g.fillStyle(FRAME).fillRect(x - 46, y - 36, 92, 72);
    g.fillStyle(SLEEVE).fillRect(x - 36, y - 26, 72, 52);
    g.lineStyle(4, COLORS.ink).strokeRect(x - 46, y - 36, 92, 72);
    g.strokeRect(x - 36, y - 26, 72, 52);
    g.fillStyle(0xc4924f)
      .fillEllipse(x, y + 4, 56, 28)
      .strokeEllipse(x, y + 4, 56, 28);
    for (const dx of [-12, 2, 16]) g.lineBetween(x + dx - 6, y + 10, x + dx + 2, y - 4);
  }

  /** Lo que se ve por el hueco: luz verdosa. */
  private paintDoorway(): void {
    const g = this.inside;
    const { left, floor } = this;
    const { top, width } = DOORWAY;
    g.fillStyle(INSIDE.dark).fillRect(left, top, width, floor - top);
    g.fillStyle(INSIDE.glow).fillEllipse(left + width / 2, floor - 130, width * 0.92, 250);
    g.fillStyle(INSIDE.light, 0.7).fillEllipse(left + width / 2, floor - 120, width * 0.55, 160);
  }

  /** Pansin asomado a la rendija, con el ojo abierto siempre a la vista. */
  private paintInside(timeMs: number, shake: number, furious: boolean): void {
    this.inside.clear();
    this.paintDoorway();
    const edge = this.freeEdge(this.aperture);
    const gap = this.left + DOORWAY.width - edge;
    const { displayWidth, displayHeight } = this.pansin;
    const eyeX = edge + Math.min(gap * 0.5, 74);
    const x = eyeX + (0.5 - PANSIN_EYE.x) * displayWidth + shake;
    const y = this.floor + 4 - displayHeight / 2 + Math.sin(timeMs / 130) * 4;
    this.pansin.setPosition(x, y).setAngle(furious ? Math.sin(timeMs / 40) * 2 : 0);
    // Gotas de sudor.
    const g = this.sweat.clear();
    const eyeY = y + (PANSIN_EYE.y - 0.5) * displayHeight;
    for (const [dx, phase] of [
      [-34, 0],
      [16, 0.5],
    ] as const) {
      const fall = (timeMs / 600 + phase) % 1;
      g.fillStyle(COLORS.sweat).fillCircle(eyeX + dx, eyeY + 6 + fall * 40, 6 * (1 - fall * 0.5));
    }
  }

  /** Dónde queda el canto libre de la puerta. La bisagra está a la izquierda. */
  private freeEdge(aperture: number): number {
    const right = this.left + DOORWAY.width;
    if (aperture <= 0) return right;
    return right - CRACK - (DOORWAY.width * SWING - CRACK) * aperture;
  }

  private paintDoor(aperture: number, shake: number, bulge: number): void {
    const g = this.door.clear();
    const edge = this.freeEdge(aperture) + shake;
    const behind = this.freeEdge(aperture) < this.left;
    // Doblada hacia el otro lado, la escala negativa la voltea como un espejo.
    this.leaf.setScale((edge - this.left + bulge * 0.4) / DOORWAY.width, 1 + bulge * 0.0015);
    for (const slice of this.leaf.list as Image[]) {
      if (behind) slice.setTint(BACK_TINT);
      else slice.clearTint();
    }
    if (behind) return;
    // El grosor de la hoja, que solo se ve abierta.
    if (aperture > 0.03) {
      const thick = 6 + 10 * Math.min(1, aperture);
      g.fillStyle(WOOD_EDGE).fillRect(edge, DOORWAY.top + 4, thick, this.floor - DOORWAY.top - 8);
      g.lineStyle(4, COLORS.ink);
      g.strokeRect(edge, DOORWAY.top + 4, thick, this.floor - DOORWAY.top - 8);
    }
    const x = this.left + (edge - this.left) * 0.88;
    this.paintBoltHolder(g, new Phaser.Math.Vector2(x, this.boltY()));
  }

  private paintBoltHolder(g: Graphics, at: Point): void {
    g.fillStyle(METAL.dark).fillRoundedRect(at.x - 24, at.y - 13, 34, 26, 5);
    g.lineStyle(3, COLORS.ink).strokeRoundedRect(at.x - 24, at.y - 13, 34, 26, 5);
    g.fillStyle(METAL.light)
      .fillCircle(at.x - 8, at.y, 8)
      .strokeCircle(at.x - 8, at.y, 8);
  }

  private boltY(): number {
    return DOORWAY.top + (this.floor - DOORWAY.top) * 0.5;
  }

  /** La barra del pestillo cruza de la puerta al marco. */
  private paintBolt(slide: number): void {
    const g = this.fx;
    const x = this.left + DOORWAY.width - 46 + slide * 56;
    g.fillStyle(METAL.light).fillRoundedRect(x - 20, this.boltY() - 8, 54, 16, 6);
    g.lineStyle(4, COLORS.ink).strokeRoundedRect(x - 20, this.boltY() - 8, 54, 16, 6);
    g.fillStyle(METAL.light).fillCircle(x - 10, this.boltY() - 14, 9);
    g.strokeCircle(x - 10, this.boltY() - 14, 9);
  }

  /** Los dedos de Pansin, enganchados en el canto. */
  private paintFingers(aperture: number, shake: number): void {
    this.fingers.setVisible(aperture > 0.02);
    const thick = 6 + 10 * aperture;
    this.fingers.setPosition(this.freeEdge(aperture) + shake + thick + 8, this.boltY() + 16);
  }

  /** Nubes de peste que salen por la rendija: más y más grandes cuanto más abierta. */
  private paintClouds(aperture: number, timeMs: number): void {
    this.beginClouds();
    if (aperture <= 0.03) return;
    const gapMiddle = (this.freeEdge(aperture) + this.left + DOORWAY.width) / 2;
    const count = Math.round(3 + aperture * (CLOUDS.count - 3));
    for (let i = 0; i < count; i++) {
      const life = (timeMs / CLOUDS.cycleMs + i * 0.618) % 1;
      const size = Math.min(1, life * 4, (1 - life) * 3);
      const radius = (7 + 19 * life) * (0.45 + aperture) * size;
      if (radius < 3) continue;
      const startY = this.floor - 24 - ((i * 47) % 110);
      const x = gapMiddle + life * (60 + ((i * 67) % 210)) * (0.5 + aperture);
      const y = startY - life * (30 + ((i * 41) % 120)) + Math.sin(timeMs / 200 + i) * 6;
      this.cloud(x, y, radius);
    }
  }

  private beginClouds(): void {
    this.cloudsUsed = 0;
    for (const cloud of this.clouds.list as Image[]) cloud.setVisible(false);
  }

  /** Una nube con contorno, sin salirse nunca de la zona. */
  private cloud(x: number, y: number, radius: number): void {
    const reach = radius * 1.6 + 8;
    const cx = Phaser.Math.Clamp(x, reach, this.width - reach);
    const cy = Phaser.Math.Clamp(y, reach, this.height - reach);
    // Se reaprovechan las imágenes de otros fotogramas; solo se crea una si faltan.
    let image = this.clouds.list[this.cloudsUsed++] as Image | undefined;
    if (!image) {
      image = this.scene.add.image(0, 0, ART.cloud);
      this.clouds.add(image);
    }
    const scale = Math.min(0.75, (radius * 3.2) / image.width);
    image.setVisible(true).setPosition(cx, cy).setScale(scale);
  }

  /** Las dos manos del aprendiz; con cada pulsación dan un empujón. */
  private paintHands(aperture: number, jab: number, shake: number): void {
    const middle = Math.max((this.left + this.freeEdge(aperture)) / 2 - 14 + shake, this.left + 58);
    const y = this.floor - 112;
    this.hands.forEach((hand, i) => {
      const side = i === 0 ? -1 : 1;
      const top = y - jab * 18;
      // Entran desde el borde de abajo: lo que sobra se recorta.
      hand
        .setVisible(true)
        .setOrigin(0.5, 0)
        .setScale(0.46, 0.46 * (1 - jab * 0.06));
      hand.setPosition(middle + side * 50 - jab * 8, top);
      hand.setCrop(0, 0, hand.width, (this.height - 8 - top) / hand.scaleY);
    });
    if (jab <= 0.45) return;
    const g = this.fx;
    for (const side of [-1, 1]) {
      const x = middle + side * 104;
      g.lineStyle(10, COLORS.ink);
      for (const dy of [-4, 20, 44]) g.lineBetween(x, y + dy, x + side * 24, y + dy * 1.35 - 14);
      g.lineStyle(4, STAR);
      for (const dy of [-4, 20, 44]) g.lineBetween(x, y + dy, x + side * 24, y + dy * 1.35 - 14);
    }
  }

  /** El aviso de la embestida y, en ella, las rayas del golpe. */
  private paintAlarm(warn: boolean, lunge: boolean, timeMs: number): void {
    const g = this.fx;
    const right = this.left + DOORWAY.width;
    if (warn) {
      const x = right + 62;
      const y = 70 + Math.sin(timeMs / 50) * 4;
      this.star(x, y, 48);
      g.fillStyle(COLORS.ink)
        .fillRoundedRect(x - 10, y - 30, 20, 40, 8)
        .fillCircle(x, y + 21, 11);
      g.fillStyle(ALERT)
        .fillRoundedRect(x - 6, y - 26, 12, 32, 5)
        .fillCircle(x, y + 21, 7);
    }
    if (lunge) {
      // Rayas de golpe a los dos lados del marco, sin tapar a nadie.
      const rays = [-1, 1].flatMap((side) => {
        const x = side < 0 ? this.left - 30 : right + 30;
        return [110, 170, 230].map((y) => [x, y, x + side * 52, y + (y - 170) * 0.3] as const);
      });
      g.lineStyle(12, COLORS.ink);
      for (const ray of rays) g.lineBetween(...ray);
      g.lineStyle(5, WHITE);
      for (const ray of rays) g.lineBetween(...ray);
    }
  }

  private star(x: number, y: number, radius: number): void {
    const g = this.fx;
    const points = Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? radius : radius * 0.55;
      return new Phaser.Math.Vector2(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
    });
    g.fillStyle(STAR).fillPoints(points, true);
    g.lineStyle(4, COLORS.ink).strokePoints(points, true);
  }

  /** Pansin en el trono, pillado in fraganti. */
  private paintThrone(): void {
    this.pansin.setTexture(ART.throne).setVisible(true).setAngle(0).setScale(0.5);
    this.pansin.setPosition(
      this.left + DOORWAY.width / 2 + 6,
      this.floor + 2 - this.pansin.displayHeight / 2,
    );
  }

  /** La nube verde que sale de golpe: rodea el hueco y deja ver a Pansin. */
  private paintBurst(grow: number): void {
    const right = this.left + DOORWAY.width;
    const floor = this.floor;
    for (const [x, y, radius] of [
      [right + 30, floor - 40, 48],
      [right + 110, floor - 90, 54],
      [right + 196, floor - 46, 44],
      [right + 70, floor - 196, 40],
      [right + 170, floor - 210, 32],
      [right - 18, DOORWAY.top + 22, 30],
      [this.left + 4, floor - 22, 34],
      [this.left - 110, floor - 30, 40],
      [this.left - 196, floor - 90, 28],
    ] as const) {
      this.cloud(x, y, radius * grow);
    }
  }
}
