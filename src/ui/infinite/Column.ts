import type * as Phaser from 'phaser';
import { COLORS, INFINITE } from '../../config';
import { es } from '../../i18n/es';
import type { Rect } from '../coords';
import { SHOUT } from '../fonts';
import { addText } from '../text';
import { GAS_BADGE } from './gasArt';
import { PIECE } from './toiletArt';

/**
 * La columna de la derecha, siempre a la vista, por parejas: los bocatas sobre el pedo que cargan, y los fragmentos sobre
 * el váter del que tiran de la cadena (`ToiletView.ts`). No pisa los microjuegos ni el botón «¡YA!».
 */

const MIDDLE = 896;
const BREAD = { y: 143, width: 46, countY: 170 };
const BELLY = { y: 213, radius: 31, labelY: 254 };
const SHARD = { y: 284, countY: 311 };
/** Donde se mantiene pulsado para soltarlo, y donde se toca para romper un fragmento. */
export const FART_BUTTON: Rect = { x: MIDDLE - 48, y: 176, width: 96, height: 88 };
export const BREAK_BUTTON: Rect = { x: MIDDLE - 48, y: 266, width: 96, height: 58 };

export interface ColumnState {
  fragments: number;
  /** Se puede romper uno. */
  canBreak: boolean;
  bocatas: number;
  needed: number;
  charged: boolean;
  /** Lo que se lleva manteniendo pulsado, de 0 a 1. */
  held: number;
  /** En la primera partida, cada pareja sale cuando el guía la explica. */
  showsFart: boolean;
  showsFragments: boolean;
}

export class Column {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly badge: Phaser.GameObjects.Image;
  private readonly bread: Phaser.GameObjects.Image;
  private readonly shard: Phaser.GameObjects.Image;
  private readonly breadCount: Phaser.GameObjects.Text;
  private readonly shardCount: Phaser.GameObjects.Text;
  private readonly label: Phaser.GameObjects.Text;
  private readonly ring: Phaser.GameObjects.Graphics;
  /** Cuándo ha salido cada pareja, para que entre con un salto. */
  private readonly born = { fart: -Infinity, fragments: -Infinity };
  /** Lo que ya está puesto al empezar no salta. */
  private first = true;
  private readonly shown = { fart: false, fragments: false };

  constructor(scene: Phaser.Scene, depth: number) {
    this.g = scene.add.graphics().setDepth(depth);
    const image = (y: number, key: string) => scene.add.image(MIDDLE, y, key).setDepth(depth + 1);
    this.badge = image(BELLY.y, GAS_BADGE);
    this.bread = image(BREAD.y, 'producto_bocata');
    this.bread.setScale(BREAD.width / this.bread.width);
    this.shard = image(SHARD.y, PIECE.key).setDisplaySize(PIECE.width, PIECE.height);
    this.ring = scene.add.graphics().setDepth(depth + 2);
    const text = (y: number, size: number) =>
      addText(scene, MIDDLE, y, '', {
        ...SHOUT,
        fontSize: `${size}px`,
        color: COLORS.text,
        stroke: '#1e130f',
        strokeThickness: 6,
      })
        .setOrigin(0.5)
        .setDepth(depth + 2);
    this.breadCount = text(BREAD.countY, 20);
    this.shardCount = text(SHARD.countY, 20);
    this.label = text(BELLY.labelY, 16).setText(es.infinite.hold);
  }

  update(state: ColumnState, timeMs: number): void {
    const { fragments, canBreak, bocatas, needed, charged, held, showsFart, showsFragments } =
      state;
    const popFart = this.pop('fart', showsFart, timeMs);
    const popShard = this.pop('fragments', showsFragments, timeMs);
    for (const part of [this.bread, this.breadCount, this.badge]) part.setVisible(showsFart);
    for (const part of [this.shard, this.shardCount]) part.setVisible(showsFragments);
    const count = (text: Phaser.GameObjects.Text, have: number, all: number) =>
      text.setText(`${have}/${all}`).setColor(have >= all ? '#e0c060' : COLORS.text);
    count(this.breadCount, bocatas, needed);
    count(this.shardCount, fragments, INFINITE.fragments);
    this.bread.setAlpha(bocatas > 0 ? 1 : 0.4).setScale((BREAD.width / this.bread.width) * popFart);
    // Se mece cuando se puede romper: es lo que invita a tocarlo.
    this.shard
      .setAlpha(fragments > 0 ? 1 : 0.4)
      .setDisplaySize(PIECE.width * popShard, PIECE.height * popShard)
      .setRotation(canBreak ? Math.sin(timeMs / 260) * 0.12 : 0);

    const pulse = popFart * (charged ? 1 + 0.05 * Math.sin(timeMs / 130) : 1);
    // Al apretar tiembla cada vez más.
    const shake = held * 4 * Math.sin(timeMs / 18);
    const g = this.g.clear();
    this.ring.clear();
    this.label.setVisible(charged && showsFart);
    if (!showsFart) return;
    if (charged) g.fillStyle(COLORS.coin).fillCircle(MIDDLE, BELLY.y, (BELLY.radius + 6) * pulse);
    g.fillStyle(COLORS.ink).fillCircle(MIDDLE, BELLY.y, (BELLY.radius + 2) * pulse);
    this.badge
      .setX(MIDDLE + shake)
      .setDisplaySize(BELLY.radius * 2 * pulse, BELLY.radius * 2 * pulse)
      .setTint(charged ? 0xffffff : 0xd8d8c8);
    // Se le ve más lleno con cada bocata.
    this.badge.setAlpha(charged ? 1 : 0.75 + (0.25 * bocatas) / needed);
    if (held > 0) {
      this.ring
        .lineStyle(7, COLORS.good)
        .beginPath()
        .arc(MIDDLE, BELLY.y, BELLY.radius + 3, -Math.PI / 2, -Math.PI / 2 + held * Math.PI * 2)
        .strokePath();
    }
  }

  /** El tamaño de una pareja recién salida: crece de golpe y se asienta. */
  private pop(pair: 'fart' | 'fragments', visible: boolean, timeMs: number): number {
    if (visible && !this.shown[pair]) this.born[pair] = this.first ? -Infinity : timeMs;
    this.shown[pair] = visible;
    if (pair === 'fragments') this.first = false;
    const age = timeMs - this.born[pair];
    return Number.isFinite(age) ? 1 - Math.exp(-age / 90) * Math.cos(age / 55) : 1;
  }
}
