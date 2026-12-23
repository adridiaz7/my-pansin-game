import * as Phaser from 'phaser';
import { COLORS, DAY_UI, REPUTATION } from '../../config';
import { es } from '../../i18n/es';
import { addText } from '../text';
import { drawBox, inkText } from './panelParts';
import { drawRoll, REPUTATION_ROLL } from './reputationRoll';

/** Ficha del día: a la derecha del cuarto cliente, sin tapar nada jugable. */
export const CHIP = { x: 800, y: 22, width: 152, height: 48 };
const NOTICE_Y = 85;
const FLASH_MS = 500;
const COIN = { x: CHIP.x + 18, y: CHIP.y + 15, radius: 8 };

export interface HudState {
  reputation: number;
  earned: number;
  goal: number;
  time: string;
  /** Pasada la hora de cierre: queda el cartel puesto. */
  closed: boolean;
}

/**
 * Lo que se ve durante el servicio: el rollo de la reputación, dinero frente al objetivo,
 * hora, avisos y el dinero que flota al cobrar. Se mueve con el tiempo de juego: la pausa lo para.
 */
export class Hud {
  private readonly roll: Phaser.GameObjects.Graphics;
  private readonly chip: Phaser.GameObjects.Graphics;
  private readonly money: Phaser.GameObjects.Text;
  private readonly time: Phaser.GameObjects.Text;
  private readonly banner: Phaser.GameObjects.Text;
  private floats: { text: Phaser.GameObjects.Text; y: number; ageMs: number }[] = [];
  private flashMs = 0;
  private flashColor = COLORS.good;
  private noticeMs = 0;
  private drawn = '';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
  ) {
    const { x, y, labelY } = REPUTATION_ROLL;
    this.roll = scene.add.graphics().setDepth(depth).setPosition(x, y);
    addText(scene, x, labelY, es.day.reputation, {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: '13px',
      color: COLORS.text,
      stroke: '#1e130f',
      strokeThickness: 5,
    })
      .setOrigin(0.5)
      .setDepth(depth);
    this.chip = scene.add.graphics().setDepth(depth);
    const middle = CHIP.x + CHIP.width / 2;
    this.money = inkText(scene, middle + 10, CHIP.y + 15, '', 17).setDepth(depth);
    this.time = inkText(scene, middle, CHIP.y + 34, '', 15).setDepth(depth);
    this.banner = addText(scene, middle, NOTICE_Y, '', {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: '13px',
      color: COLORS.text,
      stroke: '#1e130f',
      strokeThickness: 5,
    })
      .setOrigin(0.5)
      .setDepth(depth);
  }

  /** El rollo destella al subir o bajar. */
  flash(up: boolean): void {
    this.flashColor = up ? COLORS.good : COLORS.timerLow;
    this.flashMs = FLASH_MS;
  }

  notice(text: string): void {
    this.banner.setText(text);
    this.noticeMs = DAY_UI.noticeMs;
  }

  /** "+12" que sube desde donde se ha cobrado. */
  float(x: number, y: number, content: string, size: number): void {
    const text = addText(this.scene, x, y, content, {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color: COLORS.text,
      stroke: '#1e130f',
      strokeThickness: 6,
    })
      .setOrigin(0.5)
      .setDepth(this.depth + 1);
    this.floats.push({ text, y, ageMs: 0 });
  }

  update({ reputation, earned, goal, time, closed }: HudState, dtMs: number): void {
    this.flashMs = Math.max(0, this.flashMs - dtMs);
    this.noticeMs = Math.max(0, this.noticeMs - dtMs);
    // Un aviso pasajero tiene preferencia; después vuelve el cartel de cerrado.
    if (this.noticeMs === 0 && closed) this.banner.setText(es.day.closed);
    this.banner.setVisible(this.noticeMs > 0 || closed);
    this.money.setText(`${earned} / ${goal}`);
    this.time.setText(time);

    for (const item of this.floats) {
      item.ageMs += dtMs;
      const progress = item.ageMs / DAY_UI.floatMs;
      item.text.setY(item.y - 26 * progress).setAlpha(Math.min(1, 2 - 2 * progress));
      if (progress >= 1) item.text.destroy();
    }
    this.floats = this.floats.filter(({ ageMs }) => ageMs < DAY_UI.floatMs);

    // Un pequeño brinco mientras destella, para que se note aunque se esté mirando al cliente.
    this.roll.setScale(1 + 0.18 * Math.sin((this.flashMs / FLASH_MS) * Math.PI));
    const signature = [reputation, this.flashMs > 0, earned >= goal].join();
    if (signature === this.drawn) return;
    this.drawn = signature;
    const paper = this.flashMs > 0 ? this.flashColor : COLORS.bubble;
    drawRoll(this.roll.clear(), reputation / REPUTATION.max, 1, paper);
    this.drawChip(earned >= goal);
  }

  private drawChip(reached: boolean): void {
    this.chip.clear();
    drawBox(this.chip, CHIP, reached ? COLORS.good : COLORS.bubble, 12);
    this.chip.fillStyle(COLORS.ink).fillCircle(COIN.x, COIN.y, COIN.radius + 2);
    this.chip.fillStyle(COLORS.coin).fillCircle(COIN.x, COIN.y, COIN.radius);
  }

  /** Lo que se lee ahora mismo, para los tests en navegador. */
  get texts() {
    return {
      money: this.money.text,
      time: this.time.text,
      notice: this.banner.visible ? this.banner.text : null,
    };
  }
}
