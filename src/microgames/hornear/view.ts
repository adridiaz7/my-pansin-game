import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { ProductId } from '../../core/recipes';
import type { Oven, Piece } from './logic';

/**
 * Dibujo de "Hornear": un horno de piedra con una pieza con cara en cada boca. Lee la lógica y la pinta:
 * aquí no se decide nada. Las medidas son de un diseño de 388 px de alto con el origen en su centro; si la
 * zona es más baja (hora punta), se encoge entero.
 */

type Graphics = Phaser.GameObjects.Graphics;
type Mood = 'asleep' | 'ready' | 'angry' | 'burnt' | 'happy' | 'startled';

const PALETTE = {
  stone: 0x7c7876,
  stoneLight: 0xa09a92,
  stoneDark: 0x5e5a5e,
  inside: 0x2c2a2c,
  ember: 0x7a2a20,
  flame: 0xb04a34,
  flameCore: 0xe0c060,
  dough: 0xf7dcc0,
  almost: 0xecb891,
  golden: 0xc4924f,
  toasted: 0xa8743e,
  burnt: 0x3a2219,
  paper: 0x7c9cb0,
  paperDark: 0x547088,
  smoke: 0xa09a92,
  smokeDark: 0x5e5a5e,
  tongue: 0xb04a34,
};

const DESIGN_HEIGHT = 388;
const INK = 5;
const MOUTH = { spacing: 266, radius: 118, bottom: 148, archY: 18, frame: 14 };
const BODY = { top: -186, bottom: 188, side: 140 };
/** Donde reposa cada pieza, y a dónde va al sacarla: encima de su boca. */
const REST_Y = 72;
const SHELF = { y: -148, scale: 0.44, durationMs: 220 };
const COMPLAINT_MS = 450;

/** Forma de cada producto, alrededor del centro de la pieza, y altura de su cara. */
const LOOKS: Partial<Record<ProductId, { faceY: number; draw(g: Graphics, color: number): void }>> =
  {
    barra: {
      faceY: 14,
      draw(g, color) {
        blob(g, color, -104, -4, 208, 74, 37);
        g.lineStyle(INK, COLORS.ink);
        for (const x of [-82, -60, 60, 82]) g.lineBetween(x - 9, 46, x + 9, 16);
      },
    },
    magdalena: {
      faceY: -16,
      draw(g, color) {
        const cup = points([
          [-60, 10],
          [60, 10],
          [44, 70],
          [-44, 70],
        ]);
        g.fillStyle(PALETTE.paper).fillPoints(cup, true);
        g.lineStyle(4, PALETTE.paperDark);
        for (let i = -2; i <= 2; i++) g.lineBetween(i * 22, 14, i * 16, 68);
        g.lineStyle(INK, COLORS.ink).strokePoints(cup, true, true);
        g.fillStyle(color).fillEllipse(0, -16, 164, 100);
        g.fillStyle(0xffffff, 0.2).fillEllipse(-34, -48, 46, 12);
        g.lineStyle(INK, COLORS.ink).strokeEllipse(0, -16, 164, 100);
      },
    },
    tarta: {
      faceY: -4,
      draw(g, color) {
        blob(g, color, -92, -36, 184, 92, 24);
        // La miga del borde, para que se vea que es un piso de la tarta.
        g.lineStyle(3, COLORS.ink, 0.45).lineBetween(-84, 38, 84, 38);
        const tin = points([
          [-106, 36],
          [106, 36],
          [90, 70],
          [-90, 70],
        ]);
        g.fillStyle(PALETTE.paperDark).fillPoints(tin, true);
        g.lineStyle(4, COLORS.ink, 0.5);
        for (let i = -3; i <= 3; i++) g.lineBetween(i * 27, 42, i * 24, 66);
        g.lineStyle(INK, COLORS.ink).strokePoints(tin, true, true);
      },
    },
  };

/** Productos que sabe preparar: los que tienen forma. */
export const PRODUCTS = Object.keys(LOOKS) as ProductId[];

