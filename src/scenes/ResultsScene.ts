import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS } from '../audio/moments';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH, STORY_DAYS } from '../config';
import type { DaySummary } from '../core/day';
import { ransomPrice } from '../core/ransom';
import { es } from '../i18n/es';
import { copyText, removeTextBox } from '../platform/clipboard';
import { isInside } from '../ui/coords';
import { resultButtons } from '../ui/day/panelLayout';
import { button, drawBox, inkText } from '../ui/day/panelParts';
import { verdict } from '../ui/day/dayText';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';

export interface ResultsData {
  day: number;
  summary: DaySummary;
  /** Si se tiene la pista de los enanos, sea de hoy o de otro día. */
  clue: boolean;
  bossName: string;
  /** Resumen copiable; solo en desarrollo. */
  report?: string;
  /** false mientras no se atiende a los toques. */
  canPress(): boolean;
  onRepeat(): void;
  onNext(): void;
}

const PANEL = { x: 160, y: 40, width: 640, height: 460 };

/** La evaluación de Pansin al cerrar el día. */
export class ResultsScene extends Phaser.Scene {
  constructor() {
    super('results');
  }

  create(data: ResultsData): void {
    followSafeZone(this);
    const { day, summary, report, clue } = data;
    const back = this.add.graphics();
    back
      .fillStyle(COLORS.ink, 0.6)
      .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    drawBox(back, PANEL, COLORS.bubble);

    const middle = GAME_WIDTH / 2;
    const outcome = summary.outcome === 'passed' ? es.day.passed : es.day.failed;
    inkText(this, middle, 84, `${es.day.title(day)} · ${outcome}`, 32);
    this.drawStars(summary.stars, 134);
    const lost = summary.lostByPatience + summary.lostByRetries;
    inkText(this, middle, 188, es.day.earned(summary.earned, summary.goal), 22);
    inkText(this, middle, 222, es.day.served(summary.served, summary.perfect, lost), 18);
    const notes = [
      es.day.ransom(summary.potEnd, ransomPrice(clue)),
      ...(summary.clue ? [es.day.clueFound] : []),
      ...(summary.stolen > 0 ? [es.day.stolen(summary.stolen)] : []),
    ];
    inkText(this, middle, 250, notes.join(' · '), 18);
    // Sin objetivo cumplido no hay racha que contar.
    if (summary.outcome === 'passed') {
      inkText(
        this,
        middle,
        278,
        es.day.streakSummary(summary.streakBest, summary.streakEarned),
        18,
      );
    }
    if (summary.boss) {
      const { pieces, total, coins } = summary.boss;
      inkText(this, middle, 306, es.boss.summary(data.bossName, pieces, total, coins), 18);
    }
    inkText(this, middle, 350, verdict(summary), 20, 540);

    const buttons = resultButtons(report !== undefined);
    button(this, buttons.repeat, es.day.repeat);
    button(this, buttons.next, day === STORY_DAYS ? es.day.toEnding : es.day.next);
    const copy = buttons.copy && button(this, buttons.copy, es.day.copy);

    const audio = this.registry.get('audio') as GameAudio;
    audio.play(summary.outcome === 'passed' ? MOMENTS.dayPassed : MOMENTS.dayFailed);
    const input = this.registry.get('input') as InputManager;
    const off = input.on('pointerDown', (position) => {
      if (!data.canPress()) return;
      const pressed = [buttons.repeat, buttons.next, buttons.copy];
      if (pressed.some((rect) => rect && isInside(position, rect))) audio.play(MOMENTS.button);
      if (isInside(position, buttons.repeat)) data.onRepeat();
      else if (isInside(position, buttons.next)) data.onNext();
      else if (buttons.copy && isInside(position, buttons.copy)) {
        void copyText(report!, es.day.closeBox).then((result) => {
          if (result === 'copied' && this.scene.isActive()) copy!.text.setText(es.day.copied);
        });
      }
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      off();
      removeTextBox();
    });
  }

  private drawStars(stars: number, y: number): void {
    const g = this.add.graphics();
    for (let i = 0; i < 3; i++) {
      const x = GAME_WIDTH / 2 + (i - 1) * 64;
      const points = Array.from({ length: 10 }, (_, k) => {
        const angle = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const radius = k % 2 ? 11 : 26;
        return new Phaser.Math.Vector2(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
      });
      g.fillStyle(i < stars ? COLORS.timer : COLORS.bubble).fillPoints(points, true);
      g.lineStyle(3, COLORS.ink).strokePoints(points, true, true);
    }
  }
}
