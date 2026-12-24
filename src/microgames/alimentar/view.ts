import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { positionAt, RADIUS, type Croissant, type Shot, type Sling, type Vector } from './logic';

/** Dibujo provisional de "¡Alimenta!", todo por código. Lee la lógica y la pinta: aquí no se decide nada. */

type Graphics = Phaser.GameObjects.Graphics;
type Container = Phaser.GameObjects.Container;

const INK = 5;
const PALETTE = {
  hide: 0x8c6a52,
  hideDark: 0x6e4f3c,
  muzzle: 0xd8c3a5,
  mane: 0x3a2219,
  mouth: 0x5a1a16,
  tongue: 0xd9707a,
  tooth: 0xfffaf0,
  wood: 0x8c5a32,
  woodDark: 0x6e4528,
  rubber: 0xb04a34,
  dough: 0xd9953f,
  doughLight: 0xf0bd6a,
  burnt: 0x2b211d,
  ember: 0xb04a34,
  smoke: 0x8f8b86,
  straw: 0xddb66c,
  disgust: 0x8fae5a,
  star: 0xe0c060,
  white: 0xfffaf0,
};

type Mood = 'hungry' | 'disgust' | 'happy' | 'annoyed';

/** Cuánto duran los adornos tras llegar un croissant. */
const CHEW_MS = 300;
const SPIT_FLIGHT_MS = 220;
const SPLAT_MS = 700;
/** Hasta dónde llega el dibujo del croissant desde su centro: girando y de pie. */
const REACH = 42;
const SITTING = 30;
/** Hacia atrás y abajo: por donde se arrastra para tirar al blanco. */
const ARROW_ANGLE = Math.PI * 0.8;
/** Los aciertos, arriba y hacia el centro: con el apagón, las esquinas no se ven. */
const HUD = { fromCenter: -170, gap: 66, y: 34 };

