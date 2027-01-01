import * as Phaser from 'phaser';
import { COLORS, DAY_UI, GAME_WIDTH, REPUTATION } from '../../config';
import { es } from '../../i18n/es';
import { money } from '../../i18n/money';
import { addText } from '../text';
import { CHIP } from './chip';
import { drawBar } from './paperArt';
import { drawBox, fit, INK_TEXT, signText } from './panelParts';
import { createRollView, REPUTATION_ROLL, type RollView } from './reputationRoll';
import { SHOUT } from '../fonts';

const NOTICE_Y = 79;
const STREAK_Y = 106;
const FLASH_MS = 500;
/** El brinco de la racha al crecer. */
const HOP_MS = 300;
/**
 * Al romperse, el contador cae desde lo alto y se pierde tras el mostrador: por debajo de él no se ve,
 * porque suele haber un microjuego encima.
 */
const FALL = { fromY: 30, toY: 150, ms: 900, spin: 0.7 };
const HURRY_COLOR = '#b04a34';
const COIN = { x: CHIP.x + 21, y: CHIP.y + 19, radius: 8 };
/** Lo que falta para el objetivo: una barra se lee antes que dos números de siete cifras. */
const GOAL_BAR = { x: CHIP.x + 12, y: CHIP.y + 33, width: CHIP.width - 24, height: 10 };

export interface HudState {
  reputation: number;
  earned: number;
  goal: number;
  time: string;
  /** Pasada la hora de cierre: queda el cartel puesto. */
  closed: boolean;
  /** Queda poco para cerrar. */
  hurry: boolean;
  /** Pedidos perfectos seguidos tras el objetivo; `null` antes de cumplirlo. */
  streak: number | null;
  /** Hora punta: las propinas valen más. */
  rush: boolean;
}

/**
 * Lo que se ve durante el servicio: el rollo de la reputación, dinero frente al objetivo,
 * hora, avisos y el dinero que flota al cobrar. Se mueve con el tiempo de juego: la pausa lo para.
 */
