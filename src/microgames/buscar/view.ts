import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { hasArt, lostArt, thoughtArt, tipArt, wornArt } from './art';
import { drawFace, type Mood } from './faces';
import { drawItem } from './items';
import { ITEM, TIP, type LostKind, type Search, type Sought } from './logic';
import { drawLost, drawTip } from './lost';

/** Dibujo de "¡Busca!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

type G = Phaser.GameObjects.Graphics;
type Piece = Phaser.GameObjects.Graphics | Phaser.GameObjects.Image | Phaser.GameObjects.Container;

const INK = 4;
const C = {
  floor: 0x6e4a32,
  plank: 0x5c3d2a,
  wall: 0x8f6f8c,
  white: 0xfff6e6,
  red: 0xd0302a,
  broken: 0x8c8488,
};
const HEART = [
  [0, -7],
  [6, -14],
  [13, -13],
  [17, -6],
  [14, 3],
  [0, 16],
  [-14, 3],
  [-17, -6],
  [-13, -13],
  [-6, -14],
] as const;
const MISS_MS = 350;
const DISMISS_MS = 200;
const NUDGE_MS = 450;
/** A qué altura, desde el centro, empiezan las flechas de "arrástrame". */
const ARROW_REACH = 18;

export class SearchView {
  private readonly objects: Piece[] = [];
  private readonly items: G[] = [];
  private readonly tips: (Phaser.GameObjects.Container | undefined)[] = [];
  private readonly lost: (G | Phaser.GameObjects.Image)[] = [];
  /** El personaje: su dibujo y, encima, lo que se ponga. Se menean juntos. */
  private readonly face: Phaser.GameObjects.Container;
  private readonly headArt: G;
  private readonly tries: G;
  private readonly burst: G;
  private readonly goneAt = new Map<number, number>();
  /** La cabeza del personaje, en la pantalla. */
  private readonly head: { x: number; y: number };
  private mood: Mood | undefined;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    search: Search,
  ) {
    const { corner, pile, items, lost } = search;
    this.drawFloor(pile.x, pile.width, pile.height);
    this.drawCorner(search.sought, corner.x, corner.width, corner.height);

    const hidden = new Set(lost.map((pair) => pair.item));
    const addItem = (id: number) => {
      const g = this.add();
      drawItem(g, items[id]!.kind);
      this.items[id] = g.setRotation((items[id]!.angle * Math.PI) / 180);
    };
    // Los que no esconden nada van debajo, para que nunca tapen lo que se busca.
    for (const item of items) if (item.buried) addItem(item.id);
    // Una sombra sobre los del fondo: los aleja y deja leer los de encima.
    this.add()
      .fillStyle(C.floor, 0.45)
      .fillRoundedRect(area.x + pile.x + 5, area.y + 5, pile.width - 10, pile.height - 10, 12);
    for (const item of items) if (!item.buried && !hidden.has(item.id)) addItem(item.id);
    lost.forEach((pair, i) => {
      const piece = this.createLost(search.sought, pair.kind, pair.side);
      this.lost[i] = piece
        .setPosition(area.x + pair.x, area.y + pair.y)
        .setVisible(!search.covered);
      if (search.covered) {
        this.tips[pair.item] = this.createTip(search.sought, pair.kind, pair.side);
      }
      addItem(pair.item);
    });

    this.head = { x: area.x + corner.x + corner.width / 2, y: area.y + corner.height - 128 };
    this.headArt = scene.add.graphics();
    this.face = this.keep(scene.add.container(this.head.x, this.head.y, [this.headArt]));
    this.tries = this.add();
    this.burst = this.add();
  }

  /** `timeMs` es tiempo de juego, para que los meneos se paren con la pausa. */
  draw(search: Search, timeMs: number): void {
    const { miss, nudge, held, result } = search;
    const sinceMiss = miss ? search.elapsedMs - miss.atMs : Infinity;
    const shake = result ? 0 : Math.max(0, 1 - sinceMiss / MISS_MS);
    const wiggle = Math.sin(timeMs / 22) * 9 * shake;
    // El bulto bueno, tocado sin arrastrar, da un tirón hacia fuera: "así no, arrástrame".
    const sinceNudge = nudge ? search.elapsedMs - nudge.atMs : Infinity;
    const tug = sinceNudge < NUDGE_MS ? Math.sin((sinceNudge / NUDGE_MS) * Math.PI) * 26 : 0;

    for (const item of search.items) {
      const dragged = held?.item === item.id ? held : undefined;
      if (item.gone && !this.goneAt.has(item.id)) this.goneAt.set(item.id, timeMs);
      const gone = this.goneAt.get(item.id);
      const left = gone === undefined ? 1 : Math.max(0, 1 - (timeMs - gone) / DISMISS_MS);
      const x = this.area.x + item.x + (miss?.item === item.id ? wiggle : 0);
      const y = this.area.y + item.y - (nudge?.item === item.id ? tug : 0);
      const at = { x: this.clampX(x + (dragged?.dx ?? 0)), y: this.clampY(y + (dragged?.dy ?? 0)) };
      for (const g of [this.items[item.id], this.tips[item.id]]) {
        g?.setPosition(at.x, at.y)
          .setScale(left * (dragged ? 1.12 : 1))
          .setVisible(left > 0);
      }
    }
    search.lost.forEach((pair, i) => {
      const found = result?.success === true && pair.kind === 'real';
      const shown = !search.covered || search.items[pair.item]!.gone;
      this.lost[i]!.setVisible(shown && !found);
    });

    const mood: Mood = result ? (result.success ? 'happy' : 'failed') : 'seeking';
    if (mood !== this.mood) this.drawFace(search.sought, mood);
    this.face.setPosition(this.head.x + wiggle, this.head.y);
    this.drawTries(search);
    this.drawBurst(search, shake);
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.scene.tweens.killTweensOf(this.face);
    for (const object of this.objects) object.destroy();
  }

  private add(): G {
    return this.keep(this.scene.add.graphics());
  }

  /** Apunta lo creado para destruirlo al final. */
  private keep<T extends Piece>(piece: T): T {
    this.objects.push(piece);
    return piece;
  }

  private createLost(sought: Sought, kind: LostKind, side: number): G | Phaser.GameObjects.Image {
    if (hasArt(sought)) return this.keep(lostArt(this.scene, sought, kind, side));
    const g = this.add();
    drawLost(g, sought, kind, side);
    return g;
  }

  /** La punta de un bulto, con sus flechas. Comparte posición con el trasto que la tapa. */
  private createTip(sought: Sought, kind: LostKind, side: number): Phaser.GameObjects.Container {
    const arrows = this.scene.add.graphics();
    let tip: G | Phaser.GameObjects.Image;
    let reach = ARROW_REACH;
    if (hasArt(sought)) {
      tip = tipArt(this.scene, sought, kind, side);
      // Las flechas, por fuera de la imagen: que no tapen lo que distingue a la buena.
      reach = Math.max(reach, tip.displayHeight / 2 - 2);
    } else {
      tip = this.scene.add.graphics();
      drawTip(tip, sought, kind, side, ITEM.width / 2 + TIP - 10);
    }
    this.hintArrows(arrows, side, reach);
    return this.keep(this.scene.add.container(0, 0, [tip, arrows]));
  }

  private clampX(x: number): number {
    return Math.min(Math.max(x, this.area.x + 56), this.area.right - 56);
  }

  private clampY(y: number): number {
    return Math.min(Math.max(y, this.area.y + 46), this.area.bottom - 46);
  }

  private drawFloor(x: number, width: number, height: number): void {
    const g = this.add().setPosition(this.area.x + x, this.area.y);
    g.fillStyle(C.floor).fillRoundedRect(3, 3, width - 6, height - 6, 14);
    g.lineStyle(3, C.plank);
    for (let y = 58; y < height - 20; y += 58) g.lineBetween(6, y, width - 6, y);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(3, 3, width - 6, height - 6, 14);
  }

  /** La pared del personaje y el bocadillo con lo que hay que buscar. */
  private drawCorner(sought: Sought, x: number, width: number, height: number): void {
    const g = this.add().setPosition(this.area.x + x, this.area.y);
    g.fillStyle(C.wall).fillRoundedRect(3, 3, width - 6, height - 6, 14);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(3, 3, width - 6, height - 6, 14);
    const middle = width / 2;
    g.fillStyle(C.white).fillRoundedRect(14, 14, width - 28, 100, 40);
    g.strokeRoundedRect(14, 14, width - 28, 100, 40);
    for (const [dx, y, r] of [
      [-30, 127, 10],
      [-22, 147, 6],
    ] as const) {
      g.fillCircle(middle + dx, y, r).strokeCircle(middle + dx, y, r);
    }
    const at = { x: this.area.x + x + middle, y: this.area.y + 62 };
    if (hasArt(sought)) {
      this.keep(thoughtArt(this.scene, sought)).setPosition(at.x, at.y);
      return;
    }
    drawLost(this.add().setPosition(at.x, at.y).setScale(1.5), sought, 'real', 1);
  }

  private drawFace(sought: Sought, mood: Mood): void {
    this.mood = mood;
    drawFace(this.headArt.clear(), sought, mood);
    const worn = hasArt(sought) ? wornArt(this.scene, sought, mood) : undefined;
    if (worn) this.face.add(worn);
    if (mood !== 'happy') return;
    this.scene.tweens.add({
      targets: this.face,
      scale: { from: 0.8, to: 1 },
      duration: 250,
      ease: 'Back.easeOut',
    });
  }

  /** Los intentos: un corazón por cada error que se aguanta, roto al gastarlo. */
  private drawTries({ corner, errors, maxErrors }: Search): void {
    const g = this.tries.clear();
    const y = this.area.y + corner.height - 28;
    const middle = this.area.x + corner.x + corner.width / 2;
    for (let i = 0; i < maxErrors; i++) {
      const x = middle + (i - (maxErrors - 1) / 2) * 40;
      const lost = i >= maxErrors - errors;
      const heart = HEART.map(([dx, dy]) => new Phaser.Math.Vector2(x + dx, y + dy));
      g.fillStyle(lost ? C.broken : C.red).fillPoints(heart, true);
      g.lineStyle(INK, COLORS.ink).strokePoints(heart, true, true);
      if (lost) {
        g.lineBetween(x + 1, y - 8, x - 5, y).lineBetween(x - 5, y, x + 4, y + 5);
        g.lineBetween(x + 4, y + 5, x, y + 15);
      }
    }
  }

  /** Un estallido con un aspa donde se ha fallado. */
  private drawBurst({ miss }: Search, strength: number): void {
    const g = this.burst.clear();
    if (!miss || strength <= 0) return;
    const x = Math.min(Math.max(this.area.x + miss.x, this.area.x + 40), this.area.right - 40);
    const y = Math.min(Math.max(this.area.y + miss.y, this.area.y + 40), this.area.bottom - 40);
    const star = Array.from({ length: 16 }, (_, i) => {
      const radius = i % 2 ? 18 : 36;
      const angle = (i * Math.PI) / 8;
      return new Phaser.Math.Vector2(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    });
    g.fillStyle(C.white).fillPoints(star, true);
    g.lineStyle(INK, COLORS.ink).strokePoints(star, true, true);
    g.lineStyle(7, C.red);
    g.lineBetween(x - 11, y - 11, x + 11, y + 11).lineBetween(x + 11, y - 11, x - 11, y + 11);
  }

  /** En Destapa, dos flechas junto a la punta: esto se arrastra. */
  private hintArrows(g: G, side: number, reach: number): void {
    const x = side * (ITEM.width / 2 + 8);
    g.fillStyle(C.white).lineStyle(2, COLORS.ink);
    for (const d of [-1, 1]) {
      const [base, point] = [d * reach, d * (reach + 12)];
      g.fillTriangle(x - 8, base, x + 8, base, x, point);
      g.strokeTriangle(x - 8, base, x + 8, base, x, point);
    }
  }
}