export class SlingView {
  private readonly root: Container;
  private readonly back: Graphics;
  private readonly neck: Graphics;
  private readonly head: Container;
  private readonly inside: Graphics;
  private readonly lower: Graphics;
  private readonly upper: Container;
  private readonly face: Graphics;
  private readonly tongueOut: Graphics;
  private readonly fork: Graphics;
  private readonly guide: Graphics;
  private readonly band: Graphics;
  private readonly pouch: Graphics;
  private readonly flying: Container;
  private readonly fx: Graphics;
  private readonly hud: Graphics;
  private readonly splat: Graphics;
  private readonly shots: Graphics[] = [];
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  private mood: Mood | undefined;
  private pouchKind: Croissant | null | undefined;
  private touched = false;
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    private readonly sling: Sling,
  ) {
    this.root = this.track(scene.add.container(area.x, area.y));
    this.back = this.graphics();
    this.neck = this.graphics();
    this.head = this.track(scene.add.container(sling.mouthX, sling.mouthYAt(0)));
    this.inside = this.graphics();
    this.lower = this.graphics();
    this.upper = this.track(scene.add.container(0, 0));
    const skull = this.graphics();
    this.face = this.graphics();
    this.upper.add([skull, this.face]);
    this.tongueOut = this.graphics();
    this.head.add([this.inside, this.lower, this.upper, this.tongueOut]);
    this.fork = this.graphics();
    this.guide = this.graphics();
    this.band = this.graphics();
    this.pouch = this.graphics();
    this.flying = this.track(scene.add.container(0, 0));
    this.fx = this.graphics();
    this.hud = this.graphics();
    this.splat = this.graphics().setVisible(false);
    // El orden de esta lista es el orden en que se pintan.
    this.root.add([this.back, this.neck, this.head, this.fork, this.guide, this.band]);
    this.root.add([this.pouch, this.flying, this.fx, this.hud, this.splat]);

    paintGround(this.back, area.width, area.height, sling.anchor.x, sling.mouthX);
    paintSkull(skull, sling.mouthHalf);
    paintLowerJaw(this.lower, sling.mouthHalf);
    paintFork(this.fork, sling.anchor, area.height);
    paintSplat(this.splat);
  }

  /** Ya ha puesto el dedo: sobra la flecha de "tira hacia atrás". */
  touch(): void {
    this.touched = true;
  }

  /** El tiempo es el de la lógica: los adornos se paran con la pausa. */
  draw(): void {
    if (this.finished) return;
    const { sling } = this;
    const now = sling.elapsedMs;
    const eaten = this.sinceLast('eaten');
    const chewing = eaten < CHEW_MS;
    // La mandíbula se mueve suave alrededor del instante exacto en que la lógica abre o cierra.
    let open = [-45, 0, 45].reduce((sum, d) => sum + Number(sling.mouthOpenAt(now + d)), 0) / 3;
    if (chewing) open = Math.abs(Math.sin((eaten / CHEW_MS) * Math.PI * 3)) * 0.4;
    if (sling.stunned) open = 0.12;
    this.pose(open, sling.mouthYAt(now));
    this.setMood(sling.stunned ? 'disgust' : chewing ? 'happy' : 'hungry');
    this.drawSling(now);
    this.drawShots(now);
    this.drawHud();
    this.drawSplat();
  }

  /** Remate: la mula mastica encantada o saca la lengua. Ya no habrá `update`. */
  finish(success: boolean): void {
    this.draw();
    this.finished = true;
    this.guide.clear();
    this.splat.setVisible(false);
    // Lo que aún volaba desaparece: no se queda colgado en el aire.
    this.sling.shots.forEach((shot, i) => {
      if (!shot.outcome) this.shots[i]?.setVisible(false);
    });
    this.pose(success ? 0.15 : 0.1, this.head.y);
    this.setMood(success ? 'happy' : 'annoyed');
    this.scene.tweens.add({
      targets: this.head,
      scaleY: 0.92,
      scaleX: 1.04,
      duration: 110,
      yoyo: true,
      repeat: 2,
    });
    if (success) this.burst();
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const object of this.objects) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
  }

  private track<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.objects.push(object);
    return object;
  }

  private graphics(): Graphics {
    return this.track(this.scene.add.graphics());
  }

  /** Milisegundos desde que llegó el último tiro, si acabó así. */
  private sinceLast(outcome: Shot['outcome']): number {
    // Solo vuela uno a la vez: es el último o, si aún está en el aire, el anterior.
    const { shots } = this.sling;
    const shot = shots.at(-1)?.outcome ? shots.at(-1) : shots.at(-2);
    return shot && shot.outcome === outcome ? this.sling.elapsedMs - shot.endMs : Infinity;
  }

  private pose(open: number, mouthY: number): void {
    const half = this.sling.mouthHalf;
    const gap = half * open;
    this.head.y = mouthY;
    this.upper.y = half - gap;
    this.lower.y = gap - half;
    paintMouth(this.inside.clear(), gap);
    paintNeck(this.neck.clear(), this.sling.mouthX, mouthY, this.area.height);
  }

  private setMood(mood: Mood): void {
    if (mood === this.mood) return;
    this.mood = mood;
    paintFace(this.face.clear(), this.sling.mouthHalf, mood);
    const g = this.tongueOut.clear();
    if (mood !== 'disgust' && mood !== 'annoyed') return;
    g.fillStyle(PALETTE.tongue).fillRoundedRect(-16, -2, 58, 26, 13);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(-16, -2, 58, 26, 13);
    g.lineStyle(3, COLORS.ink).lineBetween(-4, 11, 30, 11);
  }

  /** Goma, croissant cargado, guía de puntos y la flecha de la primera vez. */
  private drawSling(now: number): void {
    const { anchor, aim, loaded } = this.sling;
    const { height } = this.area;
    // El croissant va hacia atrás: lo contrario de hacia donde va a salir.
    const at = {
      x: Math.max(REACH, anchor.x - (loaded && aim ? aim.x : 0)),
      y: Phaser.Math.Clamp(anchor.y - (loaded && aim ? aim.y : 0), RADIUS, height - SITTING),
    };
    const band = this.band.clear();
    for (const [width, color] of [
      [11, COLORS.ink],
      [6, PALETTE.rubber],
    ] as const) {
      band.lineStyle(width, color);
      band.lineBetween(anchor.x - 36, anchor.y - 14, at.x - 16, at.y + 6);
      band.lineBetween(anchor.x + 36, anchor.y - 14, at.x + 16, at.y + 6);
    }
    if (this.pouchKind !== loaded) {
      this.pouchKind = loaded;
      this.pouch.clear();
      if (loaded) paintCroissant(this.pouch, loaded);
    }
    this.pouch.setPosition(at.x, at.y);

    const fx = this.fx.clear();
    if (loaded === 'burnt') paintSmoke(fx, at, now);

    const guide = this.guide.clear();
    this.sling.preview().forEach((p, i) => {
      if (p.x < 8 || p.y < 8 || p.x > this.area.width - 8 || p.y > height - 8) return;
      const r = Math.max(3, 7 - i * 0.4);
      guide.fillStyle(COLORS.ink).fillCircle(p.x, p.y, r + 3);
      guide.fillStyle(PALETTE.white).fillCircle(p.x, p.y, r);
    });
    if (this.touched || !loaded) return;
    // Flecha de "tira de aquí": hacia atrás y abajo, con un vaivén.
    const nudge = Math.abs(Math.sin(now / 160)) * 10;
    // Girada hacia donde hay que arrastrar; se dibuja tumbada, apuntando a la derecha.
    const [cos, sin] = [Math.cos(ARROW_ANGLE), Math.sin(ARROW_ANGLE)];
    const arrow = [
      [0, -9],
      [34, -9],
      [34, -22],
      [64, 0],
      [34, 22],
      [34, 9],
      [0, 9],
    ].map(([px, py]) => {
      const along = px! + 40 + nudge;
      return new Phaser.Math.Vector2(
        anchor.x + along * cos - py! * sin,
        anchor.y + along * sin + py! * cos,
      );
    });
    guide.fillStyle(PALETTE.star).fillPoints(arrow, true);
    guide.lineStyle(INK, COLORS.ink).strokePoints(arrow, true, true);
  }

  private drawShots(now: number): void {
    const { width, height } = this.area;
    const { anchor, shots } = this.sling;
    shots.forEach((shot, i) => {
      let g = this.shots[i];
      if (!g) {
        g = this.graphics();
        paintCroissant(g, shot.croissant);
        this.flying.add(g);
        this.shots[i] = g;
      }
      const end = positionAt(anchor, shot.velocity, (shot.endMs - shot.launchMs) / 1000);
      let at: Vector;
      let angle = (now - shot.launchMs) / 90;
      let scale = 1;
      let visible = true;
      const since = (now - shot.endMs) / 1000;
      if (!shot.outcome) {
        at = positionAt(anchor, shot.velocity, (now - shot.launchMs) / 1000);
      } else if (shot.outcome === 'floor') {
        at = { x: end.x, y: height - SITTING };
        angle = 0;
      } else if (shot.outcome === 'over') {
        at = positionAt(anchor, shot.velocity, (now - shot.launchMs) / 1000);
      } else if (shot.outcome === 'teeth' || shot.outcome === 'face') {
        // Rebota hacia atrás y cae.
        at = { x: end.x - 190 * since, y: end.y - 160 * since + 800 * since * since };
      } else if (shot.outcome === 'spit') {
        // Vuelve hacia la cara del jugador, cada vez más grande.
        const t = Math.min(1, (since * 1000) / SPIT_FLIGHT_MS);
        const to = { x: width / 2 - 120, y: height / 2 };
        at = { x: end.x + (to.x - end.x) * t, y: end.y + (to.y - end.y) * t };
        scale = 1 + t * 3;
        visible = t < 1;
      } else {
        at = end;
        visible = false;
      }
      const margin = REACH * scale;
      const lowest = height - (shot.outcome === 'floor' ? SITTING : REACH);
      const inside = at.x >= margin && at.x <= width - margin && at.y >= margin && at.y <= lowest;
      g.setVisible(visible && inside)
        .setPosition(at.x, at.y)
        .setRotation(angle)
        .setScale(scale);
      // Por arriba se sale de la zona: una flecha dice por dónde anda.
      if (!shot.outcome && at.y < margin && at.x > 16 && at.x < width - 16) {
        this.fx.fillStyle(PALETTE.star).fillTriangle(at.x, 6, at.x - 13, 26, at.x + 13, 26);
        this.fx.lineStyle(3, COLORS.ink).strokeTriangle(at.x, 6, at.x - 13, 26, at.x + 13, 26);
      }
      if (shot.croissant === 'burnt' && g.visible && scale === 1) paintSmoke(this.fx, at, now);
      if ((shot.outcome === 'teeth' || shot.outcome === 'face') && since < 0.15) {
        paintStar(this.fx, end.x - 6, end.y, 30);
      }
    });
  }

  /** Los croissants que ya se ha tragado. */
  private drawHud(): void {
    const g = this.hud.clear();
    for (let i = 0; i < this.sling.goal; i++) {
      const x = this.area.width / 2 + HUD.fromCenter + i * HUD.gap;
      const { y } = HUD;
      g.fillStyle(COLORS.ink, 0.55).fillCircle(x, y, 30);
      g.lineStyle(4, i < this.sling.hits ? PALETTE.star : PALETTE.muzzle).strokeCircle(x, y, 30);
      g.save();
      g.translateCanvas(x, y);
      g.scaleCanvas(0.75, 0.75);
      // Los que faltan, en gris: se ve qué hay que meter.
      paintCroissant(g, i < this.sling.hits ? 'good' : 'empty');
      g.restore();
    }
  }

  private drawSplat(): void {
    const since = this.sinceLast('spit') - SPIT_FLIGHT_MS;
    const shown = since >= 0 && since < SPLAT_MS;
    this.splat.setVisible(shown);
    if (!shown) return;
    this.splat
      .setPosition(this.area.width / 2 - 120, this.area.height / 2 + (since / SPLAT_MS) * 24)
      .setAlpha(Math.min(1, (1 - since / SPLAT_MS) * 2.5));
  }

  private burst(): void {
    const x = this.sling.mouthX;
    const y = this.sling.mouthYAt(this.sling.elapsedMs);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.4;
      const star = this.graphics().setPosition(x, y);
      paintStar(star, 0, 0, 18);
      this.root.add(star);
      this.scene.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * 140,
        y: Phaser.Math.Clamp(y + Math.sin(angle) * 110, 24, this.area.height - 24),
        angle: 120,
        duration: 400,
        ease: 'Cubic.easeOut',
      });
    }
  }
}

