/** Pinta «Ramen contra ventanas». No decide nada: enseña lo que dice `Ramen`. */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { es } from '../../i18n/es';
import type { Point, Rect } from '../../ui/coords';
import { drawBox, INK_TEXT } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import { drawBowlBack, drawBowlFront, drawInBowl, drawIngredient } from './art';
import {
  BOWL,
  BUTTONS,
  CLOSE,
  closeRect,
  DIALOG,
  NOTE,
  POPUP,
  popupRect,
  TRAY,
  cellRect,
  centerOf,
} from './layout';
import { INGREDIENTS, RAMEN, type Ingredient, type Popup, type Ramen } from './logic';

type G = Phaser.GameObjects.Graphics;
type Text = Phaser.GameObjects.Text;

const PAPER = 0xf4ead8;
const WOOD = 0x9e6038;
const WOOD_DARK = 0x6b3a22;
const WINDOW = 0xd9d4cc;
const TITLE_BARS = [0x3f5f9e, 0x7a4a9e, 0x2f7d74, 0xb04a34] as const;
const GREY = 0xa79f96;
const BLUE = 0x2a4fb0;
const POP_MS = 320;
const SHOUT_MS = 800;
const FLY_MS = 500;
const HUNG_MS = 1_600;
const CLOSE_MS = 180;
/** El tamaño de los iconos de «luego» en la nota. */
const SMALL = 0.56;

const inOrder: readonly Ingredient[] = [
  'broth',
  'nori',
  'noodles',
  'pork',
  'egg',
  'naruto',
  'scallion',
];

interface PopupView {
  box: Phaser.GameObjects.Container;
  frame: G;
  title: Text;
  body: Text;
  close: Phaser.GameObjects.Container;
  id: number;
  /** Desde que ha salido. */
  ageMs: number;
}