export class OvenView {
  /** La boca de cada pieza, en píxeles de juego: lo que se puede tocar. */
  readonly targets: Phaser.Geom.Rectangle[];
  private readonly root: Phaser.GameObjects.Container;
  private readonly fires: Graphics[];
  private readonly breads: Graphics[];
  private readonly effects: Graphics;
  private readonly smoke: Graphics;
  private readonly xs: number[];
  private readonly taken: boolean[];
  private readonly look: NonNullable<(typeof LOOKS)[ProductId]>;
  private finished = false;

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    product: ProductId,
    count: number,
  ) {
    this.look = LOOKS[product]!;
    const scale = Math.min(1, area.height / DESIGN_HEIGHT);
    this.xs = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * MOUTH.spacing);
    this.taken = this.xs.map(() => false);
    this.targets = this.xs.map((x) => {
      const half = MOUTH.radius + MOUTH.frame;
      const top = MOUTH.archY - half;
      return new Phaser.Geom.Rectangle(
        area.centerX + (x - half) * scale,
        area.centerY + top * scale,
        half * 2 * scale,
        (BODY.bottom - top) * scale,
      );
    });

    const body = scene.add.graphics();
    this.drawOven(body);
    this.fires = this.xs.map(() => scene.add.graphics());
    this.breads = this.xs.map((x) => scene.add.graphics().setPosition(x, REST_Y));
    this.effects = scene.add.graphics();
    this.smoke = scene.add.graphics();
    this.root = scene.add
      .container(area.centerX, area.centerY, [
        body,
        ...this.fires,
        ...this.breads,
        this.effects,
        this.smoke,
      ])
      .setScale(scale);
  }

  /** `timeMs` es tiempo de juego, para que las llamas se paren con la pausa. */
  draw(oven: Oven, timeMs: number): void {
    if (this.finished) return;
    const effects = this.effects.clear();
    const smoke = this.smoke.clear();
    oven.pieces.forEach((piece, i) => {
      const x = this.xs[i]!;
      this.drawFire(this.fires[i]!, x, piece, timeMs + i * 137);
      if (piece.state === 'out') this.takeOut(i);
      this.drawBread(i, piece, this.moodOf(piece), timeMs);
      if (piece.state === 'golden') sparkle(effects, x, timeMs);
      if (piece.state === 'raw') snore(effects, x, timeMs + i * 400);
      if (piece.flare === 'warning') alarm(effects, x, timeMs);
      if (piece.smoked && piece.state !== 'out') cloud(smoke, x, timeMs);
    });
  }

  /** Última pose. Se anima con tweens: a partir de aquí ya no habrá `update`. */
  finish(oven: Oven, success: boolean): void {
    this.draw(oven, 0);
    this.finished = true;
    this.effects.clear();
    this.smoke.clear();
    oven.pieces.forEach((piece, i) => {
      const bread = this.breads[i]!;
      if (success) {
        this.drawBread(i, piece, 'happy', 0);
        this.scene.tweens.add({
          targets: bread,
          y: SHELF.y - 12,
          delay: SHELF.durationMs + i * 60,
          duration: 110,
          yoyo: true,
          repeat: 1,
        });
        return;
      }
      if (piece.state === 'burnt') puffs(this.effects, this.xs[i]!);
      const guilty = piece.state === 'burnt' || piece.complaintMs === 0;
      this.drawBread(
        i,
        piece,
        piece.state === 'burnt' ? 'burnt' : guilty ? 'angry' : 'startled',
        0,
      );
      if (guilty) {
        this.scene.tweens.add({
          targets: bread,
          x: bread.x + 9,
          duration: 50,
          yoyo: true,
          repeat: 4,
        });
      }
    });
  }

  destroy(): void {
    for (const bread of this.breads) this.scene.tweens.killTweensOf(bread);
    this.root.destroy();
  }

  private takeOut(index: number): void {
    if (this.taken[index]) return;
    this.taken[index] = true;
    this.scene.tweens.add({
      targets: this.breads[index]!,
      y: SHELF.y,
      scale: SHELF.scale,
      duration: SHELF.durationMs,
      // Sin rebote: al pasarse del destino, la pieza se saldría de la zona por arriba.
      ease: 'Cubic.easeOut',
    });
  }

  private moodOf(piece: Piece): Mood {
    if (piece.state === 'out') return 'happy';
    if (piece.complaintMs < COMPLAINT_MS) return 'angry';
    if (piece.state === 'burnt') return 'burnt';
    return piece.state === 'golden' ? 'ready' : 'asleep';
  }

  private drawOven(g: Graphics): void {
    const count = this.xs.length;
    const half = ((count - 1) * MOUTH.spacing) / 2 + BODY.side + 12;
    const corners = { tl: 90, tr: 90, bl: 14, br: 14 };
    const height = BODY.bottom - BODY.top;
    g.fillStyle(PALETTE.stone).fillRoundedRect(-half, BODY.top, half * 2, height, corners);
    // Juntas de la piedra.
    g.lineStyle(4, PALETTE.stoneDark);
    for (let row = 0; row < 6; row++) {
      const y = BODY.top + 62 + row * 48;
      g.lineBetween(-half + 6, y, half - 6, y);
      for (let x = -half + 50 + (row % 2) * 45; x < half - 20; x += 90) {
        g.lineBetween(x, y, x, y + 44);
      }
    }
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-half, BODY.top, half * 2, height, corners);
    for (const x of this.xs) {
      const outer = arch(x, MOUTH.radius + MOUTH.frame);
      g.fillStyle(PALETTE.stoneLight).fillPoints(outer, true);
      g.lineStyle(INK, COLORS.ink).strokePoints(outer, true, true);
      for (let i = 1; i < 8; i++) {
        const angle = Math.PI + (Math.PI * i) / 8;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        g.lineStyle(3, COLORS.ink).lineBetween(
          x + cos * MOUTH.radius,
          MOUTH.archY + sin * MOUTH.radius,
          x + cos * (MOUTH.radius + MOUTH.frame),
          MOUTH.archY + sin * (MOUTH.radius + MOUTH.frame),
        );
      }
      const inner = arch(x, MOUTH.radius);
      g.fillStyle(PALETTE.inside).fillPoints(inner, true);
      g.lineStyle(INK, COLORS.ink).strokePoints(inner, true, true);
    }
    const ledge = [-half, MOUTH.bottom, half * 2, BODY.bottom - MOUTH.bottom, 10] as const;
    g.fillStyle(PALETTE.stoneLight).fillRoundedRect(...ledge);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(...ledge);
  }

  private drawFire(g: Graphics, x: number, piece: Piece, timeMs: number): void {
    g.clear();
    g.fillStyle(PALETTE.ember).fillRect(x - 108, MOUTH.bottom - 14, 216, 11);
    const gone = piece.state === 'out';
    const base = gone ? 16 : 30;
    const height =
      piece.flare === 'none' || gone
        ? base
        : piece.flare === 'warning'
          ? 100 + 55 * Math.abs(Math.sin(timeMs / 40))
          : 145;
    for (let i = 0; i < 6; i++) {
      const cx = x - 90 + i * 36;
      const h = height * (0.65 + 0.35 * Math.abs(Math.sin(timeMs / 110 + i * 1.7)));
      const y = MOUTH.bottom - 4;
      g.fillStyle(PALETTE.flame).fillTriangle(cx - 17, y, cx + 17, y, cx, y - h);
      g.fillStyle(PALETTE.flameCore).fillTriangle(cx - 8, y, cx + 8, y, cx, y - h * 0.55);
    }
  }

  private drawBread(index: number, piece: Piece, mood: Mood, timeMs: number): void {
    const g = this.breads[index]!.clear();
    this.look.draw(g, toneOf(piece.progress));
    drawFace(g, this.look.faceY, mood, timeMs);
  }
}

