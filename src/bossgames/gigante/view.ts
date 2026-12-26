/** Pinta «Partida de rol». No decide nada: enseña lo que dice `Table` y lo que lleva el dedo. */
import type * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { createRng } from '../../core/rng';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import { drawBox, INK_TEXT } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import {
  addBooklet,
  addBug,
  addDebris,
  addDie,
  addHand,
  addPigeon,
  BOOKLET_COLORS,
  type Pigeon,
} from './art';
import { HOARD, type FallingDie } from './encore';
import {
  bookletAt,
  BOLTS,
  bugAt,
  DIE,
  GIANT,
  knobAt,
  ORDER,
  pigeonAt,
  RUNES,
  SHELF,
  TIMER,
} from './layout';
import { ROLE, type Table } from './logic';

const POP_MS = 300;
const SHOUT_MS = 800;
const FLY_MS = 500;
const TEXT = es.boss.gigante;

interface Bit extends Point {
  vx: number;
  vy: number;
  color: number;
  size: number;
  ageMs: number;
}

export class TableView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly front: Phaser.GameObjects.Container;
  private readonly booklets: Phaser.GameObjects.Container[];
  private readonly ghosts: Phaser.GameObjects.Container[];
  private readonly prize: Phaser.GameObjects.Container;
  private readonly prizeGhost: Phaser.GameObjects.Graphics;
  private readonly count: Phaser.GameObjects.Text;
  private readonly rays: Phaser.GameObjects.Graphics;
  private readonly scene2d: Phaser.GameObjects.Graphics;
  private readonly die: Phaser.GameObjects.Container;
  private readonly dieArt: Phaser.GameObjects.Image;
  private readonly dieNumber: Phaser.GameObjects.Text;
  private readonly bug: Phaser.GameObjects.Container;
  private readonly debris: Phaser.GameObjects.Image[];
  private readonly runeNumbers: Phaser.GameObjects.Text[];
  private readonly order: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly pigeon: Pigeon;
  private readonly warning: Phaser.GameObjects.Graphics;
  private readonly warningMark: Phaser.GameObjects.Text;
  private readonly hand: Phaser.GameObjects.Container;
  private readonly bits: Phaser.GameObjects.Graphics;
  private readonly shoutText: Phaser.GameObjects.Text;
  /** Solo adorna: su azar no cambia la partida. */
  private readonly rng = createRng('confeti');
  private particles: Bit[] = [];
  private popMs = 0;
  private popped = -1;
  private shown: number;
  private timeMs = 0;
  private shoutMs = 0;
  private shakeMs = 0;
  private hitMs = 0;
  private pokeMs = 0;
  private wrongMs = 0;
  private twisted = false;
  /** El dado cogido con el dedo, el impulso con el que se ha soltado y el cerrojo que se arrastra. */
  private heldDie: Point | undefined;
  private throwBy: Point = { x: 0, y: 0 };
  private boltAmount = 0;
  private heldPigeon: Point | undefined;
  private sent: { from: Point; ms: number } | undefined;
  /** La tienda quiere que se vea. */
  private onStage = false;
  /** La lluvia de dados del bis. */
  private readonly rain: Phaser.GameObjects.Container;
  private readonly falling = new Map<number, Phaser.GameObjects.Container>();
  private catches: { text: Phaser.GameObjects.Text; y: number; ageMs: number }[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
    private readonly game: Table,
  ) {
    const graphics = () => scene.add.graphics();
    const text = (size: number, color: string) => this.text(size, color);

    const shelf = graphics();
    drawBox(shelf, SHELF.box, COLORS.buttonPressed, 12);
    const booklet = (i: number, ghost: boolean) =>
      addBooklet(scene, i, ghost).setPosition(bookletAt(i).x, bookletAt(i).y);
    this.ghosts = BOOKLET_COLORS.map((_, i) => booklet(i, true));
    this.booklets = BOOKLET_COLORS.map((_, i) => booklet(i, false));
    this.prizeGhost = graphics().setPosition(SHELF.die.x, SHELF.die.y);
    this.prizeGhost.fillStyle(COLORS.ink, 0.35).fillCircle(0, 0, 27);
    this.prizeGhost.lineStyle(2, COLORS.flour, 0.55).strokeCircle(0, 0, 27);
    const prizeArt = addDie(scene, 'gold', 30);
    this.prize = scene.add.container(SHELF.die.x, SHELF.die.y, [
      prizeArt,
      text(16, '#f7dcc0').setText('20'),
    ]);
    this.count = text(28, '#f7dcc0').setPosition(816, SHELF.first.y);
    this.rays = graphics();
    this.scene2d = graphics();
    this.dieArt = addDie(scene, 'big', DIE.radius);
    this.dieNumber = text(46, '#f7dcc0');
    this.die = scene.add.container(DIE.x, DIE.y, [this.dieArt, this.dieNumber]);
    this.bug = addBug(scene);
    this.debris = addDebris(scene);
    this.runeNumbers = RUNES.map(() => text(34, '#f7dcc0'));
    this.order = text(44, '#e0c060').setPosition(ORDER.x, ORDER.y);
    this.hint = text(17, '#f7dcc0').setPosition(ORDER.x, 506);

    this.root = scene.add
      .container(0, 0, [
        shelf,
        ...this.ghosts,
        this.prizeGhost,
        this.rays,
        ...this.booklets,
        this.prize,
        this.count,
        ...this.debris,
        this.scene2d,
        this.die,
        this.bug,
        ...this.runeNumbers,
        this.order,
        this.hint,
      ])
      .setDepth(depth);

    this.warning = graphics();
    this.warningMark = text(34, '#e0c060').setText('!');
    this.pigeon = addPigeon(scene);
    this.hand = addHand(scene);
    this.bits = graphics();
    this.shoutText = text(44, '#e0c060');
    this.front = scene.add
      .container(0, 0, [
        this.warning,
        this.warningMark,
        this.pigeon.root,
        this.hand,
        this.bits,
        this.shoutText,
      ])
      // Por delante del gigante, que es donde acaban las palomas.
      .setDepth(depth + 4);
    this.rain = scene.add
      .container(0, 0)
      .setDepth(depth + 4)
      .setVisible(false);
    this.shown = game.pieces;
    this.setVisible(false);
  }

  setVisible(visible: boolean): void {
    this.onStage = visible;
    this.root.setVisible(visible);
    this.front.setVisible(visible);
  }

  /** En el bis la mesa se despeja para la lluvia de dados: fuera manual, dado y carteles. */
  drawHoard(dice: readonly FallingDie[] | null, dtMs: number): void {
    const hidden = dice === null;
    this.root.setVisible(hidden && this.onStage);
    this.front.setVisible(hidden && this.onStage);
    this.rain.setVisible(!hidden);
    if (dice === null) return;
    for (const [id, art] of this.falling) {
      if (dice.some((die) => die.id === id)) continue;
      art.destroy();
      this.falling.delete(id);
    }
    for (const { id, face, x, y, ageMs } of dice) {
      let art = this.falling.get(id);
      if (!art) {
        art = this.fallingDie(face);
        this.rain.addAt(art, 0);
        this.falling.set(id, art);
      }
      // Aparece creciendo. El 20 además late y le giran los destellos.
      const pop = Math.min(1, 0.5 + ageMs / 240);
      art.setPosition(x, y).setScale(face === 20 ? pop * (1 + 0.07 * Math.sin(ageMs / 90)) : pop);
      if (face === 20) (art.first as Phaser.GameObjects.Graphics).setRotation(ageMs / 700);
      else art.setRotation(Math.sin(ageMs / 210 + id) * 0.22);
    }
    for (const gain of this.catches) {
      gain.ageMs += dtMs;
      const t = gain.ageMs / SHOUT_MS;
      gain.text.setY(gain.y - 36 * t).setAlpha(Math.min(1, (1 - t) * 3));
      if (t >= 1) gain.text.destroy();
    }
    this.catches = this.catches.filter(({ ageMs }) => ageMs < SHOUT_MS);
  }

  /** Lo que sale donde se ha tocado un dado. */
  grabbed(at: Point, content: string, good: boolean): void {
    const label = this.text(good ? 34 : 22, good ? '#e0c060' : '#f7dcc0')
      .setText(content)
      .setPosition(at.x, at.y);
    this.rain.add(label);
    this.catches.push({ text: label, y: at.y, ageMs: 0 });
  }

  private fallingDie(face: number): Phaser.GameObjects.Container {
    const lucky = face === 20;
    const { radius } = HOARD;
    const parts: Phaser.GameObjects.GameObject[] = [];
    if (lucky) {
      // Destellos y un aro claro con su borde de tinta: se distingue sobre madera clara y oscura.
      const glow = this.scene.add.graphics();
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const at = (turn: number, reach: number) => ({
          x: Math.cos(angle + turn) * reach,
          y: Math.sin(angle + turn) * reach,
        });
        const [a, tip, b] = [at(-0.2, radius), at(0, radius + 17), at(0.2, radius)];
        glow.fillStyle(COLORS.coin).fillTriangle(a.x, a.y, tip.x, tip.y, b.x, b.y);
        glow.lineStyle(2, COLORS.ink).strokeTriangle(a.x, a.y, tip.x, tip.y, b.x, b.y);
      }
      glow.lineStyle(10, COLORS.ink).strokeCircle(0, 0, radius + 3);
      glow.lineStyle(5, COLORS.flour).strokeCircle(0, 0, radius + 3);
      parts.push(glow);
    }
    const body = addDie(this.scene, lucky ? 'gold' : 'stone', radius);
    const number = this.text(lucky ? 28 : 20, lucky ? '#fff6dc' : '#d6c6ab').setText(String(face));
    return this.scene.add.container(0, 0, [...parts, body, number]);
  }

  private text(size: number, color: string): Phaser.GameObjects.Text {
    return addText(this.scene, 0, 0, '', {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color,
    })
      .setStroke(INK_TEXT, size > 30 ? 10 : 6)
      .setOrigin(0.5);
  }

  /** El dado, mientras se lleva en el dedo; sin punto, se suelta. */
  holdDie(at: Point | undefined): void {
    this.heldDie = at;
  }

  thrown(by: Point): void {
    const length = Math.max(1, Math.hypot(by.x, by.y));
    const push = Math.min(130, length);
    this.throwBy = { x: (by.x / length) * push, y: (by.y / length) * push * 0.5 };
    this.heldDie = undefined;
  }

  dragBolt(amount: number): void {
    this.boltAmount = amount;
  }

  holdPigeon(at: Point | undefined): void {
    this.heldPigeon = at;
  }

  /** La paloma vuelve volando con el gigante. */
  sendBack(from: Point): void {
    this.sent = { from, ms: 0 };
    this.heldPigeon = undefined;
    this.shout(TEXT.returned, { x: 420, y: from.y });
  }

  /** Ha llegado: se lleva un trozo del manual. */
  ripped(): void {
    const at = pigeonAt(1);
    this.burst(at, 18, [COLORS.flour, 0xd6c6ab]);
    this.shout(TEXT.ripped, { x: at.x + 40, y: at.y + 70 });
    this.shakeMs = 320;
  }

  struck(at: Point, good: boolean): void {
    if (!good) {
      this.wrongMs = 300;
      return;
    }
    this.hitMs = 180;
    this.boltAmount = 0;
    this.burst(at, 8, [COLORS.coin, COLORS.flour]);
  }

  done(success: boolean): void {
    this.boltAmount = 0;
    this.shout(success ? TEXT.done : TEXT.failed, { x: 832, y: 322 });
    if (success) this.burst({ x: DIE.x, y: 340 }, 24, BOOKLET_COLORS);
    else this.shakeMs = 420;
  }

  rolled(face: number): void {
    if (face === 20) this.burst(DIE, 60, BOOKLET_COLORS);
    if (face === 1) {
      this.shakeMs = 500;
      this.shout(TEXT.fumble, { x: DIE.x, y: 316 });
    }
  }

  pigeonWarned(): void {
    if (this.twisted) return;
    this.twisted = true;
    this.shout(TEXT.pigeons, { x: 816, y: 476 });
  }

  poke(): void {
    this.pokeMs = 260;
  }

  stopped(): void {
    this.shakeMs = 600;
    this.shout(TEXT.fumble, { x: DIE.x, y: 290 });
  }

  won(): void {
    this.shout(TEXT.win, { x: DIE.x, y: 290 });
    this.burst(DIE, 80, BOOKLET_COLORS);
  }

  private shout(content: string, at: Point): void {
    this.shoutText.setText(content).setPosition(at.x, at.y);
    this.shoutMs = SHOUT_MS;
  }

  private burst(at: Point, count: number, colors: readonly number[]): void {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: at.x,
        y: at.y,
        vx: (this.rng.next() - 0.5) * 0.5,
        vy: -0.45 + this.rng.next() * 0.4,
        color: colors[i % colors.length]!,
        size: 5 + this.rng.next() * 7,
        ageMs: 0,
      });
    }
  }

  update(dtMs: number, playing: boolean): void {
    this.timeMs += dtMs;
    for (const key of ['shakeMs', 'shoutMs', 'popMs', 'hitMs', 'pokeMs', 'wrongMs'] as const)
      this[key] = Math.max(0, this[key] - dtMs);
    this.root.setX(this.shakeMs > 0 ? Math.sin(this.timeMs / 14) * 6 : 0);
    this.drawShelf();
    this.drawOrder(playing);
    this.scene2d.clear();
    this.drawDice(playing);
    this.timerBar();
    this.drawBugProof();
    this.drawChest();
    this.drawRunes();
    this.drawFumble();
    this.drawPigeonFlight(dtMs);
    this.drawHandTrick();
    this.drawBits(dtMs);

    const age = 1 - this.shoutMs / SHOUT_MS;
    this.shoutText
      .setVisible(this.shoutMs > 0)
      .setScale(age < 0.15 ? 1.7 - age * 4.6 : 1)
      .setAlpha(Math.min(1, (this.shoutMs / SHOUT_MS) * 4))
      .setRotation(-0.07);
  }

  private drawShelf(): void {
    const { pieces, total, result } = this.game;
    if (pieces > this.shown) {
      this.popped = pieces - 1;
      this.popMs = POP_MS;
    }
    this.shown = pieces;
    // En la pifia, el manual entero se tambalea.
    const falling = this.proofNow()?.kind === 'fumble';
    for (const [i, g] of [...this.booklets, this.prize].entries()) {
      const bounce = i === this.popped ? Math.sin((this.popMs / POP_MS) * Math.PI) : 0;
      const y =
        SHELF.first.y - bounce * 14 + (falling ? Math.abs(Math.sin(this.timeMs / 90 + i)) * 8 : 0);
      g.setVisible(i < pieces)
        .setY(y)
        .setScale(1 + 0.25 * bounce)
        .setRotation(falling ? Math.sin(this.timeMs / 70 + i * 2) * 0.28 : 0);
    }
    for (const [i, ghost] of this.ghosts.entries()) ghost.setVisible(i >= pieces);
    this.prizeGhost.setVisible(pieces < total);
    this.count.setText(`${pieces}/${total}`);
    const g = this.rays.clear();
    if (!result?.completed) return;
    // Rayos de gloria tras la partida entera.
    g.fillStyle(COLORS.coin, 0.4);
    const center = { x: DIE.x, y: 370 };
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + this.timeMs / 2600;
      const at = (offset: number) => ({
        x: center.x + Math.cos(angle + offset) * 140,
        y: center.y + Math.sin(angle + offset) * 140,
      });
      const [a, b] = [at(-0.12), at(0.12)];
      g.fillTriangle(center.x, center.y, a.x, a.y, b.x, b.y);
    }
  }

  /** La prueba en juego, con su dibujo. Antes, mientras se lee el número, solo se ve su orden. */
  private proofNow() {
    const { step, proof } = this.game;
    return step === 'proof' ? proof : null;
  }

  private drawOrder(playing: boolean): void {
    const { game } = this;
    const { finale, phase, step } = game;
    const proof = step === 'shown' ? game.proof : this.proofNow();
    const order = proof
      ? TEXT.orders[proof.kind]
      : finale
        ? finale.state === 'teeter'
          ? TEXT.push
          : ''
        : step === 'ready' && phase !== 'ended'
          ? TEXT.roll
          : '';
    const beat = finale?.state === 'teeter' ? 1 + 0.12 * Math.sin(this.timeMs / 50) : 1;
    this.order
      .setText(order)
      .setVisible(playing && order !== '')
      .setScale(beat);
    const hint = proof
      ? TEXT.hints[proof.kind]
      : finale
        ? TEXT.hints.finale
        : step === 'ready'
          ? TEXT.hints.ready
          : '';
    const held = game.pigeon?.held;
    this.hint
      .setVisible(playing && phase !== 'ended' && (hint !== '' || !!held))
      .setText(held ? `← ${TEXT.sendBack}` : hint);
  }

  private drawDice(playing: boolean): void {
    const { game, die } = this;
    const { step, finale, phase } = game;
    const proof = this.proofNow();
    // Al acabar solo se queda si es el final: con el 20 o con el número de la pifia.
    const visible =
      phase === 'ended'
        ? step === 'finale'
        : step === 'ready' ||
          step === 'rolling' ||
          step === 'shown' ||
          proof?.kind === 'crit' ||
          !!finale;
    die.setVisible(visible);
    if (!visible) return;
    let { x, y } = DIE as Point;
    let [turn, scale, number] = [0, 1, '20'];
    if (step === 'ready') {
      if (this.heldDie) ({ x, y } = this.heldDie);
      else y += Math.sin(this.timeMs / 220) * 6;
      scale = this.heldDie ? 1.08 : 1;
    } else if (step === 'rolling') {
      const t = game.rolling;
      const spin = 1 - t;
      x += this.throwBy.x * Math.sin(t * Math.PI);
      y += this.throwBy.y * Math.sin(t * Math.PI) - Math.abs(Math.sin(t * Math.PI * 3)) * 40 * spin;
      turn = spin * spin * 9;
      number = String(1 + ((Math.floor(this.timeMs / 60) * 7) % 20));
    } else number = String(game.face);
    if (finale) {
      if (finale.state === 'teeter') {
        // Se bambolea cada vez menos: está a punto de quedarse ahí.
        turn = Math.sin(this.timeMs / 60) * 0.3 * finale.left;
      } else {
        const slow = finale.state === 'rolling' ? finale.left : 0.4 + finale.left;
        turn = this.timeMs / 160;
        number = String(
          finale.state === 'rolling'
            ? 1 + Math.ceil(finale.left * 8)
            : 1 + ((Math.floor(this.timeMs / 110) * 7) % 20),
        );
        y -= Math.abs(Math.sin(this.timeMs / 130)) * 16 * slow;
      }
      scale = 1.12;
    }
    die.setPosition(x, y).setScale(scale);
    this.dieArt.setRotation(turn);
    const bad = number === '1' && step !== 'rolling';
    this.dieNumber
      .setText(number)
      .setColor(number === '20' ? '#e0c060' : bad ? '#ff8a70' : '#f7dcc0');

    const g = this.scene2d;
    if (step === 'ready' && playing && !this.heldDie) {
      g.lineStyle(5, COLORS.flour, 0.5 + 0.3 * Math.sin(this.timeMs / 160));
      g.strokeCircle(DIE.x, DIE.y, DIE.radius + 14);
    }
    if (finale?.state === 'teeter') {
      g.lineStyle(12, COLORS.ink).strokeCircle(x, y, 108);
      g.lineStyle(7, finale.left > 0.4 ? COLORS.timer : COLORS.timerLow);
      g.beginPath();
      g.arc(x, y, 108, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * finale.left);
      g.strokePath();
    }
    // Una luz por empujón, para que se vea cuántos faltan.
    if (!finale) return;
    for (let i = 0; i < ROLE.pushes.length; i++) {
      const y = 434 - i * 36;
      g.fillStyle(COLORS.ink).fillCircle(DIE.x + 160, y, 14);
      g.fillStyle(i < finale.pushes ? COLORS.good : COLORS.bubble).fillCircle(DIE.x + 160, y, 10);
    }
  }

  private timerBar(): void {
    const proof = this.proofNow();
    if (!proof || proof.kind === 'crit') return;
    const left = Math.max(0, proof.leftMs / proof.limitMs);
    const g = this.scene2d;
    g.fillStyle(COLORS.ink).fillRect(TIMER.x - 3, TIMER.y - 3, TIMER.width + 6, TIMER.height + 6);
    g.fillStyle(left < 0.3 ? COLORS.timerLow : COLORS.timer);
    g.fillRect(TIMER.x, TIMER.y, TIMER.width * left, TIMER.height);
  }

  /** Puntos de lo que se lleva y lo que falta. */
  private dots(progress: number, needed: number, y: number): void {
    const g = this.scene2d;
    for (let i = 0; i < needed; i++) {
      const x = DIE.x + (i - (needed - 1) / 2) * 26;
      g.fillStyle(COLORS.ink).fillCircle(x, y, 10);
      g.fillStyle(i < progress ? COLORS.good : COLORS.bubble, i < progress ? 1 : 0.4);
      g.fillCircle(x, y, 7);
    }
  }

  private drawBugProof(): void {
    const proof = this.proofNow();
    this.bug.setVisible(proof?.kind === 'attack');
    if (proof?.kind !== 'attack') return;
    const at = bugAt(proof.elapsedMs, proof.id);
    const squash = this.hitMs / 180;
    this.bug
      .setPosition(at.x, at.y)
      .setScale(1 + 0.35 * squash, 1 - 0.3 * squash)
      .setRotation(Math.sin(this.timeMs / 90) * 0.15);
    this.dots(proof.progress, proof.needed, TIMER.y + 28);
  }

  private drawChest(): void {
    const proof = this.proofNow();
    if (proof?.kind !== 'open') return;
    const g = this.scene2d;
    drawBox(g, { x: 448, y: 306, width: 360, height: 186 }, 0x8a5232, 18);
    g.fillStyle(0x6b3a22).fillRect(454, 398, 348, 14);
    for (const x of [466, 776]) g.fillStyle(COLORS.counterEdge).fillRect(x, 312, 14, 174);
    for (let bolt = 0; bolt < BOLTS.y.length; bolt++) {
      const y = BOLTS.y[bolt]!;
      const open = bolt < proof.progress;
      const current = bolt === proof.progress;
      g.fillStyle(COLORS.ink).fillRoundedRect(BOLTS.x - 32, y - 18, BOLTS.travel + 64, 36, 18);
      const at = knobAt(bolt, open ? 1 : current ? this.boltAmount : 0);
      if (current) {
        // Flechas hacia donde se tira.
        g.lineStyle(5, COLORS.flour, 0.8);
        for (let i = 0; i < 3; i++) {
          const x = BOLTS.x + 70 + i * 44 + ((this.timeMs / 12) % 22);
          g.lineBetween(x, y - 9, x + 11, y).lineBetween(x + 11, y, x, y + 9);
        }
      }
      g.fillStyle(COLORS.ink).fillCircle(at.x, at.y, 34);
      g.fillStyle(open ? COLORS.good : current ? COLORS.coin : 0x7d8288).fillCircle(at.x, at.y, 29);
      g.fillStyle(COLORS.flour, 0.6).fillCircle(at.x - 9, at.y - 9, 7);
      g.fillStyle(COLORS.ink).fillRect(at.x - 3, at.y - 16, 6, 32);
    }
  }

  private drawRunes(): void {
    const proof = this.proofNow();
    for (const number of this.runeNumbers) number.setVisible(proof?.kind === 'spell');
    if (proof?.kind !== 'spell') return;
    const g = this.scene2d;
    const points = proof.slots.map((slot) => RUNES[slot]!);
    g.lineStyle(10, COLORS.ink);
    for (let i = 1; i < proof.progress; i++)
      g.lineBetween(points[i - 1]!.x, points[i - 1]!.y, points[i]!.x, points[i]!.y);
    g.lineStyle(5, 0x9be0d0);
    for (let i = 1; i < proof.progress; i++)
      g.lineBetween(points[i - 1]!.x, points[i - 1]!.y, points[i]!.x, points[i]!.y);
    for (const [i, { x, y }] of points.entries()) {
      const done = i < proof.progress;
      const shake = this.wrongMs > 0 ? Math.sin(this.timeMs / 18) * 6 : 0;
      g.fillStyle(COLORS.ink).fillCircle(x + shake, y, 39);
      g.fillStyle(done ? 0x4f8a80 : this.wrongMs > 0 ? COLORS.button : 0x5b6470);
      g.fillCircle(x + shake, y, 34);
      if (i === proof.progress) {
        g.lineStyle(4, COLORS.coin).strokeCircle(x, y, 44 + Math.sin(this.timeMs / 110) * 3);
      }
      this.runeNumbers[i]!.setText(String(i + 1)).setPosition(x + shake, y);
    }
  }

  private drawFumble(): void {
    const proof = this.proofNow();
    for (const [i, piece] of this.debris.entries()) {
      // Cada cosa por su columna y a su ritmo, dando vueltas.
      piece
        .setVisible(proof?.kind === 'fumble')
        .setPosition([420, 850, 745][i]!, 200 + ((this.timeMs / (3 + i) + i * 130) % 380))
        .setRotation(this.timeMs / (260 + i * 90));
    }
    if (proof?.kind !== 'fumble') return;
    const g = this.scene2d;
    // Todo se viene abajo: polvo y cascotes cayendo por la mesa.
    for (let i = 0; i < 16; i++) {
      const x = 370 + ((i * 137) % 520);
      const y = 232 + ((this.timeMs / (2 + (i % 3)) + i * 71) % 270);
      g.fillStyle(COLORS.ink).fillRect(x - 3, y - 3, 14 + (i % 4) * 5, 12);
      g.fillStyle(i % 2 ? COLORS.counterEdge : 0x8a5232).fillRect(x, y, 8 + (i % 4) * 5, 6);
    }
    const size = 62 - (this.hitMs / 180) * 12;
    g.fillStyle(COLORS.ink).fillCircle(DIE.x, 396, size + 6);
    g.fillStyle(COLORS.button).fillCircle(DIE.x, 396, size);
    g.lineStyle(6, COLORS.flour).strokeCircle(
      DIE.x,
      396,
      size * 0.55 + Math.sin(this.timeMs / 60) * 5,
    );
    this.dots(proof.progress, proof.needed, 482);
  }

  private drawPigeonFlight(dtMs: number): void {
    const { pigeon } = this.game;
    const warning = this.warning.clear();
    this.warningMark.setVisible(false);
    const flap = Math.sin(this.timeMs / 50);
    if (this.sent) {
      this.sent.ms += dtMs;
      const t = Math.min(1, this.sent.ms / FLY_MS);
      const { from } = this.sent;
      this.pigeon.flap(flap);
      this.pigeon.root
        .setVisible(true)
        .setPosition(from.x + (GIANT.x - from.x) * t, from.y + (GIANT.y - from.y) * t)
        .setRotation(-t * 12)
        .setScale(1 + t * 0.3);
      if (t === 1) {
        this.burst(GIANT, 14, [0x9aa2ad, COLORS.flour]);
        this.sent = undefined;
      }
      return;
    }
    if (!pigeon) {
      this.pigeon.root.setVisible(false);
      return;
    }
    if (pigeon.flight === null) {
      // El aviso: el camino a puntos y una admiración donde va a salir.
      for (let i = 1; i <= 10; i++) {
        const { x, y } = pigeonAt(i / 10);
        warning.fillStyle(COLORS.ink).fillCircle(x, y, 7);
        warning.fillStyle(COLORS.coin, i / 10 <= pigeon.warn ? 1 : 0.45).fillCircle(x, y, 4);
      }
      const start = pigeonAt(0);
      warning.fillStyle(COLORS.ink).fillCircle(start.x, start.y, 27);
      warning.fillStyle(COLORS.button).fillCircle(start.x, start.y, 22);
      this.pigeon.root.setVisible(false);
      this.warningMark
        .setVisible(true)
        .setPosition(start.x, start.y)
        .setScale(1 + 0.25 * Math.sin(this.timeMs / 60));
      return;
    }
    const at = pigeon.held && this.heldPigeon ? this.heldPigeon : pigeonAt(pigeon.flight);
    this.pigeon.flap(pigeon.held ? Math.sin(this.timeMs / 25) : flap);
    this.pigeon.root
      .setVisible(true)
      .setPosition(at.x, at.y)
      .setRotation(pigeon.held ? Math.sin(this.timeMs / 40) * 0.3 : -0.25)
      .setScale(1);
    // Un aro: se puede coger.
    warning.lineStyle(4, pigeon.held ? COLORS.good : COLORS.timerLow, 0.9);
    warning.strokeCircle(at.x, at.y, 46 + Math.sin(this.timeMs / 90) * 3);
  }

  private drawHandTrick(): void {
    const { finale } = this.game;
    this.hand.setVisible(!!finale);
    if (!finale) return;
    const poke = Math.sin((this.pokeMs / 260) * Math.PI);
    const peek = finale.state === 'teeter' ? Math.sin(this.timeMs / 110) * 7 : 0;
    this.hand.setPosition(DIE.x - 128 + poke * 40 + peek, DIE.y + 34).setRotation(-0.12);
  }

  private drawBits(dtMs: number): void {
    const g = this.bits.clear();
    for (const bit of this.particles) {
      bit.ageMs += dtMs;
      bit.vy += 0.0011 * dtMs;
      bit.x += bit.vx * dtMs;
      bit.y += bit.vy * dtMs;
      const size = bit.size * Math.max(0, 1 - bit.ageMs / 900);
      g.fillStyle(COLORS.ink).fillRect(bit.x - 2, bit.y - 2, size + 4, size + 4);
      g.fillStyle(bit.color).fillRect(bit.x, bit.y, size, size);
    }
    this.particles = this.particles.filter(({ ageMs }) => ageMs < 900);
  }
}