export class RamenView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly front: Phaser.GameObjects.Container;
  private readonly tray: G;
  private readonly icons = new Map<Ingredient, Phaser.GameObjects.Container>();
  /** Lo que se golpea, encima del cuenco. */
  private readonly workIcons = new Map<Ingredient, Phaser.GameObjects.Container>();
  private readonly noteIcons = new Map<Ingredient, Phaser.GameObjects.Container>();
  private readonly inBowl = new Map<Ingredient, G>();
  private readonly note: G;
  private readonly nowLabel: Text;
  private readonly laterLabel: Text;
  private readonly nextName: Text;
  private readonly todo: Text;
  private readonly rays: G;
  private readonly fx: G;
  private readonly count: Text;
  private readonly windows: PopupView[];
  private readonly closing: G;
  private readonly warning: Text;
  private readonly dialog: G;
  private readonly dialogTitle: Text;
  private readonly question: Text;
  private readonly answers: [Text, Text];
  private readonly dragged = new Map<Ingredient, Phaser.GameObjects.Container>();
  private readonly screen: G;
  private readonly screenText: Text;
  private readonly shoutText: Text;
  private readonly popMs = new Map<Ingredient, number>();
  private closed: { rect: Rect; ms: number }[] = [];
  private flying: { ingredient: Ingredient; ms: number } | undefined;
  private drag: { ingredient: Ingredient; at: Point } | undefined;
  private timeMs = 0;
  private shoutMs = 0;
  private shakeMs = 0;
  private hitMs = 0;
  private hungMs = 0;

  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly game: Ramen,
  ) {
    const graphics = () => scene.add.graphics();
    const text = (size: number, color = INK_TEXT) =>
      addText(scene, 0, 0, '', {
        fontFamily: 'monospace',
        fontStyle: 'bold',
        fontSize: `${size}px`,
        color,
        align: 'center',
      }).setOrigin(0.5);
    const sticker = (size: number, color = '#f7dcc0') =>
      text(size, color).setStroke(INK_TEXT, size > 30 ? 10 : 6);
    const icon = (ingredient: Ingredient) => {
      const g = graphics();
      drawIngredient(g, ingredient);
      return scene.add.container(0, 0, [g]);
    };
    const names = es.boss.informatico.names;

    this.note = graphics();
    this.nowLabel = text(14).setText(es.boss.informatico.now).setPosition(384, 158);
    this.laterLabel = text(14).setText(es.boss.informatico.later).setPosition(762, 160);
    this.nextName = text(30).setPosition(540, 182);
    this.todo = text(18, '#b0321f').setPosition(540, 220);

    this.tray = graphics();
    const labels: Text[] = [];
    for (const ingredient of INGREDIENTS) {
      const art = icon(ingredient);
      const label = text(12).setText(names[ingredient]).setPosition(0, 34);
      art.add(label);
      labels.push(label);
      this.icons.set(ingredient, art);
      this.noteIcons.set(ingredient, icon(ingredient));
      this.workIcons.set(ingredient, icon(ingredient).setVisible(false));
      this.dragged.set(ingredient, icon(ingredient).setVisible(false));
    }

    this.rays = graphics();
    const back = graphics();
    drawBowlBack(back);
    for (const ingredient of inOrder) {
      // El origen en el centro del cuenco, para que al entrar bote en su sitio.
      const g = graphics().setPosition(BOWL.x, BOWL.y);
      drawInBowl(g.translateCanvas(-BOWL.x, -BOWL.y), ingredient);
      this.inBowl.set(ingredient, g);
    }
    const front = graphics();
    drawBowlFront(front);
    this.fx = graphics();
    this.count = sticker(30).setPosition(BOWL.x, 500);

    this.root = scene.add
      .container(0, 0, [
        this.note,
        this.nowLabel,
        this.laterLabel,
        this.nextName,
        this.todo,
        ...this.noteIcons.values(),
        this.tray,
        ...this.icons.values(),
        this.rays,
        back,
        ...this.inBowl.values(),
        front,
        this.fx,
        ...this.workIcons.values(),
        this.count,
      ])
      .setDepth(depth);

    this.windows = Array.from({ length: RAMEN.maxPopups }, () => {
      const frame = graphics();
      const title = text(17, '#f7dcc0').setOrigin(0, 0.5);
      const body = text(17).setWordWrapWidth(POPUP.width - 76);
      const cross = graphics();
      drawBox(
        cross,
        { x: -CLOSE / 2, y: -CLOSE / 2, width: CLOSE, height: CLOSE },
        COLORS.button,
        8,
      );
      cross.lineStyle(7, COLORS.flour);
      cross.lineBetween(-11, -11, 11, 11).lineBetween(-11, 11, 11, -11);
      const close = scene.add.container(0, 0, [cross]);
      const box = scene.add.container(0, 0, [frame, title, body, close]).setVisible(false);
      return { box, frame, title, body, close, id: 0, ageMs: 0 };
    });
    this.closing = graphics();
    this.warning = sticker(24, '#e0c060')
      .setPosition(BOWL.x, 438)
      .setText(es.boss.informatico.full);
    this.dialog = graphics();
    this.dialogTitle = text(18, '#f7dcc0').setText(es.boss.informatico.dialogTitle);
    this.dialogTitle.setPosition(DIALOG.x + DIALOG.width / 2, DIALOG.y + 25);
    this.question = text(30)
      .setWordWrapWidth(DIALOG.width - 40)
      .setPosition(DIALOG.x + DIALOG.width / 2, DIALOG.y + 112);
    this.answers = [text(40), text(40)];
    this.screen = graphics();
    this.screenText = text(34, '#f7dcc0').setPosition(628, 330);
    this.shoutText = sticker(44, '#e0c060');

    this.front = scene.add
      .container(0, 0, [
        ...this.windows.map(({ box }) => box),
        this.closing,
        this.warning,
        this.dialog,
        this.dialogTitle,
        this.question,
        ...this.answers,
        ...this.dragged.values(),
        this.screen,
        this.screenText,
        this.shoutText,
      ])
      // Por delante del informático, que también está en la mesa.
      .setDepth(depth + 4);
    this.setVisible(false);
  }

  setVisible(visible: boolean): void {
    this.root.setVisible(visible);
    this.front.setVisible(visible);
  }

  added(ingredient: Ingredient): void {
    this.popMs.set(ingredient, POP_MS);
  }

  /** Sale volando del cuenco. */
  removed(ingredient: Ingredient): void {
    this.flying = { ingredient, ms: 0 };
  }

  wrong(): void {
    this.shakeMs = 320;
    this.hitMs = RAMEN.stunMs;
    this.shout(es.boss.informatico.wrong, { x: BOWL.x, y: 300 });
  }

  dodged(popup: Popup): void {
    const rect = closeRect(popup);
    this.shout(es.boss.informatico.dodged, centerOf(rect), 450);
  }

  popupClosed(popup: Popup): void {
    this.closed.push({ rect: popupRect(popup), ms: 0 });
  }

  crashed(popups: readonly Popup[]): void {
    for (const popup of popups) this.popupClosed(popup);
    this.shakeMs = 500;
    this.hitMs = RAMEN.stunMs;
  }

  hung(): void {
    this.hungMs = HUNG_MS;
    this.shakeMs = 400;
  }

  completed(): void {
    this.shout(es.boss.informatico.final, { x: 628, y: 210 }, 1_600);
  }

  /** El ingrediente que lleva el dedo; sin punto, vuelve a la bandeja. */
  setDrag(drag: { ingredient: Ingredient; at: Point } | undefined): void {
    this.drag = drag;
  }

  shout(text: string, at: Point, ms = SHOUT_MS): void {
    this.shoutText.setText(text).setPosition(at.x, at.y);
    this.shoutMs = ms;
  }

  update(dtMs: number, playing: boolean): void {
    this.timeMs += dtMs;
    this.shakeMs = Math.max(0, this.shakeMs - dtMs);
    this.hitMs = Math.max(0, this.hitMs - dtMs);
    const shake = this.shakeMs > 0 ? Math.sin(this.timeMs / 14) * 6 : 0;
    this.root.setX(shake);
    this.drawNote(playing);
    this.drawTray(playing);
    this.drawBowl(dtMs, playing);
    this.drawWindows(dtMs, playing);
    this.drawDialog(playing);
    this.drawDrag();
    this.clearTable();
    this.drawScreen(dtMs);

    this.shoutMs = Math.max(0, this.shoutMs - dtMs);
    this.shoutText
      .setVisible(this.shoutMs > 0)
      .setAlpha(Math.min(1, this.shoutMs / 200))
      .setRotation(-0.07);
  }

  /** Acabada la pelea, se recogen la nota y la bandeja: queda el ramen. */
  private clearTable(): void {
    if (this.game.phase !== 'ended') return;
    for (const item of [
      this.note,
      this.nowLabel,
      this.laterLabel,
      this.nextName,
      this.todo,
      this.tray,
      ...this.noteIcons.values(),
      ...this.icons.values(),
    ])
      item.setVisible(false);
  }

  private drawNote(playing: boolean): void {
    const { game } = this;
    const g = this.note.clear();
    drawBox(g, NOTE, PAPER, 10);
    const { next, work } = game;
    drawBox(g, { x: 334, y: 168, width: 100, height: 76 }, 0xffe9a8, 8);
    // La cinta adhesiva.
    g.fillStyle(COLORS.counterEdge, 0.8).fillRect(590, NOTE.y - 4, 72, 14);
    g.lineStyle(3, COLORS.ink, 0.35).lineBetween(646, 156, 646, 240);
    const pulse = 1 + 0.06 * Math.sin(this.timeMs / 140);
    this.nextName.setText(next ? es.boss.informatico.names[next] : '');
    this.todo.setText(
      !next ? '' : work ? es.boss.informatico.gestures[work.gesture] : es.boss.informatico.drag,
    );
    this.todo.setScale(work && playing ? pulse * 1.05 : 1);
    const upcoming = game.order.slice(game.pieces + 1);
    for (const [ingredient, art] of this.noteIcons) {
      const later = upcoming.indexOf(ingredient);
      art.setVisible(ingredient === next || later >= 0);
      if (ingredient === next) art.setPosition(384, 206).setScale(pulse);
      // En dos filas de tres.
      else if (later >= 0)
        art.setPosition(690 + (later % 3) * 74, 192 + Math.floor(later / 3) * 38).setScale(SMALL);
    }
    this.laterLabel.setVisible(upcoming.length > 0);
    this.nowLabel.setVisible(!!next);
  }

  private drawTray(playing: boolean): void {
    const { game } = this;
    const g = this.tray.clear();
    drawBox(g, TRAY, WOOD, 14);
    const busy = playing && (game.work !== null || game.stunned);
    for (const [slot, ingredient] of game.tray.entries()) {
      const rect = cellRect(slot);
      const { x, y, width, height } = rect;
      g.fillStyle(WOOD_DARK).fillRoundedRect(x + 4, y + 4, width - 8, height - 8, 10);
      if (!ingredient) continue;
      g.fillStyle(PAPER).fillRoundedRect(x + 7, y + 7, width - 14, height - 14, 8);
      const at = centerOf(rect);
      this.icons
        .get(ingredient)!
        .setPosition(at.x, at.y - 7)
        .setScale(0.9)
        .setAlpha(this.drag?.ingredient === ingredient ? 0.25 : busy ? 0.45 : 1);
    }
  }

  private drawBowl(dtMs: number, playing: boolean): void {
    const { game } = this;
    const present = game.order.slice(0, game.pieces);
    const work = game.work;
    for (const [ingredient, art] of this.inBowl) {
      const popMs = Math.max(0, (this.popMs.get(ingredient) ?? 0) - dtMs);
      this.popMs.set(ingredient, popMs);
      const bounce = Math.sin((popMs / POP_MS) * Math.PI);
      const pouring = work?.ingredient === ingredient && ingredient === 'broth';
      art.setVisible(present.includes(ingredient) || (pouring && work.progress > 0));
      art
        .setPosition(BOWL.x, BOWL.y - bounce * 20)
        .setScale(pouring ? 0.3 + 0.7 * work.progress : 1 + 0.12 * bounce);
    }
    if (this.flying) {
      this.flying.ms += dtMs;
      const t = this.flying.ms / FLY_MS;
      if (t >= 1) this.flying = undefined;
      else
        this.inBowl
          .get(this.flying.ingredient)!
          .setVisible(true)
          .setPosition(BOWL.x + t * 260, BOWL.y - Math.sin(t * Math.PI) * 130)
          .setScale(1 - t * 0.5);
    }

    const g = this.fx.clear();
    const done = game.result?.completed;
    for (const art of this.workIcons.values()) art.setVisible(false);
    if (work) this.drawWork(g, work);
    // Humo cuando ya hay caldo.
    if (present.includes('broth')) {
      g.lineStyle(5, COLORS.smoke, 0.5);
      for (const dx of [-60, 0, 52]) {
        const points = Array.from({ length: 6 }, (_, i) => {
          const rise = i * 9 + ((this.timeMs / 30) % 9);
          return new Phaser.Math.Vector2(
            BOWL.x + dx + Math.sin(this.timeMs / 260 + i * 0.9 + dx) * 8,
            BOWL.y - 34 - rise,
          );
        });
        g.strokePoints(points);
      }
    }
    if (playing && this.hitMs > 0) {
      g.lineStyle(20, COLORS.ink);
      g.lineBetween(BOWL.x - 46, 310, BOWL.x + 46, 402).lineBetween(
        BOWL.x + 46,
        310,
        BOWL.x - 46,
        402,
      );
      g.lineStyle(10, COLORS.button);
      g.lineBetween(BOWL.x - 46, 310, BOWL.x + 46, 402).lineBetween(
        BOWL.x + 46,
        310,
        BOWL.x - 46,
        402,
      );
    }
    // Mientras se arrastra, el cuenco llama.
    if (this.drag) {
      g.lineStyle(5, COLORS.coin, 0.9);
      g.strokeEllipse(BOWL.x, BOWL.y, BOWL.rx * 2 + 22, BOWL.ry * 2 + 22);
    }
    this.count
      .setText(`${game.pieces}/${game.total}`)
      .setScale(1 + 0.3 * Math.sin((Math.max(0, ...this.popMs.values()) / POP_MS) * Math.PI));

    this.rays.clear();
    if (!done) return;
    this.rays.fillStyle(COLORS.coin, 0.5);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + this.timeMs / 2600;
      const at = (offset: number) => ({
        x: BOWL.x + Math.cos(angle + offset) * 150,
        y: 376 + Math.sin(angle + offset) * 132,
      });
      const [a, b] = [at(-0.12), at(0.12)];
      this.rays.fillTriangle(BOWL.x, 376, a.x, a.y, b.x, b.y);
    }
  }

  /** El gesto pendiente, sobre el cuenco: qué hacer y cuánto falta. */
  private drawWork(g: G, work: NonNullable<Ramen['work']>): void {
    const { x } = BOWL;
    const y = 304;
    const beat = Math.sin(this.timeMs / 110);
    if (work.ingredient !== 'broth' && work.gesture !== 'stir') {
      // Lo que se golpea, encima del cuenco.
      const art = this.workIcons.get(work.ingredient)!.setVisible(true);
      g.fillStyle(PAPER, 0.92).fillCircle(x, y + 26, 54);
      g.lineStyle(4, COLORS.ink).strokeCircle(x, y + 26, 54);
      const squash = 1 + 0.1 * Math.sin(work.progress * 40);
      g.fillStyle(COLORS.button, 0.35).fillCircle(x, y + 26, 50 * work.progress);
      // Los golpes que lleva.
      g.lineStyle(5, COLORS.ink);
      for (let i = 0; i < Math.round(work.progress * RAMEN.recipe[work.ingredient].needed); i++)
        g.lineBetween(x - 40 + i * 14, y - 12, x - 30 + i * 14, y + 8);
      art.setPosition(x, y + 26).setScale(squash);
    }
    if (work.gesture === 'stir') {
      for (const side of [-1, 1]) {
        const tip = x + side * (108 + beat * 10);
        g.fillStyle(COLORS.ink);
        g.fillTriangle(tip + side * 8, y + 48, tip - side * 26, y + 20, tip - side * 26, y + 76);
        g.fillStyle(COLORS.coin);
        g.fillTriangle(tip, y + 48, tip - side * 22, y + 29, tip - side * 22, y + 67);
      }
    }
    if (work.gesture === 'hold') {
      g.lineStyle(6, COLORS.coin, 0.9).strokeCircle(x, BOWL.y, 36 + beat * 6);
      g.fillStyle(0xd98a2b, 0.9).fillRect(x - 6, 268, 12, work.progress > 0 ? 70 : 0);
    }
    const bar = { x: x - 110, y: 262, width: 220, height: 24 };
    drawBox(g, bar, PAPER, 8);
    g.fillStyle(COLORS.button).fillRect(bar.x + 5, bar.y + 5, 210 * work.progress, 14);
  }

  private drawWindows(dtMs: number, playing: boolean): void {
    const { popups, crash } = this.game;
    for (const [i, view] of this.windows.entries()) {
      const popup = popups[i];
      view.box.setVisible(!!popup);
      if (!popup) {
        view.id = 0;
        continue;
      }
      const rect = popupRect(popup);
      const target = centerOf(closeRect(popup));
      if (view.id !== popup.id) {
        view.id = popup.id;
        view.ageMs = 0;
        this.paintWindow(view, popup);
        view.close.setPosition(
          target.x - rect.x - rect.width / 2,
          target.y - rect.y - rect.height / 2,
        );
      }
      view.ageMs += dtMs;
      const grow = Math.min(1, view.ageMs / CLOSE_MS);
      const center = centerOf(rect);
      const tremble = playing && crash !== null ? Math.sin(this.timeMs / 20 + i) * 3 : 0;
      view.box.setPosition(center.x + tremble, center.y).setScale(0.6 + 0.4 * grow);
      // La X corre a su esquina nueva.
      const to = { x: target.x - center.x, y: target.y - center.y };
      const k = Math.min(1, dtMs / 45);
      view.close.x += (to.x - view.close.x) * k;
      view.close.y += (to.y - view.close.y) * k;
    }
    const g = this.closing.clear();
    for (const item of this.closed) {
      item.ms += dtMs;
      const t = item.ms / CLOSE_MS;
      if (t >= 1) continue;
      const { x, y, width, height } = item.rect;
      g.lineStyle(5, COLORS.ink, 1 - t);
      g.strokeRect(x + (width * t) / 2, y + (height * t) / 2, width * (1 - t), height * (1 - t));
    }
    this.closed = this.closed.filter(({ ms }) => ms < CLOSE_MS);
    const danger = playing && crash !== null;
    this.warning.setVisible(danger).setScale(1 + 0.1 * Math.sin(this.timeMs / 70));
    if (danger) {
      // La cuenta atrás, alrededor de la mesa.
      g.lineStyle(8, COLORS.button, 0.5 + 0.5 * Math.sin(this.timeMs / 70));
      g.strokeRect(316, 140, 624, 380);
      g.fillStyle(COLORS.ink).fillRect(BOWL.x - 102, 456, 204, 12);
      g.fillStyle(COLORS.timerLow).fillRect(BOWL.x - 100, 458, 200 * crash, 8);
    }
  }

  private paintWindow(view: PopupView, popup: Popup): void {
    const { width, height } = POPUP;
    const [x, y] = [-width / 2, -height / 2];
    const { title, body } = es.boss.informatico.popups[popup.text]!;
    const g = view.frame.clear();
    g.fillStyle(COLORS.ink, 0.35).fillRoundedRect(x + 6, y + 8, width, height, 10);
    drawBox(g, { x, y, width, height }, WINDOW, 10);
    g.fillStyle(TITLE_BARS[popup.text % TITLE_BARS.length]!).fillRect(x + 4, y + 4, width - 8, 34);
    g.lineStyle(3, COLORS.ink).lineBetween(x + 4, y + 38, x + width - 4, y + 38);
    // El título se aparta de la X, esté donde esté.
    view.title.setText(title).setPosition(x + 66, y + 21);
    view.body.setText(body).setPosition(0, 18);
  }

  private drawDialog(playing: boolean): void {
    const { finale } = this.game;
    const g = this.dialog.clear();
    const show = !!finale && playing;
    this.dialogTitle.setVisible(show);
    this.question.setVisible(show);
    for (const answer of this.answers) answer.setVisible(show);
    if (!show) return;
    g.fillStyle(COLORS.ink, 0.5).fillRect(316, 140, 624, 380);
    drawBox(g, DIALOG, WINDOW, 14);
    g.fillStyle(BLUE).fillRect(DIALOG.x + 4, DIALOG.y + 4, DIALOG.width - 8, 42);
    this.question.setText(finale.question.text);
    this.question.setScale(finale.ready ? 1 : 1.12);
    // Cuánto queda, y por qué pregunta va.
    const bar = { x: DIALOG.x + 30, y: DIALOG.y + 178, width: DIALOG.width - 60, height: 22 };
    drawBox(g, bar, PAPER, 8);
    g.fillStyle(finale.progress > 0.65 ? COLORS.timerLow : COLORS.timer);
    g.fillRect(bar.x + 5, bar.y + 5, (bar.width - 10) * (1 - finale.progress), 12);
    for (let i = 0; i < finale.total; i++) {
      g.fillStyle(COLORS.ink).fillCircle(
        DIALOG.x + DIALOG.width / 2 - 30 + i * 30,
        DIALOG.y + 64,
        9,
      );
      if (i < finale.index)
        g.fillStyle(COLORS.good).fillCircle(
          DIALOG.x + DIALOG.width / 2 - 30 + i * 30,
          DIALOG.y + 64,
          6,
        );
    }
    for (const [i, rect] of BUTTONS.entries()) {
      const yes = (i === 0) === finale.yesFirst;
      const right = yes === finale.question.yes;
      const label = this.answers[i]!.setText(
        yes ? es.boss.informatico.yes : es.boss.informatico.no,
      );
      // La trampa: el bueno, gris y pequeñito; el malo, grande, verde y dando saltos.
      const bait = finale.trap && !right;
      const shy = finale.trap && right;
      const grow = bait ? 4 + Math.sin(this.timeMs / 100) * 4 : 0;
      const box = shy
        ? { x: rect.x + 30, y: rect.y + 18, width: rect.width - 60, height: rect.height - 36 }
        : {
            x: rect.x - grow,
            y: rect.y - grow,
            width: rect.width + grow * 2,
            height: rect.height + grow * 2,
          };
      drawBox(g, box, shy ? GREY : bait ? COLORS.good : COLORS.timer, 14);
      const at = centerOf(rect);
      label.setPosition(at.x, at.y).setScale(shy ? 0.65 : 1);
    }
  }

  private drawDrag(): void {
    for (const [ingredient, art] of this.dragged) {
      const active = this.drag?.ingredient === ingredient;
      art.setVisible(active);
      if (active) art.setPosition(this.drag!.at.x, this.drag!.at.y - 10).setScale(1.25);
    }
  }

  /** La pantalla azul: se quita sola para que se vea la mesa en la despedida. */
  private drawScreen(dtMs: number): void {
    this.hungMs = Math.max(0, this.hungMs - dtMs);
    const g = this.screen.clear();
    this.screenText.setVisible(this.hungMs > 0);
    if (this.hungMs <= 0) return;
    const alpha = Math.min(1, this.hungMs / 250);
    g.fillStyle(COLORS.ink, alpha).fillRect(312, 136, 632, 388);
    g.fillStyle(BLUE, alpha).fillRect(318, 142, 620, 376);
    this.screenText
      .setText(`${es.boss.informatico.hung}\n\n${es.boss.informatico.hungHint}`)
      .setWordWrapWidth(560)
      .setAlpha(alpha);
  }
}
