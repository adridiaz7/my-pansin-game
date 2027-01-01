import type * as Phaser from 'phaser';
import { COLORS, INFINITE } from '../../config';
import { es } from '../../i18n/es';
import type { Point, Rect } from '../coords';
import { SHOUT } from '../fonts';
import { addText } from '../text';
import { paleKey, RELIC, SANDWICH, VENTOSIN_FACE } from './sprites';

/**
 * La columna de la derecha, siempre a la vista, con dos botones que cuentan igual, con dibujo y número: arriba,
 * Ventosín, con los bocatas que lo cargan debajo; abajo, el váter (`ToiletView.ts`), con los desatascadores encima.
 * Sin marcos, para no competir con los microjuegos. El hueco de en medio está libre a propósito.
 */

const MIDDLE = 896;
const FACE = { y: 184, scale: 0.4 };
const SANDWICHES = { y: 245, width: 40 };
/** Donde se guardan los desatascadores, y donde da el que se gasta. */
export const RELIC_HOME: Point = { x: MIDDLE - 22, y: 406 };
export const TOILET_MOUTH: Point = { x: MIDDLE, y: 484 };
const RELICS = { width: 30, height: 39 };
const UNCLOG_Y = 372;
/** Con el váter así de lleno, se dice con todas las letras. */
const URGENT = 3;
/** Donde se mantiene pulsado para irse, y donde se toca para gastar un desatascador: el váter entero. */
export const FART_BUTTON: Rect = { x: MIDDLE - 50, y: 136, width: 100, height: 126 };
export const BREAK_BUTTON: Rect = { x: MIDDLE - 50, y: 384, width: 100, height: 154 };
/** La cara de Ventosín, de donde sale para hablar. */
export const VENTOSIN_HOME: Point = { x: MIDDLE, y: FACE.y };

export interface ColumnState {
  fragments: number;
  /** Se puede gastar uno. */
  canBreak: boolean;
  /** Los que se ven dentro del váter. */
  clog: number;
  bocatas: number;
  needed: number;
  charged: boolean;
  /** Lo que se lleva manteniendo pulsado, de 0 a 1. */
  held: number;
  /** Ventosín ha salido a hablar. */
  away: boolean;
  /** En la primera partida, cada pareja sale cuando el guía la explica. */
  showsBocatas: boolean;
  showsFart: boolean;
  showsFragments: boolean;
  /** El jefe acecha: Ventosín se queda blanco y los desatascadores tiemblan. */
  scared: boolean;
}

export class Column {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly face: Phaser.GameObjects.Image;
  private readonly sandwich: Phaser.GameObjects.Image;
  private readonly relic: Phaser.GameObjects.Image;
  private readonly sandwichCount: Phaser.GameObjects.Text;
  private readonly relicCount: Phaser.GameObjects.Text;
  private readonly unclog: Phaser.GameObjects.Text;
  private readonly ring: Phaser.GameObjects.Graphics;
  /** Cuándo ha salido cada pareja, para que entre con un salto. */
  private readonly born = { fart: -Infinity, bocatas: -Infinity, fragments: -Infinity };
  /** Lo que ya está puesto al empezar no salta. */
  private first = true;
  private readonly shown = { fart: false, bocatas: false, fragments: false };

  constructor(scene: Phaser.Scene, depth: number) {
    // El brillo del váter va por detrás de él.
    this.g = scene.add.graphics().setDepth(depth - 1);
    const image = ({ x, y }: Point, key: string) => scene.add.image(x, y, key).setDepth(depth + 1);
    this.face = image(VENTOSIN_HOME, VENTOSIN_FACE.dozing);
    this.sandwich = image({ x: MIDDLE - 24, y: SANDWICHES.y }, SANDWICH);
    this.relic = image(RELIC_HOME, RELIC.whole);
    this.ring = scene.add.graphics().setDepth(depth + 2);
    const text = (x: number, y: number, size: number) =>
      addText(scene, x, y, '', {
        ...SHOUT,
        fontSize: `${size}px`,
        color: COLORS.text,
        stroke: '#1e130f',
        strokeThickness: 6,
      })
        .setOrigin(0.5)
        .setDepth(depth + 3);
    this.sandwichCount = text(MIDDLE + 20, SANDWICHES.y, 24);
    this.relicCount = text(MIDDLE + 20, RELIC_HOME.y, 24);
    this.unclog = text(MIDDLE, UNCLOG_Y, 18).setText(es.infinite.unclog).setRotation(-0.05);
  }

