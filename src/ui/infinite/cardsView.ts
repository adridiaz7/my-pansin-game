import * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, INFINITE, MAX_GAME_WIDTH } from '../../config';
import { CARDS, type CardId } from '../../core/infinite/cards';
import { es } from '../../i18n/es';
import { coins } from '../../i18n/money';
import { isInside, type Point, type Rect } from '../coords';
import { button, drawBox, fit, INK_TEXT, inkText, signText } from '../day/panelParts';
import {
  CARD_ICON,
  cardBack,
  cardFront,
  cardIcon,
  FACE,
  fieldOf,
  numeralOf,
  PATH,
} from './cards/cardArt';
import { dealtAt, turnOf } from './cards/deal';

const color = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;
const CREAM = '#fff6d8';
const GOLD = 0xf8e7a4;
const CARD = { width: 190, height: 268, gap: 30, y: 142 };
const SMALL = { width: 166, height: 268, gap: 20, y: 142 };
const STICKER = { width: 64, height: 44 };
const SKIP: Rect = { x: GAME_WIDTH / 2 - 110, y: 440, width: 220, height: 56 };
const MINI = { width: 108, height: 58, gap: 10, y: 456, middle: 424 };

const row = (count: number, i: number, box: typeof CARD, middle = GAME_WIDTH / 2): Rect => ({
  x: middle + (i - count / 2) * (box.width + box.gap) + box.gap / 2,
  y: box.y,
  width: box.width,
  height: box.height,
});

/** Lo que dice la carta que hace. */
function effectText(id: CardId): string {
  const { text } = es.infinite.cards[id];
  return typeof text === 'function' ? text(coins(INFINITE.cards.fontanero.price)) : text;
}

export interface PanelCard {
  id: CardId;
  /** 0: gratis. */
  price?: number;
  /** No llega el dinero. */
  blocked?: boolean;
}

export type PanelChoice = { card: CardId } | 'skip' | null;

/** Un panel con cartas grandes para elegir una. Tapa el juego, que mientras tanto está parado. */
export class CardPanel {
  private readonly root: Phaser.GameObjects.Container;
  private readonly rects: { id: CardId; rect: Rect }[];
  private readonly faces: {
    card: Phaser.GameObjects.Container;
    front: Phaser.GameObjects.Container;
    back: Phaser.GameObjects.Container;
  }[];
  private ms = 0;

  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly content: {
      title: string;
      text: string;
      cards: readonly PanelCard[];
      /** Sin él, hay que elegir. */
      skip?: string;
      /** Llegan cerradas y se giran una a una: avisa cada vez. */
      onTurn?: () => void;
    },
  ) {
    const { title, text, cards, skip } = content;
    const g = scene.add.graphics();
    g.fillStyle(COLORS.outline, 0.78).fillRect(
      -(MAX_GAME_WIDTH - GAME_WIDTH) / 2,
      0,
      MAX_GAME_WIDTH,
      GAME_HEIGHT,
    );
    const middle = GAME_WIDTH / 2;
    const heading = signText(scene, middle, 50, title, 44)
      .setColor(COLORS.text)
      .setStroke('#1e130f', 10);
    const line = inkText(scene, middle, 104, text, 19, 720).setColor(COLORS.text);
    this.root = scene.add.container(0, 0, [g, heading, line]).setDepth(depth);

    const box = cards.length > 3 ? SMALL : CARD;
    this.rects = cards.map(({ id }, i) => ({ id, rect: row(cards.length, i, box) }));
    this.faces = cards.map((card, i) => {
      const made = drawCard(scene, card, this.rects[i]!.rect);
      this.root.add(made.card);
      return made;
    });
    if (!content.onTurn) this.ms = dealtAt(cards.length);
    this.turn();
    if (skip) {
      const { back, text: label } = button(scene, SKIP, skip, false);
      this.root.add([back, label]);
    }
  }

  /** Ya se ven todas: hasta entonces no se puede elegir. */
  get dealt(): boolean {
    return this.ms >= dealtAt(this.faces.length);
  }

  update(dtMs: number): void {
    if (this.dealt) return;
    const shown = (ms: number) => this.faces.filter((_, i) => turnOf(ms, i) >= 0.5).length;
    const before = shown(this.ms);
    this.ms += dtMs;
    if (shown(this.ms) > before) this.content.onTurn?.();
    this.turn();
  }

  private turn(): void {
    this.faces.forEach(({ card, front, back }, i) => {
      const t = turnOf(this.ms, i);
      front.setVisible(t >= 0.5);
      back.setVisible(t < 0.5);
      // De canto a mitad de giro, y un poco más cerca.
      const lift = 1 + 0.08 * Math.sin(Math.PI * t);
      card.setScale(Math.max(0.02, Math.abs(Math.cos(Math.PI * t))) * lift, lift);
    });
  }

  hit(position: Point): PanelChoice {
    const found = this.rects.find(({ rect }) => isInside(position, rect));
    if (found) return { card: found.id };
    return this.content.skip && isInside(position, SKIP) ? 'skip' : null;
  }

  destroy(): void {
    this.root.destroy();
  }
}

