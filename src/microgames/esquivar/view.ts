import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import faceCalmUrl from './assets/aprendiz_tranquilo.webp';
import facePiedUrl from './assets/aprendiz_entartado.webp';
import faceHappyUrl from './assets/aprendiz_rie.webp';
import faceScaredUrl from './assets/aprendiz_susto.webp';
import clownAngryUrl from './assets/payaso_enfadado.webp';
import clownPiedUrl from './assets/payaso_entartado.webp';
import clownThrowsUrl from './assets/payaso_lanza.webp';
import clownLaughsUrl from './assets/payaso_rie.webp';
import pieAngryUrl from './assets/tarta_enfadada.webp';
import pieUrl from './assets/tarta_nata.webp';
import type { Dodge } from './logic';

/**
 * Dibujo de "¡Esquiva!": el payaso, las tartas y la cara del aprendiz. Lee la lógica y la pinta: aquí no se decide nada. El reloj de las muecas es `elapsedMs`,
 * así se paran con la pausa.
 */

const PALETTE = {
  white: 0xfff6ea,
  /** La nata que salpica por detrás: más oscura, para que la cara se distinga. */
  creamShade: 0xe4cfa8,
  red: 0xb04a34,
  yellow: 0xe0c060,
  crust: 0xc4924f,
  tin: 0x9a948c,
};
const INK = 4;
/** Radio de la cara del aprendiz, para la marca. */
const FACE_R = 50;
const PIE_R = 44;
/** Ancho de la tarta dibujada, sin su margen: así mide `PIE_R` a escala 1. */
const PIE_ART = 216;
/** El payaso: altura de su nariz, y su mano en alto desde ella. */
const CLOWN = { y: 100, handX: 84, handY: -18 };

type Mood = 'calm' | 'scared' | 'happy' | 'pied';
type ClownMood = 'angry' | 'throwing' | 'laugh' | 'pied';
type G = Phaser.GameObjects.Graphics;
type Image = Phaser.GameObjects.Image;
/** Una pose: su ancla es la nariz (o el centro de la cara), para que al cambiar no dé saltos. */
type Pose = { key: string; url: string; x: number; y: number };

/** Los sprites están guardados al doble de su tamaño en el juego. */
const ART_SCALE = 0.5;
const CLOWNS: Record<ClownMood, Pose> = {
  angry: { key: 'esquivar-payaso-enfadado', url: clownAngryUrl, x: 0.478, y: 0.443 },
  throwing: { key: 'esquivar-payaso-lanza', url: clownThrowsUrl, x: 0.578, y: 0.432 },
  laugh: { key: 'esquivar-payaso-rie', url: clownLaughsUrl, x: 0.448, y: 0.44 },
  pied: { key: 'esquivar-payaso-entartado', url: clownPiedUrl, x: 0.502, y: 0.458 },
};
const FACES: Record<Mood, Pose> = {
  calm: { key: 'esquivar-cara-tranquila', url: faceCalmUrl, x: 0.5, y: 0.678 },
  scared: { key: 'esquivar-cara-susto', url: faceScaredUrl, x: 0.504, y: 0.655 },
  happy: { key: 'esquivar-cara-rie', url: faceHappyUrl, x: 0.53, y: 0.673 },
  pied: { key: 'esquivar-cara-entartada', url: facePiedUrl, x: 0.501, y: 0.669 },
};
/** La tarta normal y la que da la vuelta. */
const PIE = { key: 'esquivar-tarta', url: pieUrl };
const ANGRY_PIE = { key: 'esquivar-tarta-enfadada', url: pieAngryUrl };

export function preloadDodge(scene: Phaser.Scene): void {
  const all = [...Object.values(CLOWNS), ...Object.values(FACES), PIE, ANGRY_PIE];
  for (const { key, url } of all) scene.load.image(key, url);
}