const points = (list: readonly (readonly [number, number])[], dx = 0, dy = 0) =>
  list.map(([x, y]) => new Phaser.Math.Vector2(x + dx, y + dy));

function shape(g: Graphics, color: number, list: Phaser.Math.Vector2[]): void {
  g.fillStyle(color).fillPoints(list, true);
  g.lineStyle(INK, COLORS.ink).strokePoints(list, true, true);
}

function blob(g: Graphics, color: number, x: number, y: number, w: number, h: number): void {
  const r = Math.min(w, h) / 2;
  g.fillStyle(color).fillRoundedRect(x, y, w, h, r);
  g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x, y, w, h, r);
}

function paintGround(g: Graphics, width: number, height: number, fork: number, mule: number): void {
  g.fillStyle(PALETTE.straw, 0.9);
  for (const center of [fork, mule + 140]) {
    g.fillEllipse(center, height - 12, 190, 18);
  }
  g.lineStyle(3, COLORS.ink, 0.5);
  for (let x = 24; x < width - 24; x += 38) g.lineBetween(x, height - 6, x + 14, height - 12);
}

/** Todo lo que va con la mandíbula de arriba. `half` es la media boca: su borde queda en `-half`. */
function paintSkull(g: Graphics, half: number): void {
  const top = -half;
  // Orejas, detrás del cráneo.
  for (const [x, lean, color] of [
    [118, -14, PALETTE.hideDark],
    [158, 16, PALETTE.hide],
  ] as const) {
    shape(
      g,
      color,
      points([
        [x - 16, top - 62],
        [x + lean, top - 125],
        [x + 18, top - 60],
      ]),
    );
    g.fillStyle(PALETTE.tongue).fillTriangle(x - 5, top - 72, x + lean, top - 108, x + 8, top - 70);
  }
  blob(g, PALETTE.hide, 58, top - 82, 130, 112);
  // Crines.
  shape(
    g,
    PALETTE.mane,
    points(
      [
        [112, -84],
        [128, -100],
        [138, -82],
        [154, -96],
        [160, -76],
        [184, -82],
        [176, -56],
        [134, -70],
      ],
      0,
      top,
    ),
  );
  // Morro.
  blob(g, PALETTE.muzzle, -8, top - 54, 104, 56);
  g.fillStyle(COLORS.ink)
    .fillEllipse(14, top - 34, 14, 20)
    .fillEllipse(46, top - 40, 10, 14);
  // Dos palas de mula.
  for (const x of [4, 28]) blob(g, PALETTE.tooth, x, top - 4, 20, 20);
}