export class Hud {
  private readonly roll: RollView;
  private readonly rollLabel: Phaser.GameObjects.Text;
  private readonly chip: Phaser.GameObjects.Graphics;
  private readonly money: Phaser.GameObjects.Text;
  private readonly time: Phaser.GameObjects.Text;
  private readonly banner: Phaser.GameObjects.Text;
  private readonly streak: Phaser.GameObjects.Text;
  private floats: { text: Phaser.GameObjects.Text; y: number; ageMs: number }[] = [];
  private readonly fallen: Phaser.GameObjects.Text;
  private readonly big: Phaser.GameObjects.Text;
  private bigMs = 0;
  private fallMs = 0;
  private hopMs = 0;
  private ageMs = 0;
  private flashMs = 0;
  private flashColor = COLORS.good;
  private noticeMs = 0;
  private drawn = '';

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
    /** Cómo se escribe el dinero: inflado en la historia, por unidad en el infinito. */
    private readonly format: (amount: number) => string = money,
  ) {
    this.big = addText(scene, GAME_WIDTH / 2, 60, '', {
      ...SHOUT,
      fontSize: '38px',
      align: 'center',
      color: '#e0c060',
      stroke: '#1e130f',
      strokeThickness: 10,
    })
      .setOrigin(0.5)
      .setDepth(depth + 2)
      .setVisible(false);
    const { x, y, labelY } = REPUTATION_ROLL;
    this.roll = createRollView(scene, x, y);
    this.roll.container.setDepth(depth);
    this.rollLabel = addText(scene, x, labelY, es.day.reputation, {
      ...SHOUT,
      fontSize: '13px',
      color: COLORS.text,
      stroke: '#1e130f',
      strokeThickness: 5,
    })
      .setOrigin(0.5)
      .setDepth(depth);
    this.chip = scene.add.graphics().setDepth(depth);
    const middle = CHIP.x + CHIP.width / 2;
    this.money = signText(scene, middle + 10, CHIP.y + 19, '', 22).setDepth(depth);
    this.time = signText(scene, middle, CHIP.y + 52, '', 16).setDepth(depth);
    this.streak = addText(scene, middle, STREAK_Y, '', {
      ...SHOUT,
      fontSize: '18px',
      color: '#e0c060',
      stroke: '#1e130f',
      strokeThickness: 6,
    })
      .setOrigin(0.5)
      .setDepth(depth);
    this.fallen = addText(scene, middle, FALL.fromY, '', {
      ...SHOUT,
      fontSize: '25px',
      color: '#e0705a',
      stroke: '#1e130f',
      strokeThickness: 8,
    })
      .setOrigin(0.5)
      .setDepth(depth + 1)
      .setVisible(false);
    // Los largos se parten y crecen hacia abajo, sin pisar el marcador.
    this.banner = addText(scene, middle, NOTICE_Y, '', {
      ...SHOUT,
      fontSize: '13px',
      align: 'center',
      wordWrap: { width: CHIP.width + 8 },
      color: COLORS.text,
      stroke: '#1e130f',
      strokeThickness: 5,
    })
      .setOrigin(0.5, 0)
      .setDepth(depth);
  }

  /** Un cartel grande en medio de la cola: hora punta, apagón… */
  announce(text: string): void {
    this.big.setText(text);
    this.bigMs = DAY_UI.bannerMs;
  }

  /** Con el jefe la reputación no cambia, y su sitio lo ocupa él. */
  hideReputation(): void {
    this.roll.container.setVisible(false);
    this.rollLabel.setVisible(false);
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

  /** La racha crece con un brinco; al romperse, el contador que había se cae. */
  streakChanged(from: number, to: number): void {
    if (to > from) {
      this.hopMs = HOP_MS;
      return;
    }
    this.fallen.setText(es.day.streak(from));
    this.fallMs = FALL.ms;
    this.notice(es.day.streakBroken);
  }

  /** "+12" que sube desde donde se ha cobrado. */
  float(x: number, y: number, content: string, size: number): void {
    const text = addText(this.scene, x, y, content, {
      ...SHOUT,
      fontSize: `${size}px`,
      color: COLORS.text,
      stroke: '#1e130f',
      strokeThickness: 6,
    })
      .setOrigin(0.5)
      .setDepth(this.depth + 1);
    this.floats.push({ text, y, ageMs: 0 });
  }

  update(state: HudState, dtMs: number): void {
    const { reputation, earned, goal, time, closed, hurry, streak, rush } = state;
    this.ageMs += dtMs;
    this.hopMs = Math.max(0, this.hopMs - dtMs);
    this.flashMs = Math.max(0, this.flashMs - dtMs);
    this.fallMs = Math.max(0, this.fallMs - dtMs);
    const falling = this.fallMs > 0;
    // El aviso y el contador a cero esperan a que acabe la caída, para no pisarse.
    if (!falling) this.noticeMs = Math.max(0, this.noticeMs - dtMs);
    const fallen = 1 - this.fallMs / FALL.ms;
    this.fallen
      .setVisible(falling)
      .setY(FALL.fromY + (FALL.toY - FALL.fromY) * fallen ** 2)
      .setRotation(FALL.spin * fallen);
    // Un aviso pasajero tiene preferencia; después vuelve el cartel de cerrado.
    if (this.noticeMs === 0 && closed) this.banner.setText(es.day.closed);
    else if (this.noticeMs === 0 && rush) this.banner.setText(es.day.rushTips);
    this.banner.setVisible(!falling && (this.noticeMs > 0 || closed || rush));
    this.bigMs = Math.max(0, this.bigMs - dtMs);
    const shown = DAY_UI.bannerMs - this.bigMs;
    // Entra de golpe, late y se va desvaneciendo.
    this.big
      .setVisible(this.bigMs > 0)
      .setAlpha(Math.min(1, this.bigMs / 300))
      .setScale(shown < 160 ? 1.6 - (0.6 * shown) / 160 : 1 + 0.04 * Math.sin(shown / 70));
    fit(this.money.setText(this.format(earned)), CHIP.width - 44);
    this.time.setText(time).setColor(hurry ? HURRY_COLOR : INK_TEXT);
    // Con prisa, el reloj late.
    this.time.setScale(hurry && !closed ? 1.1 + 0.1 * Math.sin(this.ageMs / 120) : 1);
    this.streak
      .setVisible(streak !== null && !falling)
      .setText(es.day.streak(streak ?? 0))
      .setScale(1 + 0.5 * Math.sin((this.hopMs / HOP_MS) * Math.PI));

    for (const item of this.floats) {
      item.ageMs += dtMs;
      const progress = item.ageMs / DAY_UI.floatMs;
      item.text.setY(item.y - 26 * progress).setAlpha(Math.min(1, 2 - 2 * progress));
      if (progress >= 1) item.text.destroy();
    }
    this.floats = this.floats.filter(({ ageMs }) => ageMs < DAY_UI.floatMs);

    // Un pequeño brinco mientras destella, para que se note aunque se esté mirando al cliente.
    this.roll.container.setScale(1 + 0.18 * Math.sin((this.flashMs / FLASH_MS) * Math.PI));
    const signature = [reputation, this.flashMs > 0, earned, goal].join();
    if (signature === this.drawn) return;
    this.drawn = signature;
    this.roll.show(reputation / REPUTATION.max, this.flashMs > 0 ? this.flashColor : undefined);
    this.drawChip(earned / goal);
  }

  private drawChip(progress: number): void {
    this.chip.clear();
    drawBox(this.chip, CHIP, progress >= 1 ? COLORS.good : COLORS.bubble, 12);
    drawBar(this.chip, GOAL_BAR, progress, progress >= 1 ? COLORS.timer : COLORS.good);
    this.chip.fillStyle(COLORS.ink).fillCircle(COIN.x, COIN.y, COIN.radius + 2);
    this.chip.fillStyle(COLORS.coin).fillCircle(COIN.x, COIN.y, COIN.radius);
  }

  /** Lo que se lee ahora mismo, para los tests en navegador. */
  get texts() {
    return {
      money: this.money.text,
      time: this.time.text,
      notice: this.banner.visible ? this.banner.text : null,
      big: this.big.visible ? this.big.text : null,
      streak: this.streak.visible ? this.streak.text : null,
    };
  }
}
