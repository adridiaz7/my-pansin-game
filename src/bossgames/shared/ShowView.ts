/**
 * Lo que se ve del intermedio y del bis, igual para todos los jefes: el jefe en grande con su bocadillo,
 * el «¡Otra!» y la cuenta del extra. Los textos y el dibujo de lo que viene se los da cada juego.
 */
import * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import type { BossId } from '../../core/bosses';
import { BOSS_ART } from '../../ui/boss/bosses';
import { BOSS_SCALE, BOSS_SEAT, bossSway, posed } from '../../ui/boss/BossView';
import { drawBox, inkText } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import type { Show } from './show';

export interface ShowTexts {
  /** La gran carcajada (o lo que sea su gag). */
  gag: string;
  /** Qué toca hacer en el final. */
  next: string;
  skip: string;
  encore: string;
  prize: (max: number) => string;
  counter: (extra: number, max: number) => string;
  full: string;
}

/** El jefe, a la derecha, como en su entrada. */
const BIG_X = 748;
const SPEECH = { x: 66, y: 190, width: 500, height: 150 };
const NEXT = { x: 66, y: 372, width: 500, height: 136 };
/** La cuenta del extra, arriba de la mesa. */
const COUNTER = { x: 620, y: 172 };
const BAR = { width: 300, height: 16 };

const GOLD = '#e0c060';