function paintFace(g: Graphics, half: number, mood: Mood): void {
  const top = -half;
  const [x, y] = [98, top - 46];
  if (mood === 'disgust') {
    g.fillStyle(PALETTE.disgust, 0.75).fillEllipse(x + 24, y + 30, 66, 34);
  }
  g.lineStyle(INK, COLORS.ink);
  if (mood === 'happy') {
    g.beginPath();
    g.arc(x, y + 8, 17, Math.PI, 0).strokePath();
    g.beginPath();
    g.arc(x + 46, y + 8, 14, Math.PI, 0).strokePath();
    return;
  }
  for (const [dx, r] of [
    [0, 19],
    [44, 15],
  ] as const) {
    if (mood === 'disgust') {
      const s = r * 0.8;
      g.lineBetween(x + dx - s, y - s, x + dx + s, y + s);
      g.lineBetween(x + dx - s, y + s, x + dx + s, y - s);
      continue;
    }
    g.fillStyle(PALETTE.white)
      .fillCircle(x + dx, y, r)
      .strokeCircle(x + dx, y, r);
    g.fillStyle(COLORS.ink).fillCircle(x + dx - r * 0.45, y + 3, r * 0.36);
    // Párpados: hambrienta los lleva a media asta; enfadada, en diagonal.
    const lid = mood === 'annoyed' ? r * 0.7 : r * 0.3;
    g.lineBetween(
      x + dx - r - 2,
      y - r + lid,
      x + dx + r + 2,
      y - r + (mood === 'annoyed' ? 0 : lid),
    );
  }
}

