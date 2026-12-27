/** Pinta «Tacha la frase». No decide nada: enseña lo que dice `Writer`. */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { createRng } from '../../core/rng';
import { es } from '../../i18n/es';
import type { Point, Rect } from '../../ui/coords';
import { drawBox, INK_TEXT } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import {
  ACORN_TOP,
  addPiece,
  addQuill,
  addThief,
  addThing,
  type Thief,
  LAYER_Y,
  type Piece,
  type Thing,
} from './art';
import { ACORN, ENDING, LINE_Y, PAGE, thiefAt, wordBoxes } from './layout';
import { WRITER, type Line, type Writer } from './logic';
import { SHOUT } from '../../ui/fonts';

const PAPER = 0xf4ead8;
const RULE = 0xd6c6ab;
const RED = '#b0321f';
const FONT_SIZE = 34;
const FIN_SIZE = 58;
const POP_MS = 300;
/** En qué punto del final acaba de escribirse el «Fin». */
const FIN_AT = (3 * WRITER.finale.letterMs) / (3 * WRITER.finale.letterMs + WRITER.finale.dotMs);
/** Su manuscrito: todas las letras del mismo ancho, que es como se calcula dónde cae cada palabra. */
const TYPEWRITER = { fontFamily: 'monospace', fontStyle: 'bold' };
const SHOUT_MS = 800;
const FALL_MS = 380;
const SPLASH_MS = 700;
const FLEE_MS = 600;
/** El libro se cierra de golpe, se queda así un momento y vuelve a abrirse para ver la bellota. */
const SLAM = { shutMs: 180, holdMs: 750, openMs: 300 };
const BOOK = { x: PAGE.x - 16, y: PAGE.y - 14, width: PAGE.width + 32, height: 378 };

interface Drop extends Point {
  vx: number;
  vy: number;
  size: number;
  ageMs: number;
}

