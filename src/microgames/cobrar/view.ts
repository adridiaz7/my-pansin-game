import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { es } from '../../i18n/es';
import { addText } from '../../ui/text';
import { HAND, type Change, type Coin, type Point } from './logic';

/**
 * Dibujo de "¡Cobra!": una manaza con un billetón, monedas con cara y el ticket con la cuenta. Todo por
 * código y provisional. Lee la lógica y la pinta: aquí no se decide nada.
 */

type Graphics = Phaser.GameObjects.Graphics;
type Text = Phaser.GameObjects.Text;
type Mood = 'calm' | 'scream' | 'happy';

const PALETTE = {
  skin: 0xecb891,
  skinDark: 0xd38f6a,
  sleeve: 0x547088,
  cuff: 0xf7dcc0,
  bill: 0x8fae5a,
  billDark: 0x6f8c45,
  paper: 0xf7dcc0,
  target: 0xe0c060,
  over: 0xb04a34,
  done: 0x8fae5a,
  tray: 0x54321f,
  button: 0x547088,
  spray: 0x7c9cb0,
  white: 0xffffff,
};
/** Relleno y borde interior de cada moneda. */
const METALS: Record<number, readonly [number, number]> = {
  1: [0xc4924f, 0x8c5a32],
  2: [0xc9c4bc, 0x7c7876],
  5: [0xe0c060, 0xa07a26],
  [-1]: [0xf7dcc0, 0xa09a92],
};

const INK = 5;
const TICKET = { x: 14, y: 14, width: 280, height: 150 };
const TRAY = { x: 270, width: 390, height: 74, bottom: 8, coinScale: 0.62 };
const GHOST_MS = 1300;
const SHAKE = { px: 16, ms: 450 };
const FLY_MS = 420;
/** "¡ACHÍS!": lo que se queda en pantalla tras aparecer. */
const ACHOO_MS = 500;
/** La moneda del dedo fantasma: sin cifra, para no decir cuál hay que coger. */
const BLANK = -1;

/** Una moneda: el disco con su cara y, encima, la cifra. */
interface Token {
  root: Phaser.GameObjects.Container;
  disc: Graphics;
  mood: Mood;
  value: number;
  radius: number;
}