function paintLowerJaw(g: Graphics, half: number): void {
  blob(g, PALETTE.muzzle, 4, half, 118, 34);
  for (const x of [16, 40]) blob(g, PALETTE.tooth, x, half - 12, 18, 18);
  g.lineStyle(3, COLORS.ink).lineBetween(8, half + 38, 4, half + 46);
  g.lineBetween(20, half + 36, 20, half + 48);
}

/** La boca abierta: el blanco del tiro. `gap` es la media altura que se ve ahora. */
function paintMouth(g: Graphics, gap: number): void {
  if (gap < 3) return;
  g.fillStyle(PALETTE.mouth).fillRoundedRect(2, -gap, 120, gap * 2, Math.min(gap, 18));
  g.fillStyle(PALETTE.tongue).fillEllipse(58, gap * 0.62, 84, gap * 0.7);
  g.lineStyle(INK, COLORS.ink).strokeRoundedRect(2, -gap, 120, gap * 2, Math.min(gap, 18));
}

/** Cuello y pecho, desde la cabeza hasta el suelo. Se redibuja porque la cabeza sube y baja. */
function paintNeck(g: Graphics, x: number, y: number, floor: number): void {
  shape(
    g,
    PALETTE.hide,
    points([
      [x + 92, y - 10],
      [x + 180, y - 34],
      [x + 262, floor - 4],
      [x + 40, floor - 4],
    ]),
  );
  shape(
    g,
    PALETTE.mane,
    points([
      [x + 182, y - 36],
      [x + 216, y - 4],
      [x + 204, y + 4],
      [x + 244, y + 50],
      [x + 218, y + 46],
    ]),
  );
}

