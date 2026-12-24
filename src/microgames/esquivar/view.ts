import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Dodge } from './logic';

/**
 * Dibujo de "¡Esquiva!": el payaso, las tartas y la cara del aprendiz, todo por código hasta que haya
 * imágenes. Lee la lógica y la pinta: aquí no se decide nada. El reloj de las muecas es `elapsedMs`,
 * así se paran con la pausa.
 */

const PALETTE = {
  cream: 0xf7dcc0,
  white: 0xfff6ea,
  skin: 0xe8b08a,
  sick: 0xa9b86a,
  red: 0xb04a34,
  darkRed: 0x7a2a20,
  orange: 0xd9772e,
  yellow: 0xe0c060,
  purple: 0x6a4a78,
  crust: 0xc4924f,
  tin: 0x9a948c,
  mouth: 0x45170f,
};
const INK = 4;
/** La cara del aprendiz: el radio con que se dibuja y lo que se encoge para no tapar al payaso. */
const FACE_R = 50;
const FACE_SCALE = 0.88;
const PIE_R = 44;
/** El payaso: altura de su cabeza y radio. */
const CLOWN = { y: 98, r: 44 };

type Mood = 'calm' | 'scared' | 'happy' | 'pied';
type ClownMood = 'angry' | 'throwing' | 'tease' | 'laugh' | 'pied';
type G = Phaser.GameObjects.Graphics;