function toneOf(progress: number): number {
  if (progress >= 2) return PALETTE.burnt;
  // El salto de tono al llegar a 1 es parte de la señal de "ya".
  if (progress < 1) return mix(PALETTE.dough, PALETTE.almost, progress);
  return mix(PALETTE.golden, PALETTE.toasted, (progress - 1) / 0.3);
}

function drawFace(g: Graphics, y: number, mood: Mood, timeMs: number): void {
  g.lineStyle(INK, COLORS.ink);
  for (const side of [-1, 1]) {
    const x = side * 24;
    if (mood === 'asleep' || mood === 'happy') {
      // Dormida: arco hacia abajo. Contenta: hacia arriba.
      g.beginPath();
      if (mood === 'asleep') g.arc(x, y - 4, 11, 0.15 * Math.PI, 0.85 * Math.PI);
      else g.arc(x, y + 6, 11, 1.15 * Math.PI, 1.85 * Math.PI);
      g.strokePath();
      continue;
    }
    const radius = mood === 'angry' ? 12 : 16;
    g.fillStyle(0xffffff).fillCircle(x, y, radius);
    g.strokeCircle(x, y, radius);
    if (mood === 'burnt') {
      g.lineBetween(x - 8, y - 8, x + 8, y + 8).lineBetween(x - 8, y + 8, x + 8, y - 8);
      continue;
    }
    g.fillStyle(COLORS.ink).fillCircle(x, y, mood === 'startled' ? 4 : 7);
    if (mood === 'angry') g.lineBetween(x + side * 14, y - 22, x - side * 12, y - 11);
  }
  const mouth = y + 27;
  if (mood === 'ready') {
    const open = 15 + Math.abs(Math.sin(timeMs / 90)) * 4;
    g.fillStyle(COLORS.ink)
      .slice(0, mouth - 7, open, 0, Math.PI)
      .fillPath();
    g.fillStyle(PALETTE.tongue).fillEllipse(0, mouth + 3, 14, 7);
  } else if (mood === 'happy') {
    g.beginPath();
    g.arc(0, mouth - 10, 13, 0.15 * Math.PI, 0.85 * Math.PI).strokePath();
  } else if (mood === 'asleep') {
    g.fillStyle(COLORS.ink).fillCircle(0, mouth, 5);
  } else {
    g.fillStyle(COLORS.ink).fillEllipse(0, mouth + 2, mood === 'angry' ? 30 : 18, 18);
    g.fillStyle(PALETTE.tongue).fillEllipse(0, mouth + 7, 12, 6);
  }
}