function paintFork(g: Graphics, { x, y }: Vector, floor: number): void {
  for (const [width, color] of [
    [30, COLORS.ink],
    [20, PALETTE.wood],
  ] as const) {
    g.lineStyle(width, color);
    g.lineBetween(x, floor - 4 - width / 2, x, y + 40);
    g.lineBetween(x, y + 44, x - 36, y - 16);
    g.lineBetween(x, y + 44, x + 36, y - 16);
  }
  for (const side of [-1, 0, 1]) {
    const [cx, cy] = side ? [x + side * 36, y - 16] : [x, y + 43];
    g.fillStyle(COLORS.ink).fillCircle(cx, cy, 15);
    g.fillStyle(side ? PALETTE.rubber : PALETTE.woodDark).fillCircle(cx, cy, 10);
  }
}

/** Croissant centrado en (0, 0): una media luna con las puntas abajo y sus pliegues. */
function paintCroissant(g: Graphics, kind: Croissant | 'empty'): void {
  const fill = { good: PALETTE.dough, burnt: PALETTE.burnt, empty: PALETTE.smoke }[kind];
  const moon = points([
    [-31, 15],
    [-27, 0],
    [-15, -11],
    [0, -15],
    [15, -11],
    [27, 0],
    [31, 15],
    [20, 11],
    [11, 6],
    [0, 4],
    [-11, 6],
    [-20, 11],
  ]);
  shape(g, fill, moon);
  g.lineStyle(3, COLORS.ink);
  for (const side of [-1, 1]) {
    g.lineBetween(side * 9, -13, side * 6, 5);
    g.lineBetween(side * 21, -5, side * 15, 8);
  }
  if (kind === 'empty') return;
  g.fillStyle(kind === 'burnt' ? PALETTE.ember : PALETTE.doughLight);
  if (kind === 'burnt') g.fillCircle(-12, -2, 3).fillCircle(1, -7, 4).fillCircle(17, 4, 3);
  else g.fillEllipse(0, -8, 11, 6).fillEllipse(-15, -3, 6, 5).fillEllipse(15, -3, 6, 5);
}

function paintSmoke(g: Graphics, { x, y }: Vector, timeMs: number): void {
  for (let i = 0; i < 3; i++) {
    const t = (timeMs / 500 + i / 3) % 1;
    const cx = x + Math.sin(t * 7 + i) * 9;
    const cy = Math.max(14, y - 18 - t * 40);
    g.fillStyle(PALETTE.smoke, 0.85 * (1 - t)).fillCircle(cx, cy, 5 + t * 6);
    g.lineStyle(2, COLORS.ink, 1 - t).strokeCircle(cx, cy, 5 + t * 6);
  }
}

function paintStar(g: Graphics, x: number, y: number, radius: number): void {
  const list = Array.from({ length: 12 }, (_, k) => {
    const t = (k / 12) * Math.PI * 2;
    const r = k % 2 ? radius * 0.45 : radius;
    return new Phaser.Math.Vector2(x + Math.cos(t) * r, y + Math.sin(t) * r);
  });
  g.fillStyle(PALETTE.star).fillPoints(list, true);
  g.lineStyle(3, COLORS.ink).strokePoints(list, true, true);
}

/** El escupitajo en la "pantalla": hollín y babas. */
function paintSplat(g: Graphics): void {
  const blobs = [
    [0, 0, 70],
    [-78, -20, 26],
    [70, -48, 30],
    [62, 50, 24],
    [-52, 56, 30],
    [-20, -76, 17],
    [112, 8, 13],
    [-112, 30, 11],
  ] as const;
  g.fillStyle(COLORS.ink);
  for (const [x, y, r] of blobs) g.fillCircle(x, y, r + INK);
  g.fillStyle(PALETTE.burnt);
  for (const [x, y, r] of blobs) g.fillCircle(x, y, r);
  g.fillStyle(PALETTE.disgust);
  g.fillCircle(-22, -16, 20).fillCircle(28, 20, 14).fillRoundedRect(-14, 20, 14, 70, 7);
  g.fillRoundedRect(34, 28, 10, 48, 5);
}