export class DodgeView {
  private readonly stains: G;
  private readonly arrows: G;
  private readonly counter: G;
  private readonly clown: Image;
  private readonly held: Image;
  private readonly rays: G;
  private readonly mark: G;
  private readonly face: Image;
  private readonly pie: Image;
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
    this.rays = scene.add.graphics();
    this.clown = scene.add.image(0, 0, CLOWNS.angry.key);
    this.held = scene.add.image(0, 0, PIE.key).setVisible(false);
    this.mark = scene.add.graphics();
    this.face = scene.add.image(0, 0, FACES.calm.key);
    this.pie = scene.add.image(0, 0, PIE.key).setVisible(false);
  }

  draw(dodge: Dodge): void {
    const { phase, progress, elapsedMs } = dodge;
    const flying = phase === 'flight' || phase === 'back';
    this.drawArrows(dodge);
    this.drawCounter(dodge);
    this.drawClown(
      dodge,
      phase === 'flight' && progress < 0.4 ? 'throwing' : phase === 'feint' ? 'laugh' : 'angry',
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
    this.pie.setVisible(false);
    this.held.setVisible(false);
    this.rays.clear();
    this.arrows.clear();
    const s = dodge.scale;
    const won = !dodge.splatted;
    this.drawClown(dodge, won ? 'pied' : 'laugh');
    this.drawFace(dodge, won ? 'happy' : 'pied');
    const x = won ? this.area.centerX : this.x(dodge.faceX, 80);
    const y = this.area.y + (won ? CLOWN.y : dodge.height / s - 138) * s;

    // La nata estalla por detrás de quien la recibe, que da un respingo.
    const burst = this.extra(x, y).setScale(s);
    drawSplat(burst, 0, 0, won ? 72 : 78, 1, 0, PALETTE.creamShade);
    this.pop(burst, 0.3 * s, s);
    const hit = won ? this.clown : this.face;
    burst.setDepth(hit.depth);
    this.scene.children.moveBelow(burst, hit);
    const size = ART_SCALE * s;
    hit.setScale(hit.scaleX * 1.25, size * 0.75);
    this.tween(hit, { scaleX: size, scaleY: size, duration: 260, ease: 'Sine.easeOut' });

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
      this.rays,
      this.clown,
      this.held,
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

  private tween(
    target: G | Image,
    config: Omit<Phaser.Types.Tweens.TweenBuilderConfig, 'targets'>,
  ): void {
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
    const shake = mood === 'laugh' ? Math.sin(elapsedMs / 35) * 4 : 0;
    const [cx, cy] = [this.area.centerX + shake, this.area.y + CLOWN.y * s];
    // Lanzando, el brazo sale hacia la izquierda del dibujo; en las demás, la mano está a la derecha.
    this.pose(this.clown, CLOWNS[mood], (mood === 'throwing' ? -1 : 1) !== hand);
    this.clown.setPosition(cx, cy).setScale(ART_SCALE * s);
    // La tarta sube a la mano mientras avisa o amaga.
    const g = this.rays.clear();
    const winding = phase === 'warn' || phase === 'feint';
    this.held.setVisible(winding);
    if (!winding) return;
    const lift = Math.min(1, progress * 2);
    const x = cx + (hand * CLOWN.handX + Math.sin(elapsedMs / 25) * 3) * s;
    const y = cy + (CLOWN.handY + (1 - lift) * 54) * s;
    this.held.setTexture(dodge.thrown === dodge.pies - 1 ? ANGRY_PIE.key : PIE.key);
    this.held.setPosition(x, y).setScale(pieScale(0.8 * s));
    // Rayas de "¡que va!".
    g.lineStyle(5 * s, COLORS.ink);
    for (const a of [-0.7, 0, 0.7]) {
      const [cos, sin] = [hand * Math.cos(a) * s, Math.sin(a) * s];
      g.lineBetween(x + cos * 48, y + sin * 48, x + cos * 64, y + sin * 64);
    }
  }

  private pose(image: Image, { key, x, y }: Pose, flip = false): void {
    // Al voltear, Phaser no voltea el ancla.
    image
      .setTexture(key)
      .setFlipX(flip)
      .setOrigin(flip ? 1 - x : x, y);
  }

  /** Dónde va a caer: amarilla mientras te sigue, roja en cuanto la lanza. */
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
    this.pose(this.face, FACES[mood]);
    this.face.setPosition(this.x(dodge.faceX, 72), this.area.y + dodge.faceY);
    this.face.setScale(ART_SCALE * dodge.scale);
  }

  private drawPie(dodge: Dodge): void {
    const { phase, progress, scale: s, elapsedMs, hand, thrown, pies } = dodge;
    const flying =
      phase === 'flight' || phase === 'loop' || phase === 'back' || phase === 'revenge';
    this.pie.setVisible(flying);
    if (!flying) return;
    const last = thrown === pies;
    const cx = dodge.width / 2;
    const from = { x: cx + hand * CLOWN.handX * s, y: (CLOWN.y + CLOWN.handY) * s };
    const aim = { x: dodge.aimX, y: dodge.faceY };
    // Por donde da la vuelta: por debajo y hacia un lado.
    const turn = {
      x: dodge.turnX,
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
    this.pie.setTexture(last ? ANGRY_PIE.key : PIE.key).setPosition(px, py);
    this.pie.setScale(pieScale(size * s)).setRotation(angle);
  }
}

/** Escala del sprite para que la tarta mida `k` veces su radio normal. */
const pieScale = (k: number) => (k * PIE_R * 2) / PIE_ART;

/** Un manchurrón de nata con contorno. */
function drawSplat(
  g: G,
  x: number,
  y: number,
  r: number,
  flat: number,
  seed: number,
  color = PALETTE.white,
): void {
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
  g.fillStyle(color);
  for (const [bx, by, k] of blobs) g.fillCircle(x + turn * bx * r, y + by * r * flat, r * k * flat);
}