/** Una carta entera, por las dos caras, centrada en su sitio para poder girarla. */
function drawCard(scene: Phaser.Scene, { id, price, blocked = false }: PanelCard, rect: Rect) {
  const { width, height } = rect;
  const [left, top] = [-width / 2, -height / 2];
  const shout = (x: number, y: number, content: string, size: number) =>
    signText(scene, x, y, content, size)
      .setColor(CREAM)
      .setStroke(INK_TEXT, size * 0.32)
      .setPadding(6, 4);
  const picture = (key: string) => scene.add.image(0, 0, key).setScale(0.5);

  const front = scene.add.container(0, 0, [
    picture(cardFront(scene, id, rect)),
    shout(left + FACE.inset + 15, top + FACE.seal + 14, numeralOf(id), 15),
    fit(shout(0, top + FACE.name, es.infinite.cards[id].name, 24), width - 8).setRotation(-0.06),
    inkText(scene, 0, top + FACE.text, effectText(id), 13, width - 30)
      .setOrigin(0.5, 0)
      .setColor(COLORS.text),
  ]);
  if (price !== undefined) {
    const sticker = scene.add.graphics();
    const [x, y] = [width / 2 - 24, height / 2 - 30];
    sticker.fillStyle(COLORS.ink).fillEllipse(0, 0, STICKER.width + 7, STICKER.height + 7);
    sticker.fillStyle(blocked ? 0xc9b8a0 : 0xffe14a);
    sticker.fillEllipse(0, 0, STICKER.width, STICKER.height);
    sticker.setPosition(x, y).setRotation(0.15);
    const label = price === 0 ? es.infinite.free : String(price);
    const tag = signText(scene, x, y, label, 18).setRotation(0.15);
    front.add([sticker, tag.setColor(blocked ? '#b04a34' : INK_TEXT)]);
  }
  if (blocked) front.setAlpha(0.6);

  const back = scene.add.container(0, 0, [
    picture(cardBack(scene, id, rect)),
    shout(0, top + 52, es.infinite.cardBrand, 24)
      .setLineSpacing(-10)
      .setRotation(-0.06),
  ]);
  const card = scene.add.container(rect.x + width / 2, rect.y + height / 2, [back, front]);
  return { card, front, back };
}

/** Las cartas que se llevan, en pequeño sobre el mostrador: solo entre pedidos. */
export class HandView {
  private readonly root: Phaser.GameObjects.Container;
  private drawn: string | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
    private readonly slots: number,
  ) {
    this.root = scene.add.container(0, 0).setDepth(depth);
  }

  update(hand: readonly CardId[], visible: boolean): void {
    this.root.setVisible(visible);
    const signature = hand.join();
    if (signature === this.drawn) return;
    this.drawn = signature;
    this.root.removeAll(true);
    const g = this.scene.add.graphics();
    this.root.add(g);
    for (let i = 0; i < this.slots; i++) {
      const rect = row(this.slots, i, MINI, MINI.middle);
      const id = hand[i];
      if (!id) {
        g.fillStyle(COLORS.outline, 0.4).fillRoundedRect(
          rect.x,
          rect.y,
          rect.width,
          rect.height,
          10,
        );
        continue;
      }
      const { path, kind } = CARDS[id];
      drawBox(g, rect, kind === 'strong' ? GOLD : color(PATH[path].bag), 10);
      // Las fuertes llevan el marco dorado, pero conservan el color de su camino.
      g.fillStyle(color(PATH[path].bag));
      g.fillRoundedRect(rect.x + 7, rect.y + 7, rect.width - 14, rect.height - 14, 5);
      g.fillStyle(color(fieldOf(id)));
      g.fillRoundedRect(rect.x + 8, rect.y + 7, rect.width - 16, 31, 5);
      const x = rect.x + rect.width / 2;
      const { name } = es.infinite.cards[id];
      const label = signText(this.scene, x, rect.y + 45, name, 14)
        .setColor(CREAM)
        .setStroke(INK_TEXT, 4)
        .setPadding(4, 2);
      this.root.add([
        this.scene.add
          .image(x, rect.y + 21, cardIcon(this.scene, id))
          .setDisplaySize(CARD_ICON, CARD_ICON),
        fit(label, rect.width - 8),
      ]);
    }
  }
}
