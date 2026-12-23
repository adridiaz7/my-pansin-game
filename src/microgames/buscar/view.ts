import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { drawGlasses, drawItem, drawPatilla } from './items';
import { ITEM, PATILLA, type Search } from './logic';

/** Dibujo de "¡Busca!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

type G = Phaser.GameObjects.Graphics;

const INK = 4;
const C = {
  floor: 0x6e4a32,
  plank: 0x5c3d2a,
  wall: 0x8f6f8c,
  skin: 0xeab896,
  hair: 0xd8d4d0,
  shawl: 0x6d4a86,
  white: 0xfff6e6,
  yolk: 0xf2b21c,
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

type Mood = 'squint' | 'happy' | 'eggs';

export class SearchView {
  private readonly objects: G[] = [];
  private readonly items: G[] = [];
  private readonly patillas: (G | undefined)[] = [];
  private readonly glasses: G[] = [];
  private readonly face: G;
  private readonly tries: G;
  private readonly burst: G;
  private readonly goneAt = new Map<number, number>();
  /** La cabeza de la abuela, en la pantalla. */
  private readonly head: { x: number; y: number };
  private mood: Mood | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    search: Search,
  ) {
    const { granny, pile, items, glasses } = search;
    this.drawFloor(pile.x, pile.width, pile.height);
    this.drawCorner(granny.x, granny.width, granny.height);

    const hidden = new Set(glasses.map((pair) => pair.item));
    const addItem = (id: number) => {
      const g = this.add();
      drawItem(g, items[id]!.kind);
      this.items[id] = g.setRotation((items[id]!.angle * Math.PI) / 180);
    };
    // Los que no esconden nada van debajo, para que nunca tapen unas gafas.
    for (const item of items) if (item.buried) addItem(item.id);
    // Una sombra sobre los del fondo: los aleja y deja leer los de encima.
    this.add()
      .fillStyle(C.floor, 0.45)
      .fillRoundedRect(area.x + pile.x + 5, area.y + 5, pile.width - 10, pile.height - 10, 12);
    for (const item of items) if (!item.buried && !hidden.has(item.id)) addItem(item.id);
    glasses.forEach((pair, i) => {
      const g = this.add().setPosition(area.x + pair.x, area.y + pair.y);
      drawGlasses(g, pair.kind, pair.side);
      this.glasses[i] = g.setVisible(!search.covered);
      if (search.covered) {
        const patilla = this.add();
        drawPatilla(patilla, pair.kind, pair.side, ITEM.width / 2 + PATILLA - 10);
        this.hintArrows(patilla, pair.side);
        this.patillas[pair.item] = patilla;
      }
      addItem(pair.item);
    });

    this.head = { x: area.x + granny.x + granny.width / 2, y: area.y + granny.height - 128 };
    this.face = this.add().setPosition(this.head.x, this.head.y);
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
      for (const g of [this.items[item.id], this.patillas[item.id]]) {
        g?.setPosition(at.x, at.y)
          .setScale(left * (dragged ? 1.12 : 1))
          .setVisible(left > 0);
      }
    }
    search.glasses.forEach((pair, i) => {
      const found = result?.success === true && pair.kind === 'real';
      const shown = !search.covered || search.items[pair.item]!.gone;
      this.glasses[i]!.setVisible(shown && !found);
    });

    const mood: Mood = result ? (result.success ? 'happy' : 'eggs') : 'squint';
    if (mood !== this.mood) this.drawFace(mood);
    this.face.setPosition(this.head.x + wiggle, this.head.y);
    this.drawTries(search);
    this.drawBurst(search, shake);
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.face);
    for (const object of this.objects) object.destroy();
  }

  private add(): G {
    const g = this.scene.add.graphics();
    this.objects.push(g);
    return g;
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

  /** La pared de la abuela y el bocadillo con las gafas que hay que buscar. */
  private drawCorner(x: number, width: number, height: number): void {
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
    const sought = this.add()
      .setPosition(this.area.x + x + middle, this.area.y + 62)
      .setScale(1.5);
    drawGlasses(sought, 'real', 1);
  }

  private drawFace(mood: Mood): void {
    this.mood = mood;
    const g = this.face.clear();
    g.lineStyle(INK, COLORS.ink);
    const blob = (x: number, y: number, w: number, h: number, color: number) => {
      g.fillStyle(color).fillEllipse(x, y, w, h);
      g.lineStyle(INK, COLORS.ink).strokeEllipse(x, y, w, h);
    };
    // El mantón llega hasta abajo de la zona.
    g.fillStyle(C.shawl).fillRoundedRect(-78, 50, 156, 72, { tl: 44, tr: 44, bl: 8, br: 8 });
    g.strokeRoundedRect(-78, 50, 156, 72, { tl: 44, tr: 44, bl: 8, br: 8 });
    blob(0, -60, 56, 44, C.hair);
    blob(0, 0, 112, 116, C.skin);
    blob(-38, -40, 52, 34, C.hair);
    blob(38, -40, 52, 34, C.hair);
    blob(0, -48, 56, 30, C.hair);
    if (mood === 'squint') {
      g.lineStyle(5, COLORS.ink);
      for (const d of [-1, 1]) {
        g.lineBetween(d * 38, -12, d * 14, -6).lineBetween(d * 38, 0, d * 14, -6);
      }
      g.lineBetween(-20, 34, -7, 28).lineBetween(-7, 28, 7, 36).lineBetween(7, 36, 20, 30);
    } else if (mood === 'happy') {
      for (const d of [-1, 1]) {
        g.fillStyle(C.red).fillCircle(d * 31, -8, 34);
        blob(d * 31, -8, 54, 54, C.white);
        g.fillStyle(COLORS.ink).fillCircle(d * 28, -6, 15);
        g.fillStyle(C.white).fillCircle(d * 28 - 5, -12, 5);
        g.lineStyle(INK, COLORS.ink).strokeCircle(d * 31, -8, 34);
      }
      blob(0, 38, 44, 26, COLORS.ink);
    } else {
      // Dos huevos fritos, con la clara desparramada.
      for (const d of [-1, 1]) {
        const white = [34, 26, 37, 25, 30, 39, 27, 33, 25].map((radius, i) => {
          const angle = (i * Math.PI * 2) / 9;
          const x = d * 31 + Math.cos(angle) * radius * d;
          return new Phaser.Math.Vector2(x, -6 + Math.sin(angle) * radius * 0.85);
        });
        g.fillStyle(C.white).fillPoints(white, true);
        g.lineStyle(INK, COLORS.ink).strokePoints(white, true, true);
        blob(d * 29, -8, 28, 26, C.yolk);
        g.fillStyle(C.white).fillCircle(d * 29 - 6, -13, 4);
      }
      g.lineStyle(5, COLORS.ink).lineBetween(-16, 36, 16, 36);
    }
    blob(0, 15, 28, 24, C.skin);
    if (mood === 'happy') {
      this.scene.tweens.add({
        targets: this.face,
        scale: { from: 0.8, to: 1 },
        duration: 250,
        ease: 'Back.easeOut',
      });
    }
  }

  /** Los intentos: un corazón por cada error que se aguanta, roto al gastarlo. */
  private drawTries({ granny, errors, maxErrors }: Search): void {
    const g = this.tries.clear();
    const y = this.area.y + granny.height - 28;
    const middle = this.area.x + granny.x + granny.width / 2;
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

  /** En Destapa, dos flechas junto a la patilla: esto se arrastra. */
  private hintArrows(g: G, side: number): void {
    const x = side * (ITEM.width / 2 + 8);
    g.fillStyle(C.white).lineStyle(2, COLORS.ink);
    for (const d of [-1, 1]) {
      g.fillTriangle(x - 8, d * 18, x + 8, d * 18, x, d * 30);
      g.strokeTriangle(x - 8, d * 18, x + 8, d * 18, x, d * 30);
    }
  }
}