/** Estrellas que botan alrededor de una pieza en su punto. */
function sparkle(g: Graphics, x: number, timeMs: number): void {
  const spots = [
    [-86, -28],
    [86, -28],
    [-48, -62],
    [48, -62],
  ] as const;
  spots.forEach(([dx, dy], i) => {
    const size = 11 + Math.abs(Math.sin(timeMs / 110 + i)) * 7;
    const star = Array.from({ length: 8 }, (_, k) => {
      const angle = (k / 8) * Math.PI * 2;
      const radius = k % 2 ? size * 0.38 : size;
      return new Phaser.Math.Vector2(
        x + dx + Math.cos(angle) * radius,
        REST_Y + dy + Math.sin(angle) * radius,
      );
    });
    g.fillStyle(PALETTE.flameCore).fillPoints(star, true);
    g.lineStyle(3, COLORS.ink).strokePoints(star, true, true);
  });
}

/** Las "z" de una pieza que aún duerme. */
function snore(g: Graphics, x: number, timeMs: number): void {
  for (let i = 0; i < 2; i++) {
    const rise = (timeMs / 1100 + i / 2) % 1;
    const size = 7 + rise * 8;
    const [zx, zy] = [x + 46 + rise * 30, REST_Y - 46 - rise * 50];
    g.lineStyle(4, PALETTE.dough, 1 - rise);
    g.lineBetween(zx, zy, zx + size, zy);
    g.lineBetween(zx + size, zy, zx, zy + size);
    g.lineBetween(zx, zy + size, zx + size, zy + size);
  }
}