export class DodgeView {
  private readonly stains: G;
  private readonly arrows: G;
  private readonly counter: G;
  private readonly clown: G;
  private readonly mark: G;
  private readonly face: G;
  private readonly pie: G;
  private readonly extras: G[] = [];
  private stained = 0;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
  ) {
    // El orden en que se crean es el orden en que se pintan.
    this.stains = scene.add.graphics();
    this.arrows = scene.add.graphics();
    this.counter = scene.add.graphics();
    this.clown = scene.add.graphics();
    this.mark = scene.add.graphics();
    this.face = scene.add.graphics();
    this.pie = scene.add.graphics();
  }

  draw(dodge: Dodge): void {
    const { phase, progress, elapsedMs } = dodge;
    const flying = phase === 'flight' || phase === 'back';
    this.drawArrows(dodge);
    this.drawCounter(dodge);
    this.drawClown(
      dodge,
      phase === 'flight' && progress < 0.4 ? 'throwing' : phase === 'feint' ? 'tease' : 'angry',
    );
    this.drawMark(dodge);
    this.drawFace(dodge, dodge.locked || (flying && progress > 0.5) ? 'scared' : 'calm');
    this.drawPie(dodge);
    // La que ha pasado de largo se estrella en el suelo.
    const landed = dodge.dodged - (phase === 'revenge' || phase === 'done' ? 1 : 0);
    if (landed > this.stained) {
      this.stained = landed;
      const x = this.x(dodge.aimX, 70);
      const y = this.area.y + dodge.height - 34 * dodge.scale;
      drawSplat(this.stains, x, y, 34 * dodge.scale, 0.45, elapsedMs);
    }
  }

  /** Remate: tartazo en tu cara o en la del payaso. Ya no habrá `update`, así que se mueve con tweens. */
  finish(dodge: Dodge): void {
    this.draw(dodge);
    this.mark.clear();
    this.pie.clear();
    this.arrows.clear();
    const s = dodge.scale;
    const won = !dodge.splatted;
    this.drawClown(dodge, won ? 'pied' : 'laugh');
    this.drawFace(dodge, won ? 'happy' : 'pied');
    const x = won ? this.area.centerX : this.x(dodge.faceX, 80);
    const y = this.area.y + (won ? CLOWN.y : dodge.height / s - 138) * s;

    // La nata estalla, con lo que asoma de quien la recibe.
    const burst = this.extra(x, y).setScale(s);
    drawSplat(burst, 0, 0, won ? 54 : 58, 1, 0);
    drawPeeking(burst, won);
    this.pop(burst, 0.3 * s, s);
    // Los goterones siguen cayendo.
    for (const [dx, length] of [
      [-34, 46],
      [6, 66],
      [36, 38],
    ] as const) {
      const drip = this.extra(x + dx * s, y + 30 * s);
      drip.fillStyle(COLORS.ink).fillRoundedRect(-10, -4, 20, length + 8, 10);
      drip.fillStyle(PALETTE.white).fillRoundedRect(-6, 0, 12, length, 6);
      drip.setScale(s, 0);
      this.tween(drip, { scaleY: s, delay: 180, duration: 500, ease: 'Sine.easeIn' });
    }

    const tin = this.extra(x, y);
    tin.fillStyle(PALETTE.tin).fillEllipse(0, 0, 80 * s, 52 * s);
    tin.lineStyle(INK, COLORS.ink).strokeEllipse(0, 0, 80 * s, 52 * s);
    tin.strokeEllipse(0, 0, 52 * s, 32 * s);
    this.tween(tin, {
      // Resbala hacia un lado, para no taparte si has ganado.
      x: this.x(x - this.area.x + dodge.hand * 120 * s, 60),
      y: Math.min(this.area.bottom - 46 * s, y + 120 * s),
      angle: won ? -70 : 70,
      delay: 220,
      duration: 500,
      ease: 'Bounce.easeOut',
    });
    // Pegotes por todas partes.
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2 + 0.3;
      const blob = this.extra(x, y);
      blob.fillStyle(PALETTE.white).fillCircle(0, 0, (7 + (i % 3) * 4) * s);
      blob.lineStyle(3, COLORS.ink).strokeCircle(0, 0, (7 + (i % 3) * 4) * s);
      this.tween(blob, {
        x: this.x(x - this.area.x + Math.cos(angle) * (130 + (i % 2) * 70) * s, 24),
        y: Phaser.Math.Clamp(
          y + Math.sin(angle) * 110 * s,
          this.area.y + 20,
          this.area.bottom - 20,
        ),
        duration: 350,
        ease: 'Cubic.easeOut',
      });
    }
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const object of [
      this.stains,
      this.arrows,
      this.counter,
      this.clown,
      this.mark,
      this.face,
      this.pie,
      ...this.extras,
    ]) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  /** Horizontal en pantalla, sin que nada asome fuera de la zona. */
  private x(x: number, half: number): number {
    return this.area.x + Phaser.Math.Clamp(x, half, this.area.width - half);
  }

  private extra(x: number, y: number): G {
    const g = this.scene.add.graphics().setPosition(x, y);
    this.extras.push(g);
    return g;
  }

  private tween(target: G, config: Omit<Phaser.Types.Tweens.TweenBuilderConfig, 'targets'>): void {
    this.scene.tweens.add({ targets: target, ...config });
  }

  private pop(target: G, from: number, to: number): void {
    target.setScale(from);
    this.tween(target, { scale: to, duration: 220, ease: 'Back.easeOut' });
  }

  /** Las flechas de "pon aquí el dedo", bajo la cara. */
  private drawArrows(dodge: Dodge): void {
    const g = this.arrows.clear();
    if (dodge.thrown > 1) return;
    const nudge = Math.abs(Math.sin(dodge.elapsedMs / 160)) * 10;
    const y = this.area.y + dodge.height - 36 * dodge.scale;
    for (const side of [-1, 1]) {
      const from = this.x(dodge.faceX, 130) + side * (44 + nudge);
      const points = [
        [0, -9],
        [30, -9],
        [30, -21],
        [56, 0],
        [30, 21],
        [30, 9],
        [0, 9],
      ].map(([px, py]) => new Phaser.Math.Vector2(from + side * px!, y + py! * dodge.scale));
      g.fillStyle(PALETTE.yellow).fillPoints(points, true);
      g.lineStyle(INK, COLORS.ink).strokePoints(points, true, true);
    }
  }

  /** Las tartas que quedan; la de vuelta, con su flecha. */
  private drawCounter(dodge: Dodge): void {
    const g = this.counter.clear();
    for (let i = 0; i < dodge.pies; i++) {
      const [x, y] = [this.area.x + 34 + i * 48, this.area.y + 30];
      const used = i < dodge.thrown;
      g.fillStyle(used ? PALETTE.tin : PALETTE.crust).fillEllipse(x, y + 6, 38, 18);
      g.lineStyle(3, COLORS.ink).strokeEllipse(x, y + 6, 38, 18);
      if (!used) {
        g.fillStyle(PALETTE.white).fillCircle(x, y, 11).strokeCircle(x, y, 11);
        g.fillStyle(PALETTE.red).fillCircle(x, y - 9, 5);
      }
      if (i < dodge.pies - 1) continue;
      // Ida y vuelta.
      g.lineStyle(4, COLORS.ink).beginPath();
      g.arc(x, y + 4, 25, 0.5, Math.PI - 0.5).strokePath();
      g.fillStyle(COLORS.ink).fillTriangle(x - 29, y + 12, x - 16, y + 12, x - 24, y + 24);
    }
  }

  private drawClown(dodge: Dodge, mood: ClownMood): void {
    const { scale: s, elapsedMs, phase, progress, hand } = dodge;
    const r = CLOWN.r;
    const shake = mood === 'laugh' || mood === 'tease' ? Math.sin(elapsedMs / 35) * 4 : 0;
    const g = this.clown.clear().setPosition(this.area.centerX + shake, this.area.y + CLOWN.y * s);
    g.setScale(s);
    const blob = (color: number, x: number, y: number, radius: number) => {
      g.fillStyle(color).fillCircle(x, y, radius);
      g.lineStyle(INK, COLORS.ink).strokeCircle(x, y, radius);
    };
    // Traje y gorguera.
    g.fillStyle(PALETTE.purple).fillRoundedRect(-58, 30, 116, 66, 24);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-58, 30, 116, 66, 24);
    blob(PALETTE.yellow, 0, 70, 8);
    for (let i = -3; i <= 3; i++) blob(PALETTE.cream, i * 15, 40 - Math.abs(i) * 2, 11);
    // Pelo, cabeza y sombrerito.
    for (const side of [-1, 1]) {
      blob(PALETTE.orange, side * r, -8, 20);
      blob(PALETTE.orange, side * (r + 4), 12, 14);
    }
    blob(PALETTE.white, 0, 0, r);
    g.fillStyle(PALETTE.red).fillTriangle(-20, -r + 4, 24, -r + 2, 8, -r - 40);
    g.lineStyle(INK, COLORS.ink).strokeTriangle(-20, -r + 4, 24, -r + 2, 8, -r - 40);
    blob(PALETTE.yellow, 8, -r - 40, 7);
    // Ojos y cejas de venganza.
    g.lineStyle(5, COLORS.ink);
    for (const side of [-1, 1]) {
      const x = side * 16;
      if (mood === 'laugh' || (mood === 'tease' && side === hand)) {
        g.lineBetween(x - 8, -8, x, -14).lineBetween(x, -14, x + 8, -8);
      } else {
        g.fillStyle(COLORS.ink).fillCircle(x, -9, 5);
        g.lineBetween(x - side * 10, -17, x + side * 11, -28);
      }
    }
    // Boca.
    if (mood === 'laugh' || mood === 'throwing') {
      g.fillStyle(PALETTE.mouth).slice(0, 14, mood === 'laugh' ? 24 : 16, 0, Math.PI);
      g.fillPath().lineStyle(INK, COLORS.ink).strokePath();
    } else {
      g.lineStyle(6, PALETTE.darkRed).beginPath();
      g.arc(0, 32, 18, Math.PI + 0.5, Math.PI * 2 - 0.5).strokePath();
      if (mood === 'tease') blob(PALETTE.red, 6, 26, 9);
    }
    blob(PALETTE.red, 0, 4, 12);
    g.fillStyle(0xffffff, 0.7).fillCircle(-4, 0, 3);
    if (mood === 'pied') {
      drawSplat(g, 0, 2, r * 0.95, 1, 0);
      return;
    }
    // La mano, con la tarta en alto mientras avisa o amaga.
    const winding = phase === 'warn' || phase === 'feint';
    const lift = winding ? Math.min(1, progress * 2) : 0;
    const tremble = winding ? Math.sin(elapsedMs / 25) * 3 : 0;
    const [hx, hy] = [hand * (92 + tremble), 44 - lift * 54];
    g.lineStyle(20, COLORS.ink).lineBetween(hand * 48, 56, hx, hy + 14);
    g.lineStyle(12, PALETTE.purple).lineBetween(hand * 48, 56, hx, hy + 14);
    blob(PALETTE.white, hx, hy + 14, 14);
    if (winding) {
      pieShape(g, hx, hy - 4, 0.8, dodge.thrown === dodge.pies - 1);
      // Rayas de "¡que va!".
      g.lineStyle(5, COLORS.ink);
      for (const a of [-0.7, 0, 0.7]) {
        const [cx, cy] = [hx + hand * 48 * Math.cos(a), hy - 8 + 48 * Math.sin(a)];
        g.lineBetween(cx, cy, cx + hand * 16 * Math.cos(a), cy + 16 * Math.sin(a));
      }
    }
  }

  /** Dónde va a caer: amarilla mientras te sigue, roja y con aspa cuando ya no se mueve. */
  private drawMark(dodge: Dodge): void {
    const g = this.mark.clear();
    const { phase, locked, scale: s, elapsedMs } = dodge;
    if (phase === 'wait' || phase === 'revenge' || phase === 'done') return;
    const x = this.x(dodge.markX, 76);
    const y = this.area.y + dodge.faceY;
    const r = (FACE_R + 10 + (locked ? 0 : Math.sin(elapsedMs / 90) * 5)) * s;
    const color = locked ? PALETTE.red : PALETTE.yellow;
    for (const [width, tone] of [
      [locked ? 16 : 10, COLORS.ink],
      [locked ? 9 : 4, color],
    ] as const) {
      g.lineStyle(width, tone).strokeCircle(x, y, r);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + (locked ? 0 : elapsedMs / 500);
        const [cos, sin] = [Math.cos(a), Math.sin(a)];
        g.lineBetween(x + cos * (r - 8), y + sin * (r - 8), x + cos * (r + 12), y + sin * (r + 12));
      }
    }
  }

  private drawFace(dodge: Dodge, mood: Mood): void {
    const { scale: s, elapsedMs, dizzy } = dodge;
    const r = FACE_R;
    const g = this.face.clear().setScale(s * FACE_SCALE);
    g.setPosition(this.x(dodge.faceX, 72), this.area.y + dodge.faceY);
    g.setRotation(dizzy ? Math.sin(elapsedMs / 90) * 0.25 : 0);
    const blob = (color: number, x: number, y: number, radius: number) => {
      g.fillStyle(color).fillCircle(x, y, radius);
      g.lineStyle(INK, COLORS.ink).strokeCircle(x, y, radius);
    };
    const skin = dizzy ? PALETTE.sick : PALETTE.skin;
    for (const side of [-1, 1]) blob(skin, side * r, 4, 12);
    blob(skin, 0, 0, r);
    // Gorro de panadero.
    for (const [x, y, radius] of [
      [-28, -58, 21],
      [28, -58, 21],
      [0, -68, 27],
    ] as const) {
      blob(PALETTE.white, x, y, radius);
    }
    g.fillStyle(PALETTE.white).fillRoundedRect(-38, -60, 76, 30, 8);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-38, -60, 76, 30, 8);
    // Ojos, que miran a lo que viene.
    const look = mood === 'scared' ? -4 : 0;
    g.lineStyle(INK, COLORS.ink);
    for (const side of [-1, 1]) {
      const x = side * 19;
      if (dizzy) {
        g.lineBetween(x - 8, -13, x + 8, 3).lineBetween(x - 8, 3, x + 8, -13);
      } else if (mood === 'happy') {
        g.beginPath();
        g.arc(x, -3, 10, Math.PI, 0).strokePath();
      } else {
        blob(0xffffff, x, -6, mood === 'scared' ? 15 : 11);
        g.fillStyle(COLORS.ink).fillCircle(x, -6 + look, mood === 'scared' ? 4 : 5);
      }
    }
    blob(PALETTE.red, 0, 10, 7);
    if (mood === 'scared' || dizzy) {
      g.fillStyle(PALETTE.mouth).fillEllipse(0, 30, 20, 24);
      g.strokeEllipse(0, 30, 20, 24);
    } else if (mood === 'happy') {
      g.fillStyle(PALETTE.mouth).slice(0, 22, 20, 0, Math.PI).fillPath();
      g.strokePath();
    } else {
      g.beginPath();
      g.arc(0, 20, 14, 0.5, Math.PI - 0.5).strokePath();
    }
    if (mood === 'pied') {
      drawSplat(g, 0, 0, r * 1.08, 1, 0);
      // Solo asoman los ojos.
      for (const side of [-1, 1]) {
        blob(0xffffff, side * 19, -8, 11);
        g.fillStyle(COLORS.ink).fillCircle(side * 19, -8, 4);
      }
    }
    if (dizzy) {
      for (let i = 0; i < 3; i++) {
        const a = elapsedMs / 180 + (i * Math.PI * 2) / 3;
        drawStar(g, Math.cos(a) * 52, -84 + Math.sin(a) * 12, 11);
      }
    }
  }

  private drawPie(dodge: Dodge): void {
    const { phase, progress, scale: s, elapsedMs, hand, thrown, pies } = dodge;
    const g = this.pie.clear();
    if (phase !== 'flight' && phase !== 'loop' && phase !== 'back' && phase !== 'revenge') return;
    const last = thrown === pies;
    const cx = dodge.width / 2;
    const from = { x: cx + hand * 92 * s, y: (CLOWN.y - 14) * s };
    const aim = { x: dodge.aimX, y: dodge.faceY };
    // Por donde da la vuelta: por debajo y hacia un lado.
    const turn = {
      x: Phaser.Math.Clamp(dodge.aimX + hand * 150, 80, dodge.width - 80),
      y: dodge.faceY + 60 * s,
    };
    let x: number;
    let y: number;
    let size: number;
    let angle = Math.sin(elapsedMs / 80) * 0.15;
    if (phase === 'flight') {
      x = Phaser.Math.Linear(from.x, aim.x, progress);
      y = Phaser.Math.Linear(from.y, aim.y, progress) - Math.sin(progress * Math.PI) * 30 * s;
      size = 0.6 + 0.6 * progress;
    } else if (phase === 'loop') {
      // Sigue de largo desde donde pasó y gira.
      x = Phaser.Math.Linear(aim.x, turn.x, progress);
      y = Phaser.Math.Linear(aim.y, turn.y, Math.sin((progress * Math.PI) / 2));
      size = 1.2;
      angle = progress * Math.PI * 4;
    } else if (phase === 'back') {
      x = Phaser.Math.Linear(turn.x, aim.x, progress);
      y = Phaser.Math.Linear(turn.y, aim.y, progress);
      size = 1.2;
      angle = -elapsedMs / 60;
    } else {
      x = Phaser.Math.Linear(aim.x, cx, progress);
      y = Phaser.Math.Linear(aim.y, CLOWN.y * s, progress);
      size = 1.2 - 0.3 * progress;
      angle = elapsedMs / 50;
    }
    const half = PIE_R * size * s + 14;
    const px = this.x(x, half);
    const py = this.area.y + Phaser.Math.Clamp(y, half, dodge.height - half);
    g.setPosition(px, py)
      .setScale(size * s)
      .setRotation(angle);
    pieShape(g, 0, 0, 1, last);
  }
}

