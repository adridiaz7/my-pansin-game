import * as Phaser from 'phaser';
import type { GameAudio } from '../audio/gameAudio';
import { MOMENTS } from '../audio/moments';
import type { Mouth } from '../audio/talk';
import {
  COLORS,
  GAME_HEIGHT,
  GAME_WIDTH,
  MAX_GAME_WIDTH,
  RENDER_SCALE,
  STORY_DAYS,
} from '../config';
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

/**
 * Lo que hace Pansin según el día, en dos dibujos que se turnan: aplaude, o llora y se suena los mocos. `head`: dónde
 * tiene la cabeza cada uno, para que no baile al cambiar.
 */
const CLAP = {
  poses: [
    { key: 'final_pansin_aplaude_1', head: 0.51 },
    { key: 'final_pansin_aplaude_2', head: 0.535 },
  ],
  everyMs: 150,
};
const SOB = {
  poses: [
    { key: 'final_pansin_solloza_1', head: 0.5 },
    { key: 'final_pansin_solloza_2', head: 0.5 },
  ],
  /** Lo que llora y lo que se suena. */
  lastsMs: [2300, 1100] as const,
  /** Un hipido: sube los hombros de golpe y los suelta. */
  hiccupMs: 420,
};
/** Las lágrimas: de dónde salen, a cada lado de la nariz y desde sus pies, y cómo caen. */
const TEARS = { x: 19, y: -243, everyMs: 260, fallMs: 700, drop: 120, out: 46, color: 0x9fd4ee };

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

    const pansin = drawPansin(this, PANSIN_AT, (passed ? CLAP : SOB).poses[0]!.key, () =>
      data.mouth(),
    );
    if (!passed) this.sob(pansin);
    else this.applaud(pansin, summary.stars === 3 ? 24 : 10);
    drawSpeech(this, VERDICT.rect, VERDICT.tail, verdict(summary), 20);

    const buttons = resultButtons(report !== undefined);
    button(this, buttons.repeat, es.day.repeat, false);
    button(this, buttons.next, day === STORY_DAYS ? es.day.toEnding : es.day.next);
    const copy = buttons.copy && button(this, buttons.copy, es.day.copy, false);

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
        // Se hunde un momento. Los otros dos cambian de pantalla en el acto.
        this.tweens.add({ targets: [copy!.back, copy!.text], y: '+=4', duration: 70, yoyo: true });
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

  /** Llora a hipidos, con las lágrimas saltando en arco, y de vez en cuando se suena. */
  private sob(pansin: Phaser.GameObjects.Image): void {
    const tears = this.add.graphics();
    const [cry, blow] = SOB.lastsMs;
    const { x, y, everyMs, fallMs, drop, out, color } = TEARS;
    const since = this.time.now;
    const draw = () => {
      const ms = this.time.now - since;
      const at = ms % (cry + blow);
      const crying = at < cry;
      const { key, head } = SOB.poses[crying ? 0 : 1]!;
      const beat = Math.abs(Math.sin((at / SOB.hiccupMs) * Math.PI));
      pansin
        .setTexture(key)
        .setOrigin(head, 1)
        .setScale((1 - 0.012 * beat) / RENDER_SCALE, (1 + 0.02 * beat) / RENDER_SCALE);
      tears.clear();
      for (let i = 0; i * everyMs <= fallMs; i++) {
        const age = (at % everyMs) + i * everyMs;
        // Las que ya volaban siguen cayendo aunque deje de llorar.
        const born = at - age;
        if (born < 0 || born > cry || age > fallMs) continue;
        const t = age / fallMs;
        const side = Math.floor(born / everyMs) % 2 ? 1 : -1;
        const tx = pansin.x + side * (x + out * t);
        const ty = pansin.y + y + drop * t * t - 22 * Math.sin(t * Math.PI);
        tears.fillStyle(COLORS.ink).fillCircle(tx, ty, 7.5);
        tears.fillStyle(color).fillCircle(tx, ty, 5);
      }
    };
    draw();
    this.events.on(Phaser.Scenes.Events.UPDATE, draw);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.UPDATE, draw);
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