  update(state: ColumnState, timeMs: number): void {
    const { fragments, canBreak, clog, bocatas, needed, charged, held, away } = state;
    const { showsBocatas, showsFart, showsFragments, scared } = state;
    const popBocatas = this.pop('bocatas', showsBocatas, timeMs);
    const popFart = this.pop('fart', showsFart, timeMs);
    const popRelic = this.pop('fragments', showsFragments, timeMs);
    for (const part of [this.sandwich, this.sandwichCount]) part.setVisible(showsBocatas);
    for (const part of [this.relic, this.relicCount]) part.setVisible(showsFragments);
    this.face.setVisible(showsFart && !away);
    const count = (text: Phaser.GameObjects.Text, have: number, all: number) =>
      text.setText(`${have}/${all}`).setColor(have >= all ? '#e0c060' : COLORS.text);
    count(this.sandwichCount, bocatas, needed);
    count(this.relicCount, fragments, INFINITE.fragments);
    this.sandwich
      .setAlpha(bocatas > 0 ? 1 : 0.5)
      .setScale((SANDWICHES.width / this.sandwich.width) * popBocatas);
    // Se mece cuando se puede gastar: es lo que invita a tocarlo.
    this.relic
      .setAlpha(fragments > 0 ? 1 : 0.4)
      .setDisplaySize(RELICS.width * popRelic, RELICS.height * popRelic)
      .setRotation(
        scared ? Math.sin(timeMs / 21) * 0.06 : canBreak ? Math.sin(timeMs / 260) * 0.12 : 0,
      );

    const g = this.g.clear();
    const useful = showsFragments && canBreak && clog > 0;
    if (useful) glow(g, { x: MIDDLE, y: 476 }, 66, 0x59e0ea, 0.035 + 0.01 * Math.sin(timeMs / 240));
    this.unclog.setVisible(useful && clog >= URGENT).setScale(1 + 0.05 * Math.sin(timeMs / 150));

    this.ring.clear();
    if (!showsFart) return;
    if (charged) glow(g, VENTOSIN_HOME, 68, 0xd6f04e, 0.045 + 0.012 * Math.sin(timeMs / 130));
    // Al apretar tiembla cada vez más; cargado, nunca se está quieto.
    const shake =
      (charged || scared ? 1 : 0) * Math.sin(timeMs / 24) + held * 4 * Math.sin(timeMs / 18);
    const face = charged ? 'bursting' : bocatas > 0 ? 'awake' : 'dozing';
    const pulse = popFart * (charged ? 1 + 0.03 * Math.sin(timeMs / 130) : 1);
    this.face
      .setTexture(scared ? paleKey(face) : VENTOSIN_FACE[face])
      .setX(MIDDLE + shake)
      .setScale(FACE.scale * pulse * (1 + held * 0.18));
    if (scared && !away) {
      const t = (timeMs / 770) % 1;
      this.ring
        .fillStyle(COLORS.sweat, 1 - t)
        .fillEllipse(MIDDLE + 38, FACE.y - 8 + t * 38, 7, 11)
        .lineStyle(2, COLORS.ink, 1 - t)
        .strokeEllipse(MIDDLE + 38, FACE.y - 8 + t * 38, 7, 11);
    }
    if (held > 0) {
      this.ring
        .lineStyle(8, COLORS.ink)
        .strokeCircle(MIDDLE, FACE.y, 50)
        .lineStyle(5, COLORS.good)
        .beginPath()
        .arc(MIDDLE, FACE.y, 50, -Math.PI / 2, -Math.PI / 2 + held * Math.PI * 2)
        .strokePath();
    }
  }

  /** El tamaño de una pareja recién salida: crece de golpe y se asienta. */
  private pop(pair: 'fart' | 'bocatas' | 'fragments', visible: boolean, timeMs: number): number {
    if (visible && !this.shown[pair]) this.born[pair] = this.first ? -Infinity : timeMs;
    this.shown[pair] = visible;
    if (pair === 'fragments') this.first = false;
    const age = timeMs - this.born[pair];
    return Number.isFinite(age) ? 1 - Math.exp(-age / 90) * Math.cos(age / 55) : 1;
  }
}

/** Un resplandor: círculos casi transparentes, uno dentro de otro. */
function glow(
  g: Phaser.GameObjects.Graphics,
  { x, y }: Point,
  radius: number,
  color: number,
  alpha: number,
): void {
  for (let i = 0; i < 16; i++) g.fillStyle(color, alpha).fillCircle(x, y, radius * (1 - i * 0.045));
}