export class ChangeView {
  private readonly tray: Graphics;
  private readonly arm: Graphics;
  private readonly stacks: Graphics;
  private readonly ticket: Graphics;
  private readonly now: Text;
  private readonly slash: Text;
  private readonly goal: Text;
  private readonly bill: Text;
  private readonly spray: Graphics;
  private readonly finger: Graphics;
  private readonly tokens = new Map<string, Token>();
  private readonly extras: (Graphics | Text | Token['root'])[] = [];
  private ghost: Token | undefined;
  private sneezes = 0;
  private sneezeAtMs = -Infinity;
  private grabbed = false;
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
  ) {
    // El orden en que se crean es el orden en que se pintan.
    this.tray = scene.add.graphics();
    this.arm = scene.add.graphics();
    this.bill = this.text(0, 0, '500', 40, '#1e130f').setDepth(1);
    this.stacks = scene.add.graphics().setDepth(2);
    this.ticket = scene.add.graphics().setDepth(2);
    this.now = this.text(0, 0, '0', 84, '#1e130f').setDepth(3);
    this.slash = this.text(0, 0, '/', 60, '#7c7876').setDepth(3);
    this.goal = this.text(0, 0, '', 84, '#1e130f').setDepth(3);
    this.spray = scene.add.graphics().setDepth(20);
    this.finger = scene.add.graphics().setDepth(22);
  }

  draw(change: Change, timeMs: number): void {
    if (this.finished) return;
    if (change.sneezes > this.sneezes) {
      this.sneezes = change.sneezes;
      this.sneezeAtMs = timeMs;
      this.scatter();
      this.achoo(change);
    }
    const since = timeMs - this.sneezeAtMs;
    const shake = since < SHAKE.ms ? Math.sin(since / 25) * SHAKE.px * (1 - since / SHAKE.ms) : 0;
    this.grabbed ||= change.held !== undefined;

    const hx = this.area.x + change.hand.x + shake;
    const hy = this.area.y + change.hand.y;
    this.drawArm(hx, hy, timeMs, change.variant === 0 && change.total === 0);
    this.drawSpray(hx, hy, since);
    this.drawTicket(change, since < SHAKE.ms);
    if (change.variant === 0) this.drawStacks(change);
    else this.drawTray(change);
    this.drawCoins(change, shake, timeMs);
    this.drawGhost(change, timeMs);
  }

  /** Remate: la caja hace "cling" o la mano se lo lleva todo. Ya no habrá `update`. */
  finish(change: Change, success: boolean): void {
    // Antes de dar por terminado, la moneda que ha cerrado la cuenta tiene que verse en su sitio.
    this.draw(change, this.sneezeAtMs + SHAKE.ms);
    this.finished = true;
    this.finger.clear();
    this.spray.clear();
    this.ghost?.root.setVisible(false);
    this.drawTicket(change, !success, success);
    const hx = this.area.x + change.hand.x;
    const hy = this.area.y + change.hand.y;
    if (success) {
      for (const token of this.tokens.values()) {
        this.face(token, 'happy');
        this.scene.tweens.add({
          targets: token.root,
          y: token.root.y - 14,
          duration: 140,
          yoyo: true,
          ease: 'Sine.easeOut',
        });
      }
      this.burst(hx, hy);
      return;
    }
    // Se acabó la paciencia: la mano arrambla con todas las monedas.
    this.stacks.clear();
    for (const token of this.tokens.values()) {
      this.face(token, 'scream');
      this.scene.tweens.add({
        targets: token.root,
        x: hx,
        y: hy,
        scale: 0.2,
        angle: 200,
        alpha: 0,
        duration: FLY_MS,
        // Sin carrerilla ('Back'): hacia atrás, las del montón se saldrían de la zona.
        ease: 'Cubic.easeIn',
      });
    }
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    const drawn = [
      this.tray,
      this.arm,
      this.bill,
      this.stacks,
      this.ticket,
      this.now,
      this.slash,
      this.goal,
      this.spray,
      this.finger,
    ];
    const coins = [...this.tokens.values()].map((token) => token.root);
    if (this.ghost) coins.push(this.ghost.root);
    for (const object of [...drawn, ...coins, ...this.extras]) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  private text(x: number, y: number, content: string, size: number, color: string): Text {
    return addText(this.scene, x, y, content, {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color,
    }).setOrigin(0.5);
  }

  /** La manaza: manga que baja desde arriba a la derecha, el billetón y la palma abierta. */
  private drawArm(hx: number, hy: number, timeMs: number, beckon: boolean): void {
    const g = this.arm.clear();
    const top = this.area.y + 6;
    const right = (x: number) => Math.min(x, this.area.right - 6);
    const points = (list: readonly (readonly [number, number])[]) =>
      list.map(([x, y]) => new Phaser.Math.Vector2(right(x), y));
    const shape = (color: number, list: readonly (readonly [number, number])[]) => {
      const path = points(list);
      g.fillStyle(color).fillPoints(path, true);
      g.lineStyle(INK, COLORS.ink).strokePoints(path, true, true);
    };

    shape(PALETTE.sleeve, [
      [hx + 150, hy - 50],
      [hx + 215, top],
      [hx + 330, top],
      [hx + 245, hy + 25],
    ]);
    shape(PALETTE.cuff, [
      [hx + 140, hy - 62],
      [hx + 180, hy - 82],
      [hx + 268, hy + 14],
      [hx + 225, hy + 45],
    ]);
    // El billetón, ridículamente grande, asoma por detrás de la palma.
    shape(PALETTE.bill, [
      [hx - 130, top + 14],
      [hx + 150, top],
      [hx + 160, hy - 20],
      [hx - 120, hy - 6],
    ]);
    g.lineStyle(3, PALETTE.billDark).strokeRect(hx - 112, top + 22, 250, hy - top - 40);
    g.fillStyle(PALETTE.billDark).fillCircle(hx - 76, top + 40, 17);
    g.fillCircle(hx + 104, top + 36, 17);
    this.bill.setPosition(hx + 14, top + 32).setAngle(-3);

    // Cuatro dedos gordos a la izquierda, tamborileando de impaciencia mientras no hay nada.
    for (let i = 0; i < 4; i++) {
      const tap = beckon ? Math.max(0, Math.sin(timeMs / 110 - i * 0.9)) * 9 : 0;
      const y = hy - 62 + i * 37 - tap;
      const x = hx - 204 + Math.abs(i - 1.5) * 12;
      g.fillStyle(PALETTE.skin).fillRoundedRect(x, y, 100, 36, 18);
      g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x, y, 100, 36, 18);
      g.lineStyle(3, PALETTE.skinDark).strokeRoundedRect(x + 8, y + 9, 24, 18, 8);
    }
    g.fillStyle(PALETTE.skin).fillRoundedRect(hx - 160, hy - 66, 350, 154, 66);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(hx - 160, hy - 66, 350, 154, 66);
    // El pulgar, por delante.
    g.fillStyle(PALETTE.skin).fillRoundedRect(hx + 40, hy + 58, 150, 42, 21);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(hx + 40, hy + 58, 150, 42, 21);
    g.lineStyle(3, PALETTE.skinDark);
    g.beginPath();
    g.arc(hx + 10, hy + 6, 70, 0.35, 1.5);
    g.strokePath();
  }

  private drawTicket(change: Change, alarm: boolean, done = false): void {
    const x = this.area.x + TICKET.x;
    const y = this.area.y + TICKET.y;
    const { width, height } = TICKET;
    const g = this.ticket.clear();
    g.fillStyle(COLORS.ink, 0.35).fillRoundedRect(x + 6, y + 6, width, height, 16);
    g.fillStyle(done ? PALETTE.done : PALETTE.paper).fillRoundedRect(x, y, width, height, 16);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x, y, width, height, 16);

    const over = change.variant === 1 && change.total > change.target;
    const middle = y + 62;
    this.now
      .setText(String(change.total))
      .setColor(alarm || over ? '#b04a34' : '#1e130f')
      .setPosition(x + 62, middle);
    this.slash.setPosition(x + 130, middle);
    // La cifra que hay que juntar, subrayada en mostaza para que sea lo primero que se ve.
    g.fillStyle(PALETTE.target).fillRoundedRect(x + 156, y + 14, 112, 96, 20);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x + 156, y + 14, 112, 96, 20);
    this.goal.setText(String(change.target)).setPosition(x + 212, middle);

    // La misma cuenta en barra: la raya es la meta. Con monedas de más, se pasa de largo.
    const [bx, by, bw] = [x + 18, y + 120, width - 36];
    const full = Math.max(change.target, change.variant === 1 ? change.target + 8 : 0);
    const share = Math.min(1, change.total / full);
    g.fillStyle(COLORS.ink).fillRoundedRect(bx, by, bw, 18, 9);
    if (share > 0) {
      g.fillStyle(over ? PALETTE.over : PALETTE.done);
      g.fillRoundedRect(bx + 3, by + 3, Math.max(12, (bw - 6) * share), 12, 6);
    }
    const mark = bx + 3 + (bw - 6) * (change.target / full);
    g.fillStyle(PALETTE.target).fillRect(Math.min(mark, bx + bw - 6) - 3, by - 5, 6, 28);
  }

  /** Los montones: dos cantos por debajo de cada moneda dan a entender que no se acaban. */
  private drawStacks(change: Change): void {
    const g = this.stacks.clear();
    for (const { x, y, radius, value } of change.coins) {
      const [fill, rim] = METALS[value] ?? [PALETTE.button, PALETTE.button];
      const cx = this.area.x + x;
      const cy = this.area.y + y;
      g.fillStyle(COLORS.ink, 0.3).fillEllipse(cx, cy + radius + 6, radius * 2.4, 20);
      if (value === 0) continue;
      for (const drop of [16, 8]) {
        g.fillStyle(rim).fillCircle(cx, cy + drop, radius);
        g.lineStyle(3, COLORS.ink).strokeCircle(cx, cy + drop, radius);
        g.fillStyle(fill, 0.4).fillCircle(cx, cy + drop, radius - 8);
      }
    }
  }

  /** La bandeja donde acaba lo que se saca, con una flecha que baja hacia ella. */
  private drawTray(change: Change): void {
    const g = this.tray.clear();
    const x = this.area.x + TRAY.x;
    const y = this.area.bottom - TRAY.height - TRAY.bottom;
    g.fillStyle(PALETTE.tray).fillRoundedRect(x, y, TRAY.width, TRAY.height, 18);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x, y, TRAY.width, TRAY.height, 18);
    if (change.removed.length > 0) return;
    const cx = x + TRAY.width / 2;
    const arrow = [
      [-20, -62],
      [20, -62],
      [20, -30],
      [44, -30],
      [0, 14],
      [-44, -30],
      [-20, -30],
    ].map(([dx, dy]) => new Phaser.Math.Vector2(cx + dx!, y + 24 + dy!));
    g.fillStyle(PALETTE.target).fillPoints(arrow, true);
    g.lineStyle(INK, COLORS.ink).strokePoints(arrow, true, true);
  }

  /** Coloca las monedas que se ven: las que se pueden coger, las ya movidas y la del dedo. */
  private drawCoins(change: Change, shake: number, timeMs: number): void {
    const used = new Set<string>();
    const show = (
      key: string,
      value: number,
      radius: number,
      at: Point,
      depth: number,
      mood: Mood = 'calm',
    ) => {
      used.add(key);
      let token = this.tokens.get(key);
      if (!token) {
        token = this.token(value, radius);
        this.tokens.set(key, token);
      }
      token.root.setPosition(at.x, at.y).setDepth(depth).setVisible(true);
      this.face(token, mood);
    };
    const onScreen = ({ x, y }: Point) => ({ x: this.area.x + x, y: this.area.y + y });
    const { held, coins } = change;

    for (const coin of coins) {
      // En la mano, la que va en el dedo ya no está en su hueco; del montón siempre queda otra.
      if (change.variant === 1 && coin.id === held?.id) continue;
      const at = onScreen(coin);
      if (change.variant === 1) at.x += shake;
      show(`coin-${coin.id}`, coin.value, coin.radius, at, 4);
    }
    // Lo metido en la mano: en dos filas, sobre la palma.
    change.placed.forEach((value, i) => {
      const at = {
        x: this.area.x + change.hand.x + shake - 100 + (i % 4) * 74 + Math.floor(i / 4) * 30,
        y: this.area.y + HAND.y - 4 + Math.floor(i / 4) * 40 + (i % 2) * 8,
      };
      show(`placed-${i}-${value}`, value, 34, at, 5 + i * 0.01, 'happy');
    });
    change.removed.forEach((value, i) => {
      const radius = 48;
      const at = {
        x: this.area.x + TRAY.x + 70 + i * 90,
        y: this.area.bottom - TRAY.bottom - TRAY.height / 2,
      };
      show(`removed-${i}-${value}`, value, radius * TRAY.coinScale, at, 4);
    });
    if (held) {
      const tremble = Math.sin(timeMs / 30) * 2;
      const at = onScreen(held);
      show(`held-${held.id}`, held.value, this.radiusOf(held), at, 21, 'scream');
      this.tokens.get(`held-${held.id}`)!.root.setAngle(tremble * 3);
    }
    for (const [key, token] of this.tokens) if (!used.has(key)) token.root.setVisible(false);
  }

  private radiusOf({ radius }: Coin): number {
    return radius * 1.06;
  }

  /**
   * Mientras no se haya cogido nada, un dedo enseña el gesto: coger, arrastrar y soltar. Solo el gesto:
   * sale siempre de en medio y con una moneda sin cifra, así no regala la respuesta.
   */
  private drawGhost(change: Change, timeMs: number): void {
    const g = this.finger.clear();
    if (this.grabbed || change.coins.length === 0) {
      this.ghost?.root.setVisible(false);
      return;
    }
    const paying = change.variant === 0;
    const from = paying
      ? { x: this.area.width / 2, y: change.coins[0]!.y }
      : { x: change.hand.x, y: change.hand.y };
    const to = paying
      ? { x: change.hand.x, y: change.hand.y + 20 }
      : { x: TRAY.x + 195, y: this.area.height - 45 };
    const t = (timeMs % GHOST_MS) / GHOST_MS;
    const slide = Phaser.Math.Easing.Sine.InOut(Phaser.Math.Clamp((t - 0.15) / 0.7, 0, 1));
    const x = this.area.x + from.x + (to.x - from.x) * slide;
    const y = this.area.y + from.y + (to.y - from.y) * slide;
    this.ghost ??= this.token(BLANK, 42);
    this.ghost.root.setPosition(x, y).setDepth(19).setAlpha(0.6).setVisible(true);

    // La mano que señala, con el índice sobre la moneda.
    const fx = Math.min(x + 30, this.area.right - 60);
    const fy = Math.min(y + 10, this.area.bottom - 74);
    const part = (px: number, py: number, w: number, h: number, r: number) => {
      g.fillStyle(PALETTE.white).fillRoundedRect(fx + px, fy + py, w, h, r);
      g.lineStyle(4, COLORS.ink).strokeRoundedRect(fx + px, fy + py, w, h, r);
    };
    part(-11, 0, 22, 46, 11);
    part(-18, 30, 56, 40, 16);
  }

  private token(value: number, radius: number): Token {
    const disc = this.scene.add.graphics();
    const children: Phaser.GameObjects.GameObject[] = [disc];
    if (value > 0) {
      children.push(this.text(0, 0, String(value), Math.round(radius * 0.95), '#1e130f'));
    }
    const root = this.scene.add.container(0, 0, children);
    const token: Token = { root, disc, mood: 'calm', value, radius };
    this.paint(token);
    return token;
  }

  private face(token: Token, mood: Mood): void {
    if (token.mood === mood) return;
    token.mood = mood;
    this.paint(token);
  }

  private paint({ disc: g, value, radius: r, mood }: Token): void {
    g.clear();
    if (value === 0) return this.paintButton(g, r);
    const [fill, rim] = METALS[value]!;
    g.fillStyle(fill).fillCircle(0, 0, r);
    g.lineStyle(r * 0.12, rim).strokeCircle(0, 0, r * 0.84);
    g.lineStyle(INK, COLORS.ink).strokeCircle(0, 0, r);
    g.fillStyle(PALETTE.white, 0.35).fillEllipse(-r * 0.5, -r * 0.45, r * 0.3, r * 0.16);
    // Ojos arriba y boca abajo; la cifra queda en medio.
    const eye = r * (mood === 'scream' ? 0.17 : 0.13);
    for (const side of [-1, 1]) {
      g.fillStyle(PALETTE.white).fillCircle(side * r * 0.26, -r * 0.56, eye);
      g.lineStyle(2, COLORS.ink).strokeCircle(side * r * 0.26, -r * 0.56, eye);
      g.fillStyle(COLORS.ink).fillCircle(side * r * 0.26, -r * 0.54, eye * 0.45);
    }
    if (mood === 'scream') {
      g.fillStyle(COLORS.ink).fillEllipse(0, r * 0.62, r * 0.4, r * 0.34);
      return;
    }
    g.lineStyle(3, COLORS.ink);
    g.beginPath();
    g.arc(
      0,
      r * (mood === 'happy' ? 0.5 : 0.76),
      r * 0.2,
      mood === 'happy' ? 0.3 : 3.6,
      mood === 'happy' ? 2.84 : 5.82,
    );
    g.strokePath();
  }

  private paintButton(g: Graphics, r: number): void {
    g.fillStyle(PALETTE.button).fillCircle(0, 0, r);
    g.lineStyle(INK, COLORS.ink).strokeCircle(0, 0, r);
    g.lineStyle(3, COLORS.ink).strokeCircle(0, 0, r * 0.7);
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as const) {
      g.fillStyle(COLORS.ink).fillCircle(x * r * 0.24, y * r * 0.24, r * 0.14);
    }
  }

  /** El estornudo: lo que había en la mano (o en la bandeja) sale volando. */
  private scatter(): void {
    const flying = [...this.tokens].filter(([key]) => /^(placed|removed)/.test(key));
    flying.forEach(([key, token], i) => {
      this.tokens.delete(key);
      this.extras.push(token.root);
      this.face(token, 'scream');
      const side = i % 2 === 0 ? -1 : 1;
      this.scene.tweens.add({
        targets: token.root,
        x: Phaser.Math.Clamp(
          token.root.x + side * (110 + i * 30),
          this.area.x + 60,
          this.area.right - 60,
        ),
        y: this.area.bottom - 60 - (i % 3) * 30,
        angle: side * 360,
        alpha: 0,
        duration: FLY_MS,
        ease: 'Quad.easeIn',
      });
    });
  }

  /** El estornudo: a la mano le sale una cara ("> <" y boca abierta) y salpica hacia abajo. */
  private drawSpray(hx: number, hy: number, since: number): void {
    const g = this.spray.clear();
    if (since >= SHAKE.ms) return;
    const grow = since / SHAKE.ms;
    const [cx, cy] = [hx - 10, hy - 4];
    for (const side of [-1, 1]) {
      const eye = cx + side * 56;
      g.lineStyle(9, COLORS.ink);
      g.lineBetween(eye + side * 20, cy - 46, eye - side * 16, cy - 30);
      g.lineBetween(eye - side * 16, cy - 30, eye + side * 20, cy - 14);
    }
    g.fillStyle(COLORS.ink).fillEllipse(cx, cy + 42, 74, 62);
    g.fillStyle(PALETTE.over).fillEllipse(cx, cy + 58, 42, 22);
    g.fillStyle(PALETTE.skinDark).fillEllipse(cx, cy - 4, 46, 34);
    g.lineStyle(4, COLORS.ink).strokeEllipse(cx, cy - 4, 46, 34);
    for (let i = 0; i < 11; i++) {
      const angle = Math.PI * (0.1 + (i * 0.8) / 10);
      const reach = 70 + grow * (90 + (i % 3) * 30);
      const x = Phaser.Math.Clamp(
        hx - 30 + Math.cos(angle) * reach * 1.7,
        this.area.x + 20,
        this.area.right - 20,
      );
      const y = hy + Math.sin(angle) * reach * 0.9;
      g.fillStyle(PALETTE.spray, 1 - grow).fillCircle(x, y, 9 + (i % 3) * 3);
      g.lineStyle(3, COLORS.ink, 1 - grow).strokeCircle(x, y, 9 + (i % 3) * 3);
    }
  }

  /** El estornudo, en letras de cómic, junto a la mano. */
  private achoo({ hand }: Change): void {
    const word = this.text(
      this.area.x + Phaser.Math.Clamp(hand.x - 60, 200, this.area.width - 200),
      this.area.y + this.area.height * 0.62,
      es.cobrar.achoo,
      76,
      '#f7dcc0',
    )
      .setStroke('#1e130f', 14)
      .setAngle(-8)
      .setDepth(24)
      .setScale(0.3);
    this.extras.push(word);
    this.scene.tweens.add({ targets: word, scale: 1, duration: 130, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: word, alpha: 0, delay: ACHOO_MS, duration: 150 });
  }

  private burst(x: number, y: number): void {
    const stars = this.scene.add.graphics().setPosition(x, y).setDepth(23).setScale(0.5);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const [sx, sy] = [Math.cos(angle) * 150, Math.sin(angle) * 70];
      const star = Array.from({ length: 10 }, (_, k) => {
        const a = (k / 10) * Math.PI * 2;
        const length = k % 2 === 0 ? 20 : 8;
        return new Phaser.Math.Vector2(sx + Math.cos(a) * length, sy + Math.sin(a) * length);
      });
      stars.fillStyle(PALETTE.target).fillPoints(star, true);
      stars.lineStyle(3, COLORS.ink).strokePoints(star, true, true);
    }
    this.extras.push(stars);
    this.scene.tweens.add({ targets: stars, scale: 1, duration: 220, ease: 'Back.easeOut' });
  }
}