/** Lo que asoma entre la nata: tus ojos de susto, o los del payaso en aspa y su nariz. */
function drawPeeking(g: G, clown: boolean): void {
  for (const side of [-1, 1]) {
    const x = side * 19;
    if (clown) {
      g.lineStyle(6, COLORS.ink);
      g.lineBetween(x - 9, -20, x + 9, -4).lineBetween(x - 9, -4, x + 9, -20);
      continue;
    }
    g.fillStyle(0xffffff).fillCircle(x, -10, 13);
    g.lineStyle(INK, COLORS.ink).strokeCircle(x, -10, 13);
    g.fillStyle(COLORS.ink).fillCircle(x, -10, 4);
  }
  const nose = clown ? { y: 10, r: 15 } : { y: -52, r: 13 };
  g.fillStyle(PALETTE.red).fillCircle(0, nose.y, nose.r);
  g.lineStyle(INK, COLORS.ink).strokeCircle(0, nose.y, nose.r);
  g.fillStyle(0xffffff, 0.7).fillCircle(-4, nose.y - 4, 3);
}

/** Tarta de nata vista de frente; la de vuelta es de fresa y lleva cara de mala leche. */
function pieShape(g: G, x: number, y: number, k: number, angry: boolean): void {
  g.fillStyle(PALETTE.crust).fillCircle(x, y, PIE_R * k);
  g.lineStyle(INK, COLORS.ink).strokeCircle(x, y, PIE_R * k);
  const cream = angry ? 0xe58a86 : PALETTE.white;
  g.fillStyle(cream).fillCircle(x, y, PIE_R * k * 0.74);
  g.strokeCircle(x, y, PIE_R * k * 0.74);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const [dx, dy] = [Math.cos(a) * PIE_R * k * 0.74, Math.sin(a) * PIE_R * k * 0.74];
    g.fillStyle(cream).fillCircle(x + dx, y + dy, 8 * k);
  }
  if (!angry) {
    g.fillStyle(PALETTE.red).fillCircle(x, y, 10 * k);
    g.strokeCircle(x, y, 10 * k);
    return;
  }
  g.lineStyle(5 * k, COLORS.ink);
  g.lineBetween(x - 20 * k, y - 16 * k, x - 5 * k, y - 6 * k);
  g.lineBetween(x + 20 * k, y - 16 * k, x + 5 * k, y - 6 * k);
  g.fillStyle(COLORS.ink)
    .fillCircle(x - 11 * k, y, 4 * k)
    .fillCircle(x + 11 * k, y, 4 * k);
  g.fillEllipse(x, y + 15 * k, 26 * k, 14 * k);
}