/** Aviso de llamarada: un triángulo con una exclamación. */
function alarm(g: Graphics, x: number, timeMs: number): void {
  const y = -52 + Math.sin(timeMs / 40) * 4;
  const triangle = [x, y - 34, x - 34, y + 24, x + 34, y + 24] as const;
  g.fillStyle(PALETTE.flameCore).fillTriangle(...triangle);
  g.lineStyle(INK, COLORS.ink).strokeTriangle(...triangle);
  g.lineStyle(8, COLORS.ink).lineBetween(x, y - 12, x, y + 6);
  g.fillStyle(COLORS.ink).fillCircle(x, y + 16, 5);
}

/** Nube que tapa una boca entera. */
function cloud(g: Graphics, x: number, timeMs: number): void {
  const puffsAt = [
    [-70, 24, 54],
    [0, 4, 62],
    [70, 24, 54],
    [-68, 108, 56],
    [0, 96, 70],
    [68, 108, 56],
  ] as const;
  const place = ([dx, dy, radius]: readonly [number, number, number], i: number) =>
    [x + dx + Math.sin(timeMs / 130 + i) * 5, dy + Math.cos(timeMs / 170 + i) * 4, radius] as const;
  // Primero todos los bordes y después los rellenos: queda un solo contorno.
  puffsAt.forEach((puff, i) => {
    const [cx, cy, radius] = place(puff, i);
    g.fillStyle(COLORS.ink).fillCircle(cx, cy, radius + INK);
  });
  puffsAt.forEach((puff, i) => {
    const [cx, cy, radius] = place(puff, i);
    g.fillStyle(PALETTE.smoke).fillCircle(cx, cy, radius);
  });
  g.lineStyle(INK, PALETTE.smokeDark);
  for (const [dx, dy] of [
    [-48, 50],
    [30, 34],
    [6, 112],
  ] as const) {
    g.beginPath();
    g.arc(x + dx, dy, 20, Math.PI * 0.1, Math.PI * 1.1).strokePath();
  }
}

/** Humo negro sobre una pieza quemada. */
function puffs(g: Graphics, x: number): void {
  for (const [dx, dy, radius] of [
    [-58, -26, 20],
    [-30, -56, 26],
    [46, -34, 22],
    [62, -72, 16],
  ] as const) {
    g.fillStyle(PALETTE.smokeDark).fillCircle(x + dx, REST_Y + dy - 20, radius);
    g.lineStyle(4, COLORS.ink).strokeCircle(x + dx, REST_Y + dy - 20, radius);
  }
}

/** Rectángulo redondeado con relleno, brillo arriba a la izquierda y contorno de tinta. */
function blob(
  g: Graphics,
  color: number,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  g.fillStyle(color).fillRoundedRect(x, y, width, height, radius);
  g.fillStyle(0xffffff, 0.2).fillRoundedRect(x + radius * 0.6, y + 7, width * 0.4, 9, 4);
  g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x, y, width, height, radius);
}

/** Boca de horno: medio círculo sobre dos paredes rectas. */
function arch(x: number, radius: number): Phaser.Math.Vector2[] {
  const curve = Array.from({ length: 25 }, (_, i) => {
    const angle = Math.PI + (Math.PI * i) / 24;
    return new Phaser.Math.Vector2(
      x + Math.cos(angle) * radius,
      MOUTH.archY + Math.sin(angle) * radius,
    );
  });
  return [
    new Phaser.Math.Vector2(x - radius, MOUTH.bottom),
    ...curve,
    new Phaser.Math.Vector2(x + radius, MOUTH.bottom),
  ];
}

const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => new Phaser.Math.Vector2(x, y));

function mix(from: number, to: number, amount: number): number {
  const { r, g, b } = Phaser.Display.Color.Interpolate.ColorWithColor(
    Phaser.Display.Color.ValueToColor(from),
    Phaser.Display.Color.ValueToColor(to),
    100,
    Phaser.Math.Clamp(amount, 0, 1) * 100,
  );
  return Phaser.Display.Color.GetColor(r, g, b);
}
