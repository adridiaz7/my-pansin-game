import * as Phaser from 'phaser';
import { BOSS, BOSS_UI, COLORS } from '../../config';
import type { BossId } from '../../core/bosses';
import { es } from '../../i18n/es';
import { addText } from '../text';
import { BOSS_ART, drawingFor, type BossArt, type BossPose } from './bosses';
import { drawStatue } from './statue';

/** Los archivos van al doble de su tamaño en el juego. */
export const BOSS_SCALE = 0.5;
/** Su sitio durante la pelea: centro y pies, porque no todos miden igual. Ocupa la izquierda de arriba abajo. */
export const BOSS_SEAT = { x: 152, y: 531 };
/** Lo que se va construyendo, sobre la mesa de juego y a su alcance. */
const STATUE = { x: 400, y: 124 };
/** El alcalde se echa encima de la estatua para morderla; los demás se sacuden en su sitio. */
const LUNGE = { x: 92, y: -6, rotation: 0.1 };
const POP_MS = 260;
/** Por aquí un juego de jefe dice si él está indignado: `scene.events.emit(BOSS_ANGRY, true)`. */
export const BOSS_ANGRY = 'boss-angry';

/** Respira. En la entrada y en la pelea igual, para que no dé un salto al pasar de una a otra. */
export const bossSway = (timeMs: number) => Math.sin(timeMs / 420) * 3;

/** Lo pone con un dibujo o con el otro sin que el cuerpo se mueva. */
export function posed(image: Phaser.GameObjects.Image, art: BossArt, pose: BossPose, x: number) {
  const { texture, shift } = drawingFor(art, pose);
  return image.setTexture(texture).setX(x + shift);
}

/**
 * El jefe, en grande, y lo que se le construye, sobre la mesa de juego. Se mueve con el tiempo de juego, así que la pausa lo para.
 * No decide nada: se le dice cuántos trozos hay y cuándo le da la manía.
 */
export class BossView {
  private readonly art: BossArt;
  private readonly boss: Phaser.GameObjects.Image;
  private readonly statue: Phaser.GameObjects.Graphics;
  private readonly shout: Phaser.GameObjects.Text;
  private pieces = -1;
  private biteMs = 0;
  private popMs = 0;
  private timeMs = 0;
  private angry = false;

  /** `statue`: lo que se construye, en pequeño; no hace falta si el juego ya lo enseña. */
  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly options: { id: BossId; statue: boolean },
  ) {
    this.art = BOSS_ART[options.id];
    this.statue = scene.add.graphics().setPosition(STATUE.x, STATUE.y).setDepth(depth);
    this.boss = scene.add
      .image(BOSS_SEAT.x, BOSS_SEAT.y, this.art.calm)
      .setOrigin(0.5, 1)
      .setScale(BOSS_SCALE)
      .setDepth(depth + 1);
    this.shout = addText(scene, STATUE.x + 100, 60, es.boss.cast[options.id].quirk, {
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
    const anger = (angry: boolean) => (this.angry = angry);
    scene.events.on(BOSS_ANGRY, anger);
    scene.events.once('shutdown', () => scene.events.off(BOSS_ANGRY, anger));
  }

  /** Antes de sentarse está en la cinemática: aquí aún no se le ve, ni a la estatua. */
  setSeated(seated: boolean): void {
    this.boss.setVisible(seated);
    this.statue.setVisible(seated && this.options.statue);
  }

  /** En la despedida sale en grande: aquí se quita, para que no haya dos. La estatua se queda. */
  leave(): void {
    this.boss.setVisible(false);
  }

  /** Le da la manía y se pierde un trozo: se abalanza, se sacude y vuelve. */
  quirk(): void {
    this.biteMs = BOSS_UI.biteMs;
  }

  update(pieces: number, dtMs: number): void {
    this.timeMs += dtMs;
    this.biteMs = Math.max(0, this.biteMs - dtMs);
    this.popMs = Math.max(0, this.popMs - dtMs);
    if (pieces !== this.pieces) {
      if (pieces > this.pieces && this.pieces >= 0) this.popMs = POP_MS;
      this.pieces = pieces;
      if (this.options.id === 'alcalde') drawStatue(this.statue, pieces);
      else drawProgress(this.statue, pieces);
    }
    const eating = this.biteMs > 0;

    const progress = 1 - this.biteMs / BOSS_UI.biteMs;
    // Llega de golpe y se retira masticando.
    const lunges = this.options.id === 'alcalde';
    const lunge =
      eating && lunges ? Math.min(1, progress * 6) * Math.min(1, (1 - progress) * 2) : 0;
    const chew = eating ? Math.abs(Math.sin(this.timeMs / 55)) * 3 : 0;
    // Comer manda sobre enfadarse.
    const pose = eating ? 'quirk' : this.angry ? 'angry' : 'calm';
    posed(this.boss, this.art, pose, BOSS_SEAT.x + LUNGE.x * lunge)
      .setY(BOSS_SEAT.y + LUNGE.y * lunge + chew + bossSway(this.timeMs))
      .setRotation(LUNGE.rotation * lunge);
    this.shout.setVisible(eating && progress < 0.75).setScale(1 + 0.3 * (1 - progress));
    const shake = eating && progress < 0.4 ? Math.sin(this.timeMs / 16) * 3 : 0;
    this.statue
      .setX(STATUE.x + shake)
      .setScale(1 + 0.1 * Math.sin((this.popMs / POP_MS) * Math.PI));
  }

  /** Lo construido sube con la mesa. */
  rise(offsetY: number, alpha: number): void {
    this.statue.setY(STATUE.y + offsetY).setAlpha(alpha);
  }

  /** Dónde sale lo que paga. */
  get paymentAt() {
    return { x: STATUE.x + 90, y: 70 };
  }
}

/** Lo que lleva hecho, en casillas: provisional, hasta que cada jefe tenga su propio juego. */
function drawProgress(g: Phaser.GameObjects.Graphics, pieces: number): void {
  const size = 22;
  const step = size + 6;
  g.clear();
  for (let i = 0; i < BOSS.pieces; i++) {
    const x = (i - BOSS.pieces / 2) * step + 60;
    g.fillStyle(COLORS.ink).fillRect(x - 3, -size - 3, size + 6, size + 6);
    g.fillStyle(i < pieces ? COLORS.timer : COLORS.bubble, i < pieces ? 1 : 0.35);
    g.fillRect(x, -size, size, size);
  }
}