/** Un manchurrón de nata con contorno. */
function drawSplat(g: G, x: number, y: number, r: number, flat: number, seed: number): void {
  const blobs = [
    [0, 0, 0.82],
    [-0.75, -0.35, 0.42],
    [0.7, -0.45, 0.36],
    [0.85, 0.3, 0.4],
    [-0.8, 0.45, 0.34],
    [0.1, 0.8, 0.42],
    [-0.1, -0.85, 0.3],
  ] as const;
  const turn = seed % 2 ? -1 : 1;
  g.fillStyle(COLORS.ink);
  for (const [bx, by, k] of blobs)
    g.fillCircle(x + turn * bx * r, y + by * r * flat, r * k * flat + 4);
  g.fillStyle(PALETTE.white);
  for (const [bx, by, k] of blobs) g.fillCircle(x + turn * bx * r, y + by * r * flat, r * k * flat);
}

function drawStar(g: G, x: number, y: number, r: number): void {
  const points = Array.from({ length: 10 }, (_, k) => {
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
    const radius = k % 2 ? r * 0.45 : r;
    return new Phaser.Math.Vector2(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  });
  g.fillStyle(PALETTE.yellow).fillPoints(points, true);
  g.lineStyle(3, COLORS.ink).strokePoints(points, true, true);
}
