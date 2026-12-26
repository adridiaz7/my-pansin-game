/** Pinta «Señales de humo». No decide nada: enseña lo que dice `Smoke`. */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import { INK_TEXT } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import {
  addBlot,
  addChocolate,
  addPuff,
  addRing,
  addShip,
  drawJoint,
  drawPuffs,
  poseBlot,
  SHIP_POP,
  SMOKE_WHITE,
} from './art';
import { RINGS, type Ring } from './encore';
import { BANNER, COUNT, HINT, MOUTH, ORDER, partAt, PARTS, SHIP } from './layout';
import { SMOKE, type Signal, type Smoke } from './logic';
import { AREA } from './shapes';

const TEXTS = es.boss.pirata;
const POP_MS = 320;
const SHOUT_MS = 800;
/** Lo que tarda una señal en llegar al otro barco. */
const FLY_MS = 620;
/** La grosería devuelta se queda un momento y se deshace. */
const DONE_MS = 2_600;
/** A cuántos puntos por delante del dedo va la diana. */
const AHEAD = 6;

export class SmokeView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly wisps: Phaser.GameObjects.Graphics;
  private readonly path: Phaser.GameObjects.Graphics;
  private readonly blotArt: Phaser.GameObjects.Container;
  private readonly over: Phaser.GameObjects.Graphics;
  private readonly flight: Phaser.GameObjects.Graphics;
  private readonly ship: Phaser.GameObjects.Container;
  private readonly parts: (Phaser.GameObjects.Graphics | Phaser.GameObjects.Container)[];
  private readonly ghosts: (Phaser.GameObjects.Graphics | Phaser.GameObjects.Container)[];
  private readonly count: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly banner: Phaser.GameObjects.Text;
  private readonly shoutText: Phaser.GameObjects.Text;
  private readonly flock: Phaser.GameObjects.Container;
  private readonly rings = new Map<number, Phaser.GameObjects.Container>();
  private pops: { art: Phaser.GameObjects.Container; y: number; ageMs: number }[] = [];
  private flying: { dots: readonly Point[]; ms: number } | undefined;
  private done: { dots: readonly Point[]; ms: number } | undefined;
  private popMs = PARTS.map(() => 0);
  private shown = 0;
  private timeMs = 0;
  private shoutMs = 0;
  private shakeMs = 0;
  private replyMs = 0;
  private onStage = false;

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
    private readonly game: Smoke,
  ) {
    const graphics = () => scene.add.graphics();
    this.wisps = graphics();
    this.path = graphics();
    this.blotArt = scene.add.container(0, 0);
    this.over = graphics();
    this.flight = graphics();
    this.ship = addShip(scene).setPosition(SHIP.x, SHIP.y);

    // La bandeja del pedido, con fondo propio: se lee sobre cualquier mesa.
    const tray = graphics();
    tray.fillStyle(COLORS.ink).fillRoundedRect(ORDER.x, ORDER.y, ORDER.width, ORDER.height, 14);
    tray
      .fillStyle(COLORS.counterEdge)
      .fillRoundedRect(ORDER.x + 4, ORDER.y + 4, ORDER.width - 8, ORDER.height - 8, 11);
    const part = (i: number, ghost: boolean) => {
      const at = partAt(PARTS[i]!);
      if (PARTS[i]!.kind === 'chocolate') return addChocolate(scene, ghost).setPosition(at.x, at.y);
      const art = graphics().setPosition(at.x, at.y);
      drawJoint(art, PARTS[i]!.index, ghost);
      return art;
    };
    this.ghosts = PARTS.map((_, i) => part(i, true));
    this.parts = PARTS.map((_, i) => part(i, false).setVisible(false));
    this.count = this.sticker(26).setPosition(COUNT.x, COUNT.y);
    this.hint = this.sticker(18).setPosition(HINT.x, HINT.y);
    this.banner = this.sticker(46, '#e0c060').setVisible(false);
    this.shoutText = this.sticker(34, '#e0c060').setVisible(false);

    this.root = scene.add
      .container(0, 0, [
        this.wisps,
        this.ship,
        tray,
        ...this.ghosts,
        ...this.parts,
        this.count,
        this.path,
        this.blotArt,
        this.over,
        this.flight,
        this.hint,
        this.banner,
        this.shoutText,
      ])
      .setDepth(depth + 4);
    this.flock = scene.add
      .container(0, 0)
      .setDepth(depth + 4)
      .setVisible(false);
    this.setVisible(false);
  }

  private sticker(size: number, color = '#f7dcc0'): Phaser.GameObjects.Text {
    return addText(this.scene, 0, 0, '', {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color,
    })
      .setStroke(INK_TEXT, size > 30 ? 10 : 6)
      .setOrigin(0.5);
  }

  setVisible(visible: boolean): void {
    this.onStage = visible;
    this.root.setVisible(visible);
  }

  shout(text: string, at: Point = BANNER): void {
    this.shoutText.setText(text);
    const half = this.shoutText.width / 2;
    this.shoutText.setPosition(Phaser.Math.Clamp(at.x, 316 + half, 940 - half), at.y);
    this.shoutMs = SHOUT_MS;
  }

  /** La señal sale volando hacia el otro barco; la última, la grosería, se queda a lo grande. */
  sent(signal: Signal, last: boolean): void {
    if (last) {
      this.done = { dots: signal.dots, ms: 0 };
      this.shout(TEXTS.answered, { x: 720, y: 190 });
      return;
    }
    this.flying = { dots: signal.dots, ms: 0 };
    this.shout(TEXTS.sent);
  }

  coughed(): void {
    this.shakeMs = 420;
    this.scene.cameras.main.shake(320, 0.008);
    this.shout(TEXTS.cough);
  }

  spoiled(): void {
    this.shakeMs = 300;
    this.shout(TEXTS.spoiled);
  }

  update(dtMs: number, playing: boolean): void {
    const { game } = this;
    this.timeMs += dtMs;
    this.shoutMs = Math.max(0, this.shoutMs - dtMs);
    this.shakeMs = Math.max(0, this.shakeMs - dtMs);
    // La tos lo sacude todo; el aviso ya tiembla.
    const warning = game.coughWarning;
    const shake = this.shakeMs > 0 ? 7 : (warning ?? 0) * 4;
    this.root.setX(Math.sin(this.timeMs / 17) * shake);

    this.drawWisps();
    this.drawSignal(dtMs, playing);
    this.drawBlots(playing);
    this.drawWind();
    this.drawFlight(dtMs);
    this.drawOrder(dtMs);
    this.drawTexts(playing);
  }

  /** El humo que echa él, camino de la mesa. */
  private drawWisps(): void {
    const g = this.wisps.clear();
    for (let i = 0; i < 4; i++) {
      const t = (this.timeMs / 2_600 + i / 4) % 1;
      const x = MOUTH.x + t * 70;
      const y = MOUTH.y - t * 46 + Math.sin(t * 9 + i) * 8;
      g.fillStyle(SMOKE_WHITE, 0.55 * (1 - t)).fillCircle(x, y, 6 + t * 14);
    }
  }

  private drawSignal(dtMs: number, playing: boolean): void {
    const { game } = this;
    const g = this.path.clear();
    const signal = game.signal;
    if (!signal) return;
    if (this.done) {
      this.done.ms += dtMs;
      const t = this.done.ms / DONE_MS;
      // Crece un poco, latiendo, y se deshace.
      const grow = 1 + 0.06 * Math.sin(this.timeMs / 90);
      const dots = this.done.dots.map(({ x, y }) => ({
        x: 556 + (x - 556) * grow,
        y: 330 + (y - 330) * grow,
      }));
      if (t < 1)
        drawPuffs(g, dots, 17 + 8 * Math.min(1, t * 4), this.timeMs, Math.min(1, (1 - t) * 3));
      return;
    }
    if (game.step === 'rest' || game.phase === 'ended') return;
    if (game.step === 'reply') {
      this.drawReply(g, signal.dots, dtMs);
      return;
    }
    this.replyMs = 0;
    const { dots, details, head, tail, closed } = signal;
    for (const { x, y, r } of details) {
      g.fillStyle(COLORS.ink, 0.75).fillCircle(x, y, r + 3);
      g.fillStyle(SMOKE_WHITE).fillCircle(x, y, r);
      g.fillStyle(COLORS.ink).fillCircle(x, y, r * 0.55);
    }
    const rest = dots.slice(head, dots.length - tail);
    // Lo que falta: puntos.
    g.fillStyle(COLORS.ink);
    for (const { x, y } of rest) g.fillCircle(x, y, 7);
    g.fillStyle(COLORS.flour);
    for (const { x, y } of rest) g.fillCircle(x, y, 4);
    const covered = [...dots.slice(0, head), ...dots.slice(dots.length - tail)];
    drawPuffs(g, covered, game.phase === 'finale' ? 15 : 12, this.timeMs);
    if (!playing || rest.length === 0) return;
    if (head > 0 || tail === 0) this.drawGuide(g, rest);
    if (tail > 0) this.drawGuide(g, [...rest].reverse());
    // Al empezar, la salida y, si está suelto, el otro extremo.
    if (head === 0 && tail === 0) {
      const pulse = 1 + 0.18 * Math.sin(this.timeMs / 130);
      const [start] = dots as [Point];
      g.fillStyle(COLORS.ink).fillCircle(start.x, start.y, 19 * pulse);
      g.fillStyle(COLORS.good).fillCircle(start.x, start.y, 15 * pulse);
      this.arrow(g, start, dots[2]!, 11);
      if (!closed) {
        const end = dots.at(-1)!;
        g.lineStyle(7, COLORS.ink).strokeCircle(end.x, end.y, 13);
        g.lineStyle(3, COLORS.good).strokeCircle(end.x, end.y, 13);
      }
    }
  }

  /** Los siguientes puntos, resaltados hasta una diana que el dedo no tapa. */
  private drawGuide(g: Phaser.GameObjects.Graphics, rest: readonly Point[]): void {
    const next = rest.slice(0, AHEAD);
    next.forEach(({ x, y }, i) => {
      const beat = 1 + 0.25 * Math.sin(this.timeMs / 90 - i);
      g.fillStyle(COLORS.ink).fillCircle(x, y, 8 * beat);
      g.fillStyle(COLORS.coin).fillCircle(x, y, 5 * beat);
    });
    if (rest.length <= AHEAD) return;
    const at = rest[AHEAD]!;
    g.fillStyle(COLORS.ink).fillCircle(at.x, at.y, 18);
    g.fillStyle(COLORS.coin).fillCircle(at.x, at.y, 14);
    this.arrow(g, at, rest[Math.min(rest.length - 1, AHEAD + 2)]!, 10);
  }

  /** Una punta de flecha en `at`, mirando hacia `to`. */
  private arrow(g: Phaser.GameObjects.Graphics, at: Point, to: Point, size: number): void {
    const angle = Math.atan2(to.y - at.y, to.x - at.x);
    const point = (turn: number, length: number) => ({
      x: at.x + Math.cos(angle + turn) * length,
      y: at.y + Math.sin(angle + turn) * length,
    });
    const [tip, left, right] = [point(0, size), point(2.5, size), point(-2.5, size)];
    g.fillStyle(COLORS.ink).fillTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
  }

  /** La grosería del otro barco: sale de él, se planta en medio y vuelve. */
  private drawReply(g: Phaser.GameObjects.Graphics, dots: readonly Point[], dtMs: number): void {
    this.replyMs += dtMs;
    const t = Math.min(1, this.replyMs / SMOKE.replyMs);
    const out = Math.min(1, t / 0.25, (1 - t) / 0.2);
    const scale = 0.12 + 0.68 * out;
    const cx = SHIP.x + (556 - SHIP.x) * out;
    const cy = SHIP.y + (330 - SHIP.y) * out;
    drawPuffs(
      g,
      dots.map(({ x, y }) => ({ x: cx + (x - 556) * scale, y: cy + (y - 330) * scale })),
      4 + 10 * out,
      this.timeMs * 3,
    );
  }

  private drawBlots(playing: boolean): void {
    const { blots, freshness } = this.game;
    const over = this.over.clear();
    // Las imágenes se reutilizan: cada fotograma se colocan las que hagan falta.
    while (this.blotArt.length < blots.length) this.blotArt.add(addBlot(this.scene));
    for (const [i, image] of (this.blotArt.list as Phaser.GameObjects.Image[]).entries()) {
      const blot = blots[i];
      if (blot) poseBlot(image, blot, SMOKE.blotRadius);
      else image.setVisible(false);
    }
    if (!playing || blots.length === 0) return;
    for (const { x, y } of blots) {
      // Bajo el borrón, un «dedo» que va y viene entre dos puntas, y encima lo que queda antes de perder.
      const low = y + SMOKE.blotRadius + 6;
      const slide = Math.sin(this.timeMs / 90) * 20;
      over.lineStyle(8, COLORS.ink).lineBetween(x - 28, low, x + 28, low);
      over.lineStyle(3, COLORS.flour).lineBetween(x - 28, low, x + 28, low);
      for (const side of [-1, 1]) {
        this.arrow(over, { x: x + side * 34, y: low }, { x: x + side * 50, y: low }, 11);
      }
      over.fillStyle(COLORS.ink).fillCircle(x + slide, low, 10);
      over.fillStyle(COLORS.flour).fillCircle(x + slide, low, 7);
      over.fillStyle(COLORS.ink).fillRoundedRect(x - 30, y - 52, 60, 12, 5);
      over
        .fillStyle(freshness < 0.4 ? COLORS.timerLow : COLORS.timer)
        .fillRect(x - 27, y - 49, 54 * freshness, 6);
    }
  }

  /** Rayas de viento; antes de soplar, pocas y quietas. */
  private drawWind(): void {
    const { wind } = this.game;
    if (!wind) return;
    const count = wind.blowing ? 9 : 3;
    for (let i = 0; i < count; i++) {
      const t = (this.timeMs / (wind.blowing ? 520 : 1_600) + i * 0.37) % 1;
      const x = AREA.x + AREA.width * (1 - t);
      const y = AREA.y + 20 + ((i * 83) % (AREA.height - 40));
      this.over.lineStyle(9, COLORS.ink, 0.8).lineBetween(x, y, x + 46, y - 4);
      this.over.lineStyle(4, SMOKE_WHITE).lineBetween(x + 2, y, x + 44, y - 4);
    }
  }

  private drawFlight(dtMs: number): void {
    const g = this.flight.clear();
    if (!this.flying) return;
    this.flying.ms += dtMs;
    const t = Math.min(1, this.flying.ms / FLY_MS);
    const eased = t * t;
    const scale = 1 - 0.85 * eased;
    const dots = this.flying.dots;
    const cx = dots.reduce((sum, { x }) => sum + x, 0) / dots.length;
    const cy = dots.reduce((sum, { y }) => sum + y, 0) / dots.length;
    drawPuffs(
      g,
      dots.map(({ x, y }) => ({
        x: cx + (SHIP.x - cx) * eased + (x - cx) * scale,
        y: cy + (SHIP.y - cy) * eased + (y - cy) * scale,
      })),
      12 * scale + 2,
      this.timeMs * 3,
    );
    if (t >= 1) this.flying = undefined;
  }

  private drawOrder(dtMs: number): void {
    const { pieces, total } = this.game;
    // La parte aparece cuando la señal llega al barco.
    const arrived = this.flying ? Math.min(pieces, this.shown) : pieces;
    for (let i = this.shown; i < arrived; i++) {
      this.popMs[i] = POP_MS;
      this.shout(TEXTS.piece, { x: ORDER.x - 30, y: partAt(PARTS[i]!).y });
    }
    this.shown = arrived;
    for (const [i, art] of this.parts.entries()) {
      this.popMs[i] = Math.max(0, this.popMs[i]! - dtMs);
      const bounce = Math.sin((this.popMs[i]! / POP_MS) * Math.PI);
      art.setVisible(i < arrived).setScale(1 + 0.3 * bounce);
      this.ghosts[i]!.setVisible(i >= arrived);
    }
    this.ship
      .setY(SHIP.y + Math.sin(this.timeMs / 500) * 3)
      .setScale(this.popMs.some(Boolean) ? SHIP_POP : 1);
    this.count.setText(`${arrived}/${total}`);
  }

  private drawTexts(playing: boolean): void {
    const { game } = this;
    const { coughWarning, wind, step, phase, blots } = game;
    const banner =
      coughWarning !== null
        ? TEXTS.coughWarn
        : step === 'reply'
          ? TEXTS.offended
          : wind
            ? TEXTS.wind
            : null;
    this.banner
      .setVisible(playing && banner !== null && this.shoutMs === 0)
      .setText(banner ?? '')
      // Ante la grosería, a un lado del dedo tieso, que se le vea.
      .setPosition(step === 'reply' ? BANNER.x - 130 : BANNER.x, BANNER.y)
      .setScale(
        coughWarning === null ? 1 + 0.06 * Math.sin(this.timeMs / 80) : 0.7 + 0.6 * coughWarning,
      )
      .setRotation(Math.sin(this.timeMs / 70) * 0.06);
    const failed =
      game.result && !game.result.completed && game.finale === null && phase === 'ended';
    const hint =
      blots.length > 0
        ? TEXTS.hints.blots
        : phase === 'finale'
          ? TEXTS.hints[step === 'draw' ? 'finale' : 'reply']
          : phase === 'ended'
            ? ''
            : TEXTS.hints[wind ? 'twist' : 'learn'];
    this.hint.setVisible(playing && !failed && step !== 'rest').setText(hint);
    this.shoutText
      .setVisible(this.shoutMs > 0)
      .setScale(this.shoutMs > SHOUT_MS - 120 ? 1.35 : 1)
      .setAlpha(Math.min(1, (this.shoutMs / SHOUT_MS) * 4))
      .setRotation(-0.07);
  }

  /** En el bis la mesa se despeja para los aros. */
  drawRings(rings: readonly Ring[] | null, dtMs: number): void {
    this.root.setVisible(rings === null && this.onStage);
    this.flock.setVisible(rings !== null);
    if (rings === null) return;
    for (const [id, art] of this.rings) {
      if (rings.some((ring) => ring.id === id)) continue;
      art.destroy();
      this.rings.delete(id);
    }
    for (const { id, x, y, ageMs } of rings) {
      let art = this.rings.get(id);
      if (!art) {
        art = addRing(this.scene, RINGS.radius);
        this.flock.add(art);
        this.rings.set(id, art);
      }
      const wobble = Math.sin(ageMs / 90 + id) * 0.08;
      art.setPosition(x, y).setScale(Math.min(1, 0.4 + ageMs / 300) + wobble, 1 - wobble);
    }
    for (const pop of this.pops) {
      pop.ageMs += dtMs;
      const t = pop.ageMs / SHOUT_MS;
      pop.art.setY(pop.y - 40 * t).setAlpha(Math.min(1, (1 - t) * 3));
      if (t >= 1) pop.art.destroy();
    }
    this.pops = this.pops.filter(({ ageMs }) => ageMs < SHOUT_MS);
  }

  /** Reventado: salen volutas y lo que vale. */
  popped(at: Point, text: string): void {
    const art = this.scene.add.container(at.x, at.y);
    art.add([addPuff(this.scene), this.sticker(30, '#e0c060').setText(text)]);
    this.flock.add(art);
    this.pops.push({ art, y: at.y, ageMs: 0 });
  }
}
