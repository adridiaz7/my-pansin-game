import type * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, INFINITE, MAX_GAME_WIDTH } from '../../config';
import { CARDS, type CardId, type CardPath } from '../../core/infinite/cards';
import { es } from '../../i18n/es';
import { money } from '../../i18n/money';
import { isInside, type Point, type Rect } from '../coords';
import { button, drawBox, fit, inkText, signText } from '../day/panelParts';
import { CARD_ART, cardArtKey } from './cards/cardArt';

const PAPER = { simple: 0xf7dcc0, strong: 0xe9b45c };
/** El color de cada camino, para verlo de un vistazo. */
const PATH: Readonly<Record<CardPath, number>> = {
  calma: 0x4fa3a5,
  dinero: 0xc98f1f,
  chapuza: 0xb5483a,
};
const CARD = { width: 190, height: 236, gap: 26, y: 158 };
const SMALL = { width: 160, height: 236, gap: 18, y: 158 };
const SKIP: Rect = { x: GAME_WIDTH / 2 - 110, y: 432, width: 220, height: 56 };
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
  return typeof text === 'function' ? text(money(INFINITE.cards.fontanero.price)) : text;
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

  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly content: {
      title: string;
      text: string;
      cards: readonly PanelCard[];
      /** Sin él, hay que elegir. */
      skip?: string;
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
    const heading = signText(scene, middle, 52, title, 46)
      .setColor(COLORS.text)
      .setStroke('#1e130f', 10);
    const line = inkText(scene, middle, 112, text, 19, 720).setColor(COLORS.text);
    this.root = scene.add.container(0, 0, [g, heading, line]).setDepth(depth);

    const box = cards.length > 3 ? SMALL : CARD;
    this.rects = cards.map(({ id }, i) => ({ id, rect: row(cards.length, i, box) }));
    cards.forEach(({ id, price, blocked = false }, i) => {
      const { rect } = this.rects[i]!;
      const x = rect.x + rect.width / 2;
      const { name } = es.infinite.cards[id];
      const { kind, path } = CARDS[id];
      drawBox(g, rect, PAPER[kind]);
      const art = { width: rect.width - 24, height: 0 };
      art.height = (art.width * CARD_ART.height) / CARD_ART.width;
      const below = rect.y + 12 + art.height;
      const pill = scene.add.graphics();
      drawBox(pill, { x: x - 42, y: below - 10, width: 84, height: 20 }, PATH[path], 10);
      const parts = [
        scene.add
          .image(x, rect.y + 12, cardArtKey(id))
          .setOrigin(0.5, 0)
          .setDisplaySize(art.width, art.height),
        pill,
        signText(scene, x, below, es.infinite.paths[path], 11).setColor(COLORS.text),
        fit(signText(scene, x, below + 24, name, 19), rect.width - 20),
        inkText(scene, x, below + 70, effectText(id), 13, rect.width - 24),
      ];
      if (price !== undefined) {
        const label = price === 0 ? es.infinite.free : money(price);
        parts.push(
          signText(scene, x, rect.y + rect.height - 17, label, 17).setColor(
            blocked ? '#b04a34' : '#1e130f',
          ),
        );
      }
      for (const part of parts) part.setAlpha(blocked ? 0.55 : 1);
      this.root.add(parts);
    });
    if (skip) {
      const { back, text: label } = button(scene, SKIP, skip, false);
      this.root.add([back, label]);
    }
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
      drawBox(g, rect, PAPER[CARDS[id].kind], 10);
      const x = rect.x + rect.width / 2;
      const { name } = es.infinite.cards[id];
      const height = 34;
      this.root.add([
        this.scene.add
          .image(x, rect.y + 5, cardArtKey(id))
          .setOrigin(0.5, 0)
          .setDisplaySize((height * CARD_ART.width) / CARD_ART.height, height),
        fit(signText(this.scene, x, rect.y + 47, name, 12), rect.width - 12),
      ]);
    }
  }
}
