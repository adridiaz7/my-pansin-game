import * as Phaser from 'phaser';
import { BOSS_UI, COLORS, COUNTER_TOP, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { es } from '../../i18n/es';
import { drawBox, inkText } from '../day/panelParts';
import { addText } from '../text';
import { drawStatue } from './statue';

/** Imágenes del alcalde (`tools/personajes/alcalde.mjs`): esperando y con la boca llena. */
const TEXTURES = { calm: 'alcalde_tranquilo', eating: 'alcalde_comiendo' };
/** Los archivos van al doble de su tamaño en el juego. */
const SPRITE_SCALE = 0.5;
/** En la franja de la cola, que con el jefe está vacía. */
export const MAYOR_X = 400;
const STATUE_X = 570;
const BASE_Y = COUNTER_TOP.normal;
/** Al morder se echa encima de la estatua. */
const LUNGE_PX = 78;
/** Se hunde tras el mostrador lo justo para que, al balancearse o inclinarse, no se vea el corte de abajo. */
const SINK = { idle: 3, lunge: 12 };
const POP_MS = 260;
/** Penumbra sobre la pared mientras está el jefe: a él y a la estatua no los tapa. */
const GLOOM = { alpha: 0.5, ms: 500 };
/** Su bocadillo durante la pelea, entre el rollo de la reputación y él. */
const SPEECH = { right: 336, width: 236, y: 60, padding: 10, size: 15 };

/**
 * El alcalde y su estatua tras el mostrador. Se mueve con el tiempo de juego, así que la pausa lo para.
 * No decide nada: se le dice cuántos trozos hay y cuándo muerde.
 */
export class BossView {
  private readonly mayor: Phaser.GameObjects.Image;
  private readonly statue: Phaser.GameObjects.Graphics;
  private readonly crunch: Phaser.GameObjects.Text;
  private readonly gloom: Phaser.GameObjects.Graphics;
  private readonly speech: Phaser.GameObjects.Container;
  private readonly bubble: Phaser.GameObjects.Graphics;
  private readonly line: Phaser.GameObjects.Text;
  private sayMs = 0;
  private pieces = -1;
  private biteMs = 0;
  private popMs = 0;
  private timeMs = 0;
  private eating = false;

  constructor(scene: Phaser.Scene, depth: number) {
    this.gloom = scene.add
      .graphics()
      .fillStyle(COLORS.ink)
      .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, BASE_Y)
      .setDepth(depth - 1)
      .setAlpha(0);
    this.bubble = scene.add.graphics();
    this.line = inkText(
      scene,
      SPEECH.right - SPEECH.width / 2,
      SPEECH.y,
      '',
      SPEECH.size,
      SPEECH.width - SPEECH.padding * 2,
    );
    this.speech = scene.add
      .container(0, 0, [this.bubble, this.line])
      .setDepth(depth + 2)
      .setVisible(false);
    this.statue = scene.add.graphics().setPosition(STATUE_X, BASE_Y).setDepth(depth);
    this.mayor = scene.add
      .image(MAYOR_X, BASE_Y, TEXTURES.calm)
      .setOrigin(0.5, 1)
      .setScale(SPRITE_SCALE)
      .setDepth(depth + 1);
    this.crunch = addText(scene, STATUE_X + 88, 48, es.boss.bite, {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: '28px',
      color: '#e0c060',
      stroke: '#1e130f',
      strokeThickness: 7,
    })
      .setOrigin(0.5)
      .setRotation(0.12)
      .setDepth(depth + 2)
      .setVisible(false);
  }

  /** Antes de sentarse está en la cinemática: aquí aún no se le ve, ni a la estatua. */
  setSeated(seated: boolean): void {
    this.mayor.setVisible(seated);
    this.statue.setVisible(seated);
  }

  /** En la despedida sale en grande: aquí se quita, para que no haya dos. La estatua se queda. */
  leave(): void {
    this.mayor.setVisible(false);
    this.sayMs = 0;
  }

  /** Lo que está diciendo ahora mismo, si dice algo. */
  get saying(): string | null {
    return this.sayMs > 0 ? this.line.text : null;
  }

  say(text: string): void {
    this.sayMs = BOSS_UI.sayMs;
    this.line.setText(text);
    const { right, width, y, padding } = SPEECH;
    const height = this.line.height + padding * 2;
    const g = this.bubble.clear();
    g.fillStyle(COLORS.ink).fillTriangle(right - 5, y - 13, right + 18, y, right - 5, y + 13);
    drawBox(g, { x: right - width, y: y - height / 2, width, height }, COLORS.bubble);
    g.fillStyle(COLORS.bubble).fillTriangle(right - 5, y - 8, right + 10, y, right - 5, y + 8);
  }

  /** Se come un trozo: se abalanza, mastica y vuelve. */
  bite(): void {
    this.biteMs = BOSS_UI.biteMs;
  }

  update(pieces: number, dtMs: number): void {
    this.timeMs += dtMs;
    this.biteMs = Math.max(0, this.biteMs - dtMs);
    this.popMs = Math.max(0, this.popMs - dtMs);
    this.sayMs = Math.max(0, this.sayMs - dtMs);
    this.speech.setVisible(this.sayMs > 0);
    this.gloom.setAlpha(Math.min(1, this.timeMs / GLOOM.ms) * GLOOM.alpha);
    if (pieces !== this.pieces) {
      if (pieces > this.pieces && this.pieces >= 0) this.popMs = POP_MS;
      this.pieces = pieces;
      drawStatue(this.statue, pieces);
    }
    const eating = this.biteMs > 0;
    if (eating !== this.eating) {
      this.eating = eating;
      this.mayor.setTexture(eating ? TEXTURES.eating : TEXTURES.calm);
    }

    const progress = 1 - this.biteMs / BOSS_UI.biteMs;
    // Llega de golpe y se retira masticando.
    const lunge = eating ? Math.min(1, progress * 6) * Math.min(1, (1 - progress) * 2) : 0;
    const chew = eating ? Math.abs(Math.sin(this.timeMs / 55)) * 3 : 0;
    const sink = SINK.idle + SINK.lunge * lunge;
    this.mayor
      .setPosition(
        MAYOR_X + LUNGE_PX * lunge,
        BASE_Y + sink + chew + Math.sin(this.timeMs / 420) * 1.5,
      )
      .setRotation(0.16 * lunge);
    this.crunch.setVisible(eating && progress < 0.75).setScale(1 + 0.3 * (1 - progress));
    const shake = eating && progress < 0.4 ? Math.sin(this.timeMs / 16) * 3 : 0;
    this.statue
      .setX(STATUE_X + shake)
      .setScale(1 + 0.1 * Math.sin((this.popMs / POP_MS) * Math.PI));
  }

  /** Dónde sale lo que paga. */
  get paymentAt() {
    return { x: STATUE_X, y: 40 };
  }
}
