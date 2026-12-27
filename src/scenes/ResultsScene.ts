import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS } from '../audio/moments';
import type { Mouth } from '../audio/talk';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH, STORY_DAYS } from '../config';
import type { DaySummary } from '../core/day';
import { ransomPrice } from '../core/ransom';
import { es } from '../i18n/es';
import { money } from '../i18n/money';
import { copyText, removeTextBox } from '../platform/clipboard';
import { isInside } from '../ui/coords';
import { resultButtons } from '../ui/day/panelLayout';
import { button, inkText, signText } from '../ui/day/panelParts';
import { drawBar, drawCoin, drawPansin, drawSpeech, drawToiletPaper } from '../ui/day/paperArt';
import { PANSIN_AT, resultRows, SHEET, VERDICT } from '../ui/day/resultsLayout';
import { verdict } from '../ui/day/dayText';
import type { InputManager } from '../ui/InputManager';
import { followSafeZone } from '../ui/safeZone';

export interface ResultsData {
  day: number;
  summary: DaySummary;
  /** Si se tiene la pista de los enanos, sea de hoy o de otro día. */
  clue: boolean;
  bossName: string;
  /** La boca de Pansin mientras da su veredicto. */
  mouth(): Mouth | null;
  /** Resumen copiable; solo en desarrollo. */
  report?: string;
  /** false mientras no se atiende a los toques. */
  canPress(): boolean;
  onRepeat(): void;
  onNext(): void;
}

/** El del final triste le sirve igual para lamentar un mal día. */
const SAD = 'final_pansin_llora';
/** Aplaude: las manos separadas y juntas. `head`: dónde tiene la cabeza cada dibujo, para que no baile. */
const CLAP = {
  poses: [
    { key: 'final_pansin_aplaude_1', head: 0.51 },
    { key: 'final_pansin_aplaude_2', head: 0.535 },
  ],
  everyMs: 150,
};

/** La evaluación de Pansin al cerrar el día. */
export class ResultsScene extends Phaser.Scene {
  constructor() {
    super('results');
  }

  create(data: ResultsData): void {
    followSafeZone(this);
    const { day, summary, report, clue } = data;
    const passed = summary.outcome === 'passed';
    const back = this.add.graphics();
    back
      .fillStyle(COLORS.outline, 0.45)
      .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    drawToiletPaper(back, SHEET);

    // De arriba abajo, de lo que más importa a lo que menos.
    const { x, y, width, height } = SHEET;
    const middle = x + width / 2;
    const [left, right] = [x + 26, x + width - 26];
    signText(
      this,
      middle,
      y + 46,
      `${es.day.title(day)} · ${passed ? es.day.passed : es.day.failed}`,
      34,
    );
    this.drawStars(summary.stars, middle, y + 96);
    const earned = signText(this, middle - 8, y + 152, money(summary.earned), 44);
    drawCoin(back, earned.x - earned.width / 2 - 24, earned.y, 16);
    inkText(
      this,
      earned.x + earned.width / 2 + 10,
      earned.y + 6,
      es.day.ofGoal(summary.goal),
      19,
    ).setOrigin(0, 0.5);

    const rows = resultRows(summary, data.bossName);
    const line = (label: string, value: string, from: number, at: number, wide: number) => {
      inkText(this, from, at, label, 16).setOrigin(0, 0.5);
      signText(this, from + wide, at, value, 19).setOrigin(1, 0.5);
      back.lineStyle(1.5, COLORS.ink, 0.2).lineBetween(from, at + 12, from + wide, at + 12);
    };
    const [people, cash] = [rows.filter((row) => !row.money), rows.filter((row) => row.money)];
    const gap = 16;
    const column = (width - 52 - gap * (people.length - 1)) / people.length;
    people.forEach(({ label, value }, i) => {
      line(label, value, left + i * (column + gap), y + 196, column);
    });
    cash.forEach(({ label, value }, i) => line(label, value, left, y + 222 + i * 25, width - 52));

    const price = ransomPrice(clue);
    const foot = y + height - 40;
    inkText(this, left, foot, es.day.ransomLabel, 17).setOrigin(0, 0.5);
    signText(this, right, foot, `${money(summary.potEnd)} / ${money(price)}`, 19).setOrigin(1, 0.5);
    drawBar(back, { x: left, y: foot + 14, width: width - 52, height: 17 }, summary.potEnd / price);

    const pansin = drawPansin(this, PANSIN_AT, passed ? CLAP.poses[0]!.key : SAD, () =>
      data.mouth(),
    );
    if (passed) this.applaud(pansin, summary.stars === 3 ? 24 : 10);
    drawSpeech(this, VERDICT.rect, VERDICT.tail, verdict(summary), 20);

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

  /** Palmada a palmada, con un botecito en cada una. Con las tres estrellas, el doble de rato. */
  private applaud(pansin: Phaser.GameObjects.Image, claps: number): void {
    const pose = (index: number) => {
      const { key, head } = CLAP.poses[index]!;
      pansin
        .setTexture(key)
        .setOrigin(head, 1)
        .setY(PANSIN_AT.y - index * 5);
    };
    let beat = 0;
    pose(0);
    this.time.addEvent({
      delay: CLAP.everyMs,
      repeat: claps * 2 - 1,
      callback: () => pose(++beat % 2),
    });
  }

  private drawStars(stars: number, middle: number, y: number): void {
    const g = this.add.graphics();
    for (let i = 0; i < 3; i++) {
      const x = middle + (i - 1) * 58;
      const big = i === 1 ? 1.2 : 1;
      const points = Array.from({ length: 10 }, (_, k) => {
        const angle = (k / 10) * Math.PI * 2 - Math.PI / 2;
        const radius = (k % 2 ? 10 : 23) * big;
        return new Phaser.Math.Vector2(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
      });
      g.fillStyle(i < stars ? COLORS.timer : 0xeadfc8).fillPoints(points, true);
      g.lineStyle(3, COLORS.ink).strokePoints(points, true, true);
    }
  }
}