export class ShowView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly shade: Phaser.GameObjects.Graphics;
  private readonly rays: Phaser.GameObjects.Graphics;
  private readonly boss: Phaser.GameObjects.Image;
  private readonly gag: Phaser.GameObjects.Text;
  private readonly speech: Phaser.GameObjects.Container;
  private readonly line: Phaser.GameObjects.Text;
  private readonly next: Phaser.GameObjects.Container;
  private readonly skip: Phaser.GameObjects.Text;
  private readonly shout: Phaser.GameObjects.Text;
  private readonly prize: Phaser.GameObjects.Text;
  private readonly counter: Phaser.GameObjects.Container;
  private readonly total: Phaser.GameObjects.Text;
  private readonly seconds: Phaser.GameObjects.Text;
  private readonly bar: Phaser.GameObjects.Graphics;
  private timeMs = 0;
  private shakeMs = 0;
  private popMs = 0;
  private extra = 0;
  private startMs = 0;
  private stage: Show['stage'] = 'fight';

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
    private readonly id: BossId,
    private readonly texts: ShowTexts,
    private readonly show: Show,
    /** El dibujo que acompaña a «qué toca ahora», centrado en (0, 0) y de unos 100×100. */
    art?: Phaser.GameObjects.Container,
  ) {
    const graphics = () => scene.add.graphics();
    const sticker = (x: number, y: number, size: number, color = GOLD, text = '') =>
      addText(scene, x, y, text, {
        fontFamily: 'monospace',
        fontStyle: 'bold',
        fontSize: `${size}px`,
        color,
        align: 'center',
      })
        .setStroke('#1e130f', size > 30 ? 10 : 6)
        .setOrigin(0.5);

    this.shade = graphics()
      .fillStyle(COLORS.ink, 0.92)
      .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    this.rays = graphics();
    this.boss = scene.add
      .image(BIG_X, BOSS_SEAT.y, BOSS_ART[id].quirk)
      .setOrigin(0.5, 1)
      .setScale(BOSS_SCALE);
    this.gag = sticker(SPEECH.x + SPEECH.width / 2, 128, 46, GOLD, texts.gag);

    const bubble = graphics();
    const tail = { x: SPEECH.x + SPEECH.width, y: SPEECH.y + 58 };
    bubble
      .fillStyle(COLORS.ink)
      .fillTriangle(tail.x - 6, tail.y - 18, tail.x + 40, tail.y + 6, tail.x - 6, tail.y + 24);
    drawBox(bubble, SPEECH, COLORS.bubble, 24);
    bubble
      .fillStyle(COLORS.bubble)
      .fillTriangle(tail.x - 6, tail.y - 11, tail.x + 28, tail.y + 5, tail.x - 6, tail.y + 17);
    this.line = inkText(
      scene,
      SPEECH.x + SPEECH.width / 2,
      SPEECH.y + SPEECH.height / 2,
      '',
      26,
      SPEECH.width - 50,
    );
    this.speech = scene.add.container(0, 0, [bubble, this.line]);

    const card = graphics();
    drawBox(card, NEXT, COLORS.timer, 14);
    const textWidth = NEXT.width - (art ? 160 : 40);
    const textX = NEXT.x + 20 + textWidth / 2;
    this.next = scene.add.container(0, 0, [
      card,
      inkText(scene, textX, NEXT.y + NEXT.height / 2, texts.next, 22, textWidth),
    ]);
    if (art) {
      this.next.add(art.setPosition(NEXT.x + NEXT.width - 75, NEXT.y + NEXT.height / 2));
    }
    this.skip = sticker(SPEECH.x + SPEECH.width / 2, 524, 18, '#f7dcc0', texts.skip);

    this.shout = sticker(316, 230, 96, GOLD, texts.encore);
    const max = show.rules.encore.maxCoins;
    this.prize = sticker(316, 380, 28, '#f7dcc0', texts.prize(max)).setWordWrapWidth(560);

    const board = graphics();
    drawBox(board, { x: -170, y: -34, width: 340, height: 78 }, COLORS.bubble, 14);
    this.total = inkText(scene, 0, -12, '', 28);
    this.bar = graphics();
    this.seconds = inkText(scene, BAR.width / 2 - 4, 22, '', 18);
    this.counter = scene.add.container(COUNTER.x, COUNTER.y, [
      board,
      this.total,
      this.bar,
      this.seconds,
    ]);

    this.root = scene.add
      .container(0, 0, [
        this.shade,
        this.rays,
        this.boss,
        this.gag,
        this.speech,
        this.next,
        this.skip,
        this.shout,
        this.prize,
        this.counter,
      ])
      .setDepth(depth)
      .setVisible(false);
  }

  /** La frase del intermedio. */
  say(line: string): void {
    this.line.setText(line);
  }

  update(dtMs: number, leftMs: number): void {
    const { show } = this;
    const paused = show.stage === 'intermission' || show.stage === 'announce';
    // Solo tiembla el intermedio: ni la pelea ni el bis heredan la sacudida.
    if (show.stage !== this.stage) this.scene.cameras.main.shakeEffect.reset();
    this.stage = show.stage;
    this.timeMs += dtMs;
    const { stage, stageMs, rules } = show;
    this.root.setVisible(paused || stage === 'encore');
    if (!this.root.visible) return;

    for (const object of [this.shade, this.boss]) object.setVisible(paused);
    for (const object of [this.gag, this.speech, this.next]) {
      object.setVisible(stage === 'intermission');
    }
    for (const object of [this.rays, this.shout, this.prize]) {
      object.setVisible(stage === 'announce');
    }
    this.counter.setVisible(stage === 'encore');
    this.skip.setVisible(show.skippable).setAlpha(0.8 + 0.2 * Math.sin(this.timeMs / 160));

    if (paused) this.drawBoss(dtMs, stageMs, stage);
    else this.drawCounter(dtMs, show.extra, rules.encore.maxCoins, leftMs);
  }

  private drawBoss(dtMs: number, stageMs: number, stage: Show['stage']): void {
    const enter = Math.min(1, stageMs / 250);
    // En el «¡Otra!», primero se deja ver lo que se acaba de ganar.
    this.root.setAlpha(stage === 'announce' ? Math.min(1, stageMs / 400) : 1);
    // Se ríe: sube y baja a golpes, y con él la pantalla. En el anuncio del bis, no.
    const laugh = stage === 'intermission' ? Math.abs(Math.sin(this.timeMs / 75)) : 0;
    posed(this.boss, BOSS_ART[this.id], 'speech', BIG_X + (1 - enter) * 340).setY(
      BOSS_SEAT.y + bossSway(this.timeMs) + laugh * 9,
    );
    if (stage === 'intermission') {
      this.shakeMs -= dtMs;
      if (this.shakeMs <= 0) {
        this.shakeMs = 1_100;
        this.scene.cameras.main.shake(550, 0.012);
      }
    }
    this.gag.setScale(1 + 0.14 * laugh).setRotation(Math.sin(this.timeMs / 130) * 0.05);

    if (stage === 'announce') {
      this.shout
        // Entra de golpe y se queda quieto: debajo hay algo que leer.
        .setScale(0.5 + 0.5 * enter);
      this.drawRays(this.shout.x, this.shout.y);
    }
  }

  private drawRays(x: number, y: number): void {
    const g = this.rays.clear().fillStyle(COLORS.coin, 0.35);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + this.timeMs / 1_400;
      const at = (offset: number) => ({
        x: x + Math.cos(angle + offset) * 230,
        y: y + Math.sin(angle + offset) * 230,
      });
      const [a, b] = [at(-0.12), at(0.12)];
      g.fillTriangle(x, y, a.x, a.y, b.x, b.y);
    }
  }

  private drawCounter(dtMs: number, extra: number, max: number, leftMs: number): void {
    this.root.setAlpha(1);
    this.popMs = Math.max(0, this.popMs - dtMs);
    if (extra !== this.extra) {
      this.extra = extra;
      this.popMs = 220;
    }
    this.total
      .setText(extra >= max ? this.texts.full : this.texts.counter(extra, max))
      .setScale(1 + 0.25 * (this.popMs / 220));

    // El reloj del bis: la barra se vacía desde donde empezó.
    this.startMs = Math.max(this.startMs, leftMs);
    const part = leftMs / this.startMs;
    const width = BAR.width - 50;
    const left = -BAR.width / 2;
    this.bar.clear().fillStyle(COLORS.ink).fillRoundedRect(left, 14, width, BAR.height, 6);
    this.bar
      .fillStyle(leftMs <= 3_000 ? COLORS.timerLow : COLORS.timer)
      .fillRect(left + 3, 17, (width - 6) * part, BAR.height - 6);
    this.seconds.setText(`${Math.ceil(leftMs / 1000)} s`);
  }
}