export class WriterView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly front: Phaser.GameObjects.Container;
  private readonly page: Phaser.GameObjects.Graphics;
  private readonly words: Phaser.GameObjects.Text[];
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly trail: Phaser.GameObjects.Graphics;
  private readonly quill: Phaser.GameObjects.Image;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly pieces: Piece[];
  private readonly count: Phaser.GameObjects.Text;
  private readonly rays: Phaser.GameObjects.Graphics;
  private readonly shadow: Phaser.GameObjects.Graphics;
  private readonly thing: Phaser.GameObjects.Container;
  private readonly thingArt: Thing;
  private readonly thingName: Phaser.GameObjects.Text;
  private readonly thief: Phaser.GameObjects.Container;
  private readonly thiefArt: Thief;
  private readonly thiefName: Phaser.GameObjects.Text;
  private readonly loot: Phaser.GameObjects.Graphics;
  private readonly ink: Phaser.GameObjects.Graphics;
  private readonly finText: Phaser.GameObjects.Text;
  private readonly slot: Phaser.GameObjects.Graphics;
  private readonly scrap: Phaser.GameObjects.Container;
  private readonly book: Phaser.GameObjects.Graphics;
  private readonly shoutText: Phaser.GameObjects.Text;
  /** Solo adorna: su azar no cambia la partida. */
  private readonly rng = createRng('salpicaduras');
  private readonly charWidth: number;
  private line: Line | null = null;
  private boxes: Rect[] = [];
  private struck: { word: number; good: boolean } | undefined;
  private drops: Drop[] = [];
  private path: Point[] = [];
  private pathMs = 0;
  private popMs: number[];
  private shown: number;
  private timeMs = 0;
  private shoutMs = 0;
  private shakeMs = 0;
  private fallMs: number | undefined;
  private flee: { from: Point; to: Point; ms: number; robbed: boolean } | undefined;
  private slamMs: number | undefined;
  private scrapAt: Point | undefined;
  private twisted = false;

  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly game: Writer,
  ) {
    const graphics = () => scene.add.graphics();
    const big = (size: number, color = INK_TEXT) =>
      addText(scene, 0, 0, '', {
        ...TYPEWRITER,
        fontSize: `${size}px`,
        color,
      });
    const sticker = (size: number, color = '#f7dcc0') =>
      big(size, color)
        .setFontFamily(SHOUT.fontFamily)
        .setFontStyle(SHOUT.fontStyle)
        .setStroke(INK_TEXT, size > 30 ? 10 : 6)
        .setOrigin(0.5);

    this.page = graphics();
    drawPage(this.page);
    this.words = Array.from({ length: 5 }, () => big(FONT_SIZE).setOrigin(0, 0.5));
    this.charWidth = this.words[0]!.setText('a'.repeat(10)).width / 10;
    this.words[0]!.setText('');
    this.marks = graphics();
    this.quill = addQuill(scene);
    this.hint = sticker(17).setPosition(PAGE.x + PAGE.width / 2, PAGE.y + PAGE.height + 16);
    this.rays = graphics();
    this.pieces = LAYER_Y.map((_, i) => addPiece(scene, i));
    this.popMs = LAYER_Y.map(() => 0);
    this.shown = game.pieces;
    this.shadow = graphics();
    this.count = sticker(34).setPosition(430, 470);
    this.finText = big(FIN_SIZE).setOrigin(1, 0.5);
    this.finText.setPosition(ENDING.target.x - 34, ENDING.fin.y);
    this.slot = graphics();

    this.root = scene.add
      .container(0, 0, [
        this.page,
        this.hint,
        this.rays,
        ...this.pieces.map(({ ghost }) => ghost),
        ...this.pieces.map(({ full }) => full),
        this.shadow,
        this.count,
        ...this.words,
        this.finText,
        this.slot,
        this.marks,
        this.quill,
      ])
      .setDepth(depth);

    this.thingArt = addThing(scene);
    this.thingName = sticker(24);
    this.thing = scene.add.container(0, 0, [this.thingArt.root, this.thingName]);
    this.thiefArt = addThief(scene);
    this.thiefName = sticker(17).setPosition(0, 60);
    this.loot = graphics();
    this.loot.fillStyle(COLORS.ink).fillRoundedRect(-48, -30, 34, 30, 6);
    this.loot.fillStyle(0xe09a30).fillRoundedRect(-45, -27, 28, 24, 4);
    this.thief = scene.add.container(0, 0, [this.thiefArt.image, this.loot, this.thiefName]);
    const paper = graphics();
    drawBox(paper, { x: -62, y: -40, width: 124, height: 80 }, PAPER, 8);
    const al = big(FIN_SIZE).setText(es.boss.escritor.ending).setOrigin(0.5);
    this.scrap = scene.add.container(0, 0, [paper, al]);
    this.book = graphics();
    this.trail = graphics();
    this.ink = graphics();
    this.shoutText = sticker(44, '#e0c060');
    this.front = scene.add
      .container(0, 0, [
        this.thing,
        this.thief,
        this.book,
        this.scrap,
        this.trail,
        this.ink,
        this.shoutText,
      ])
      // Por delante del escritor, que también está en la mesa.
      .setDepth(depth + 4);
    this.thing.setVisible(false);
    this.thief.setVisible(false);
    this.setVisible(false);
  }

  setVisible(visible: boolean): void {
    this.root.setVisible(visible);
    this.front.setVisible(visible);
  }

  /** Las zonas de las palabras de esa frase: se miden con la letra con la que se pintan. */
  boxesOf(line: Line): readonly Rect[] {
    if (line !== this.line) this.write(line);
    return this.boxes;
  }

  private write(line: Line): void {
    this.line = line;
    this.struck = undefined;
    this.fallMs = undefined;
    this.thing.setVisible(false);
    this.boxes = wordBoxes(
      line.words.map(({ text }) => text.length * this.charWidth),
      this.charWidth,
    );
    if (!line.tinted && !this.twisted) {
      this.twisted = true;
      this.shout(es.boss.escritor.twist, { x: ACORN.x, y: 300 });
    }
  }

  /** La tinta salpica y la palabra queda tachada. */
  strike(word: number, good: boolean): void {
    const box = this.boxes[word]!;
    this.struck = { word, good };
    for (let i = 0; i < 14; i++) {
      this.drops.push({
        x: box.x + this.rng.next() * box.width,
        y: LINE_Y,
        vx: (this.rng.next() - 0.5) * 0.4,
        vy: -0.1 - this.rng.next() * 0.3,
        size: 2 + this.rng.next() * 6,
        ageMs: 0,
      });
    }
    const at = { x: box.x + box.width / 2, y: LINE_Y + 62 };
    this.shout(good ? es.boss.escritor.saved : es.boss.escritor.wrong, at);
    if (!good) this.shakeMs = 320;
  }

  fell(word: string): void {
    this.thingName.setText(word.toUpperCase()).setY(this.thingArt.show(word));
    this.fallMs = 0;
  }

  thiefOut(word: string): void {
    this.thiefArt.show(word);
    this.thiefName.setText(word);
    this.flee = undefined;
  }

  /** Atrapado, sale volando; si ha robado, se larga con su trozo. */
  thiefGone(from: Point, robbed: boolean): void {
    this.flee = {
      from,
      to: robbed ? { x: 1040, y: from.y } : { x: from.x + 160, y: 40 },
      ms: 0,
      robbed,
    };
    if (robbed) this.shout(es.boss.escritor.stolen, { x: from.x, y: from.y - 60 });
    else this.shout(es.boss.escritor.caught, from);
  }

  slam(): void {
    this.slamMs = 0;
    this.shakeMs = 500;
    this.shout(es.boss.escritor.slam, { x: ACORN.x, y: 320 });
  }

  completed(): void {
    this.shout(es.boss.escritor.final, { x: ACORN.x, y: 280 });
  }

  /** El trozo de papel, mientras se arrastra; sin punto, vuelve a su sitio. */
  drag(at: Point | undefined): void {
    this.scrapAt = at;
  }

  /** El rastro del dedo, en tinta. */
  drawTrail(at: Point, start = false): void {
    if (start) this.path = [];
    this.path.push(at);
    if (this.path.length > 24) this.path.shift();
    this.pathMs = 220;
  }

  shout(text: string, at: Point): void {
    this.shoutText.setText(text).setPosition(at.x, at.y);
    this.shoutMs = SHOUT_MS;
  }

  update(dtMs: number, playing: boolean): void {
    const { game } = this;
    this.timeMs += dtMs;
    this.shakeMs = Math.max(0, this.shakeMs - dtMs);
    this.root.setX(this.shakeMs > 0 ? Math.sin(this.timeMs / 14) * 6 : 0);
    if (game.line && game.line !== this.line) this.write(game.line);
    this.drawLine(playing);
    this.drawFinale(playing);
    this.drawAcorn(dtMs);
    this.drawShadow(playing);
    this.drawFall(dtMs);
    this.drawThief(dtMs);
    this.drawBook(dtMs);
    this.drawInk(dtMs);

    this.shoutMs = Math.max(0, this.shoutMs - dtMs);
    const { phase } = game;
    this.hint
      // Un grito ocupa su sitio: mientras dura, se quita.
      .setVisible(playing && phase !== 'ended' && this.shoutMs === 0)
      .setText(es.boss.escritor.hints[phase === 'ended' ? 'finale' : phase]);
    const shown = 1 - this.shoutMs / SHOUT_MS;
    this.shoutText
      .setVisible(this.shoutMs > 0)
      .setScale(shown < 0.15 ? 1.7 - shown * 4.6 : 1)
      .setAlpha(Math.min(1, (this.shoutMs / SHOUT_MS) * 4))
      .setRotation(-0.07);
  }

  private drawLine(playing: boolean): void {
    const { game, line } = this;
    const marks = this.marks.clear();
    const written = game.written;
    const inPlay = game.line !== null;
    for (const [i, text] of this.words.entries()) {
      const word = line?.words[i];
      // En el final la página queda para el «Fin».
      text.setVisible(!!word && game.phase !== 'finale' && !this.finText.text);
      if (!word || !inPlay) continue;
      const red = line!.tinted && i === line!.target && line!.kind !== 'harmless';
      text
        .setText(word.text.slice(0, Math.max(0, written - word.start)))
        .setPosition(this.boxes[i]!.x, LINE_Y)
        .setColor(red ? RED : INK_TEXT)
        // Perdida: la tinta se apaga.
        .setAlpha(game.doomed && i !== this.struck?.word ? 0.6 : 1);
    }
    this.quill.setVisible(false);
    if (!line || game.phase === 'finale' || this.finText.text) return;

    if (this.struck) {
      const { x, width } = this.boxes[this.struck.word]!;
      const zigzag = [0, 1, 2, 3, 4].map(
        (i) => new Phaser.Math.Vector2(x - 6 + ((width + 12) * i) / 4, LINE_Y + (i % 2 ? -5 : 5)),
      );
      marks.lineStyle(9, this.struck.good ? COLORS.ink : COLORS.button).strokePoints(zigzag);
    }
    if (!inPlay) return;
    const last = this.boxes.at(-1)!;
    const period = { x: last.x + last.width + 8, y: LINE_Y + 11 };
    if (game.outcome !== null || game.thief) {
      marks.fillStyle(COLORS.ink).fillCircle(period.x, period.y, 5);
      return;
    }
    if (!playing) return;
    if (!game.fullyWritten) {
      const word = [...line.words].reverse().find(({ start }) => written >= start)!;
      const box = this.boxes[line.words.indexOf(word)]!;
      const x = box.x + Math.min(written - word.start, word.text.length) * this.charWidth;
      this.quill.setVisible(true).setPosition(x, LINE_Y + 12 + Math.sin(this.timeMs / 45) * 4);
      return;
    }
    // La pluma se levanta sobre el punto y baja: el margen se ve.
    const { dot } = game;
    this.quill.setVisible(true).setPosition(period.x, period.y - (1 - dot) * 30);
    marks.lineStyle(5, COLORS.ink).strokeCircle(period.x, period.y, 4 + (1 - dot) * 18);
    marks.lineStyle(2, COLORS.button).strokeCircle(period.x, period.y, 4 + (1 - dot) * 18);
  }

  private drawFinale(playing: boolean): void {
    const { game } = this;
    const { finale, phase, result } = game;
    const done = phase === 'ended' && result!.completed;
    this.slot.clear();
    if (finale) this.finText.setText(es.boss.escritor.fin.slice(0, finale.written));
    if (done) this.finText.setText(es.boss.escritor.fin);
    this.scrap.setVisible(!!finale || done);
    if (done) {
      this.scrap.setPosition(ENDING.target.x, LINE_Y).setScale(1);
      // Ya no es un papel suelto: es parte de la palabra.
      (this.scrap.list[0] as Phaser.GameObjects.Graphics).setVisible(false);
      (this.scrap.list[1] as Phaser.GameObjects.Text).setText('al.').setX(8);
      this.drawRays();
      return;
    }
    if (!finale) return;
    const at = this.scrapAt ?? {
      x: ENDING.scrap.x,
      y: ENDING.scrap.y + Math.sin(this.timeMs / 180) * 6,
    };
    this.scrap
      .setPosition(at.x, at.y)
      .setScale(this.scrapAt ? 0.9 : 1 + 0.05 * Math.sin(this.timeMs / 120));
    if (!playing) return;
    // El hueco donde va, latiendo.
    const { x, y } = ENDING.target;
    const grow = Math.sin(this.timeMs / 140) * 3;
    this.slot.lineStyle(4, COLORS.button, 0.8);
    this.slot.strokeRoundedRect(x - 32 - grow, y - 36 - grow, 80 + grow * 2, 72 + grow * 2, 8);
    if (finale.written < es.boss.escritor.fin.length) {
      this.quill.setVisible(true).setPosition(this.finText.x, LINE_Y + 20);
      return;
    }
    const start = FIN_AT;
    const left = Math.max(0, (1 - finale.progress) / (1 - start));
    const period = { x: this.finText.x + 9, y: LINE_Y + 18 };
    this.quill.setVisible(true).setPosition(period.x, period.y - left * 34);
    this.slot.lineStyle(5, COLORS.ink).strokeCircle(period.x, period.y, 4 + left * 24);
  }

  private drawAcorn(dtMs: number): void {
    const { pieces } = this.game;
    for (let i = this.shown; i < pieces; i++) this.popMs[i] = POP_MS;
    this.shown = pieces;
    for (const [i, { full, ghost }] of this.pieces.entries()) {
      this.popMs[i] = Math.max(0, this.popMs[i]! - dtMs);
      const bounce = Math.sin((this.popMs[i]! / POP_MS) * Math.PI);
      ghost.setVisible(i >= pieces);
      full
        .setVisible(i < pieces)
        .setY(LAYER_Y[i]! - bounce * 16)
        .setScale(1 + 0.18 * bounce, 1 - 0.08 * bounce);
    }
    this.count.setText(`${pieces}/${this.game.total}`);
  }

  /** En la fase 1 se ve la sombra de lo que va a caer. Luego no: diría qué frase es una amenaza. */
  private drawShadow(playing: boolean): void {
    const { game } = this;
    const g = this.shadow.clear();
    const { line } = game;
    if (!playing || !line?.tinted || game.outcome !== null) return;
    const size = Math.min(1, (game.written / line.words.at(-1)!.end) * 0.5 + game.dot * 0.5);
    g.fillStyle(COLORS.ink, 0.25 + 0.25 * size);
    g.fillEllipse(ACORN.x, ACORN_TOP + 4, 40 + 190 * size, 8 + 22 * size);
  }

  private drawFall(dtMs: number): void {
    if (this.fallMs === undefined) return;
    this.fallMs += dtMs;
    const fall = Math.min(1, this.fallMs / FALL_MS);
    const squash = fall === 1 ? Math.max(0, 1 - (this.fallMs - FALL_MS) / 200) : 0;
    this.thing
      .setVisible(this.fallMs < FALL_MS + 520)
      .setPosition(ACORN.x, -80 + (ACORN_TOP + 90) * fall * fall)
      .setScale(1 + 0.25 * squash, 1 - 0.3 * squash)
      .setAlpha(Math.min(1, (FALL_MS + 520 - this.fallMs) / 200));
    if (this.fallMs - dtMs < FALL_MS && fall === 1) this.shakeMs = 320;
  }

  private drawThief(dtMs: number): void {
    const { thief } = this.game;
    this.loot.setVisible(!!this.flee?.robbed);
    if (thief) {
      const at = thiefAt(thief.progress);
      this.thief
        .setVisible(true)
        .setPosition(at.x, at.y)
        .setRotation(Math.sin(this.timeMs / 70) * 0.14)
        // Sale de la página creciendo.
        .setScale(Math.min(1, 0.3 + thief.progress * 6));
      return;
    }
    if (!this.flee) {
      this.thief.setVisible(false);
      return;
    }
    const { from, to, robbed } = this.flee;
    this.flee.ms += dtMs;
    const t = this.flee.ms / FLEE_MS;
    this.thief
      .setVisible(t < 1)
      .setPosition(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t)
      .setRotation(robbed ? 0.2 : t * 14);
    if (t >= 1) this.flee = undefined;
  }

  /** Dos tapas que se juntan en el lomo. */
  private drawBook(dtMs: number): void {
    const g = this.book.clear();
    if (this.slamMs === undefined) return;
    this.slamMs += dtMs;
    const { shutMs, holdMs, openMs } = SLAM;
    const closed = Math.min(
      1,
      this.slamMs / shutMs,
      Math.max(0, (shutMs + holdMs + openMs - this.slamMs) / openMs),
    );
    if (closed <= 0) return;
    const { x, y, width, height } = BOOK;
    const half = (width / 2) * closed;
    for (const left of [x, x + width - half]) {
      g.fillStyle(COLORS.ink).fillRect(left - 4, y - 4, half + 8, height + 8);
      g.fillStyle(COLORS.buttonPressed).fillRect(left, y, half, height);
      g.lineStyle(4, COLORS.counterEdge).strokeRect(
        left + 8,
        y + 10,
        Math.max(0, half - 16),
        height - 20,
      );
    }
  }

  private drawInk(dtMs: number): void {
    const ink = this.ink.clear().fillStyle(COLORS.ink);
    for (const drop of this.drops) {
      drop.ageMs += dtMs;
      drop.vy += 0.0012 * dtMs;
      drop.x += drop.vx * dtMs;
      drop.y += drop.vy * dtMs;
      ink.fillCircle(drop.x, drop.y, drop.size * (1 - drop.ageMs / SPLASH_MS));
    }
    this.drops = this.drops.filter(({ ageMs }) => ageMs < SPLASH_MS);

    this.pathMs = Math.max(0, this.pathMs - dtMs);
    const trail = this.trail.clear();
    if (this.pathMs === 0 || this.path.length < 2) return;
    trail.lineStyle(6, COLORS.ink, (this.pathMs / 220) * 0.55);
    trail.strokePoints(this.path.map(({ x, y }) => new Phaser.Math.Vector2(x, y)));
  }

  /** Rayos de gloria tras la bellota entera. */
  private drawRays(): void {
    const g = this.rays.clear().fillStyle(COLORS.coin, 0.5);
    const center = { x: ACORN.x, y: 400 };
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + this.timeMs / 2600;
      const at = (offset: number) => ({
        x: center.x + Math.cos(angle + offset) * 128,
        y: center.y + Math.sin(angle + offset) * 128,
      });
      const [a, b] = [at(-0.12), at(0.12)];
      g.fillTriangle(center.x, center.y, a.x, a.y, b.x, b.y);
    }
  }
}

function drawPage(g: Phaser.GameObjects.Graphics): void {
  const { x, y, width, height } = PAGE;
  // Las hojas de debajo.
  drawBox(g, { x: x + 8, y: y + 8, width, height }, RULE, 10);
  drawBox(g, PAGE, PAPER, 10);
  g.lineStyle(2, RULE);
  for (const line of [y + 24, LINE_Y + 26, y + height - 12])
    g.lineBetween(x + 14, line, x + width - 14, line);
}
