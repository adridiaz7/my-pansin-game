import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { DOWN_MS, MAX_FALLS, type Run } from './logic';

/** Dibujo de "¡Salta!". Lee la carrera y la pinta: aquí no se decide nada. */

const CRUST = 0xc4924f;
const CRUMB = 0xf7dcc0;
const CRUST_SHADE = 0x9a6a36;
const SHOE = 0xb04a34;
const FLOOR = 0x7a5436;
const FLOOR_EDGE = 0xddb66c;
const SEAM = 0x4f3220;
const METAL = 0xa09a92;
const TYRE = 0x2a2226;
/** Los charcos: marrón con brillo claro, para que canten sobre el suelo. */
const POO = 0x4a2a0e;
const POO_LIGHT = 0x8a5a1e;
const POO_SHINE = 0xe0c060;
const STINK = 0x8fae5a;
const STAR = 0xe0c060;
const INK_WIDTH = 4;

/** Medidas de la baguette en píxeles con la zona normal; en hora punta se encoge todo a la vez. */
const HERO = { width: 58, height: 124, hip: 36 };
const WHEEL = { radius: 27, saddle: 66 };
const JUMP_HEIGHT = 84;
/** Alto de zona para el que están pensadas las medidas. */
const DESIGN_HEIGHT = 388;
/** Desde el borde de abajo hasta el suelo, y desde el izquierdo hasta los pies. */
const FLOOR_UP = 68;
const FEET_X = 200;

/** Cuánto antes empieza a entrar el monociclo y lo que dura el brinco para subirse. */
const ROLL_IN_MS = 600;
const HOP_MS = 260;
/** Cuánto tarda en darse de morros; el resto de `DOWN_MS` es levantarse. */
const PLANT_MS = 110;
const SPLASH_MS = 520;
const PUFF_MS = 320;
/** Lo que asoma el charco dibujado por cada lado. */
const SPILL = 8;

type Mood = 'run' | 'jump' | 'dizzy' | 'plant' | 'surprised' | 'ride' | 'win' | 'lose';

interface Pose {
  mood: Mood;
  /** Altura de la cadera sobre los pies del conjunto. */
  seat: number;
  /** Fase de las piernas. */
  stride: number;
  timeMs: number;
}

export class RunView {
  private readonly scale: number;
  private readonly floorY: number;
  private readonly feetX: number;
  private readonly ground: Phaser.GameObjects.Graphics;
  private readonly puddles: Phaser.GameObjects.Graphics;
  private readonly wheel: Phaser.GameObjects.Graphics;
  /** La baguette entera, con el origen en el suelo: se aplasta, gira y se da de morros desde ahí. */
  private readonly hero: Phaser.GameObjects.Container;
  private readonly legs: Phaser.GameObjects.Graphics;
  private readonly body: Phaser.GameObjects.Graphics;
  private readonly effects: Phaser.GameObjects.Graphics;
  private readonly lives: Phaser.GameObjects.Graphics;
  /** Lo que se crea al terminar. */
  private readonly extras: Phaser.GameObjects.Graphics[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
  ) {
    this.scale = area.height / DESIGN_HEIGHT;
    this.floorY = area.bottom - FLOOR_UP * this.scale;
    this.feetX = area.x + FEET_X;
    this.ground = scene.add.graphics();
    this.puddles = scene.add.graphics();
    this.wheel = scene.add.graphics().setScale(this.scale);
    this.legs = scene.add.graphics();
    this.body = scene.add.graphics();
    this.hero = scene.add.container(this.feetX, this.floorY, [this.legs, this.body]);
    this.effects = scene.add.graphics();
    this.lives = scene.add.graphics();
  }

  draw(run: Run): void {
    const now = run.elapsedMs;
    const distance = run.distanceAt(now);
    this.drawGround(distance);
    this.drawPuddles(run, distance);
    this.drawLives(run.falls);

    const sinceFall = now - (run.fallAtMs ?? -Infinity);
    const sinceMount = now - run.mountMs;
    const height = run.height * JUMP_HEIGHT * this.scale;
    // El brinco para subirse: sale del suelo y cae sobre el sillín.
    const mounting = Phaser.Math.Clamp(sinceMount / HOP_MS, 0, 1);
    const seat = run.riding ? Phaser.Math.Linear(HERO.hip, WHEEL.saddle, mounting) : HERO.hip;
    const hop = run.riding && mounting < 1 ? Math.sin(mounting * Math.PI) * 46 * this.scale : 0;

    let mood: Mood = run.riding ? 'ride' : 'run';
    if (!run.riding && sinceMount > -ROLL_IN_MS) mood = 'surprised';
    if (run.airborne) mood = 'jump';
    if (run.splayed) mood = 'dizzy';
    if (sinceFall < DOWN_MS) mood = 'plant';

    let angle: number;
    let [scaleX, scaleY] = [1, 1];
    let bob = 0;
    if (mood === 'plant') {
      // De morros contra el suelo en un instante, y a levantarse.
      const down =
        sinceFall < PLANT_MS
          ? (sinceFall / PLANT_MS) ** 2
          : 1 - (sinceFall - PLANT_MS) / (DOWN_MS - PLANT_MS);
      angle = 84 * down;
    } else if (mood === 'dizzy') {
      angle = -16 + Math.sin(now / 70) * 7;
      [scaleX, scaleY] = [1.14, 0.86];
    } else if (mood === 'jump') {
      angle = 8;
      [scaleX, scaleY] = [0.94, 1.07];
    } else if (run.riding) {
      angle = Math.sin(now / 105) * 8 + 3;
    } else {
      angle = 9;
      bob = Math.abs(Math.sin(distance / 26)) * 7 * this.scale;
    }

    this.paintHero({ mood, seat, stride: distance / 26, timeMs: now }, run.falls);
    this.hero
      .setPosition(this.feetX, this.floorY - height - hop - bob)
      .setAngle(angle)
      .setScale(this.scale * scaleX, this.scale * scaleY);
    this.drawWheel(run, distance, height);
    this.drawEffects(run, sinceFall);
  }

  /** Remate. A partir de aquí la carrera ya no avanza: lo mueven los tweens. */
  finish(run: Run): void {
    this.effects.clear();
    if (run.result!.success) this.celebrate(run);
    else this.sink(run);
  }

  destroy(): void {
    const objects = [
      this.ground,
      this.puddles,
      this.wheel,
      this.legs,
      this.body,
      this.hero,
      this.effects,
      this.lives,
      ...this.extras,
    ];
    for (const object of objects) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
    this.extras.length = 0;
  }

  private drawGround(distance: number): void {
    const { x, width, bottom } = this.area;
    const [left, right] = [x + 4, x + width - 4];
    const g = this.ground.clear();
    g.fillStyle(FLOOR).fillRect(left, this.floorY, right - left, bottom - this.floorY - 6);
    g.lineStyle(3, SEAM);
    // Las juntas pasan a la misma velocidad que los charcos: así se ve que corre.
    for (let at = 80 - (distance % 80); at < right - left; at += 80) {
      const lean = Math.min(at, 22);
      g.lineBetween(left + at, this.floorY + 6, left + at - lean, bottom - 8);
    }
    g.lineStyle(6, FLOOR_EDGE).lineBetween(left, this.floorY, right, this.floorY);
    g.lineStyle(INK_WIDTH, COLORS.ink).lineBetween(left, this.floorY - 3, right, this.floorY - 3);
    g.lineStyle(INK_WIDTH, COLORS.ink).strokeRect(
      left,
      this.floorY,
      right - left,
      bottom - this.floorY - 6,
    );
  }

  private drawPuddles(run: Run, distance: number): void {
    const g = this.puddles.clear();
    const [min, max] = [this.area.x + 6 + SPILL * 2, this.area.right - 6 - SPILL * 2];
    for (const puddle of run.puddles) {
      const from = this.feetX + run.distanceAt(puddle.atMs) - distance;
      const to = this.feetX + run.distanceAt(puddle.atMs + puddle.lengthMs) - distance;
      const [left, right] = [Math.max(min, from), Math.min(max, to)];
      // Cuando casi ha salido de la zona, se quita: recortado parecería otra cosa.
      if (right - left < 36) continue;
      this.paintPuddle(g, left, right, run.elapsedMs + puddle.atMs);
    }
  }

  private paintPuddle(
    g: Phaser.GameObjects.Graphics,
    left: number,
    right: number,
    timeMs: number,
  ): void {
    // Se pinta algo más ancho de lo que cuenta: pisar el borde no es caerse.
    const width = right - left + SPILL * 2;
    const middle = (left + right) / 2;
    const y = this.floorY + 8;
    const blobs = [
      [0, 0, width, 34],
      [-width * 0.34, -5, width * 0.42, 27],
      [width * 0.3, -3, width * 0.46, 30],
    ] as const;
    // Primero toda la tinta y luego el relleno: así las manchas forman un solo charco.
    for (const [dx, dy, w, h] of blobs) {
      g.fillStyle(COLORS.ink).fillEllipse(middle + dx, y + dy, w + 8, h + 8);
    }
    for (const [dx, dy, w, h] of blobs) g.fillStyle(POO).fillEllipse(middle + dx, y + dy, w, h);
    g.fillStyle(POO_LIGHT).fillEllipse(middle - width * 0.08, y - 4, width * 0.6, 14);
    g.fillStyle(POO_SHINE, 0.9).fillEllipse(middle - width * 0.2, y - 8, width * 0.18, 5);
    // Burbujas que crecen y revientan.
    for (let i = 0; i < 3; i++) {
      const life = (timeMs / 620 + i * 0.37) % 1;
      const bx = left + (right - left) * (0.2 + i * 0.3);
      g.fillStyle(POO_LIGHT).fillCircle(bx, y - 5 - life * 6, 2 + life * 5);
      g.lineStyle(2, COLORS.ink).strokeCircle(bx, y - 5 - life * 6, 2 + life * 5);
    }
    // Tufo.
    g.lineStyle(4, STINK, 0.9);
    for (let i = 0; i < 2; i++) {
      const sx = left + (right - left) * (0.25 + i * 0.5);
      const points = Array.from({ length: 7 }, (_, k) => {
        const rise = k * 6;
        return new Phaser.Math.Vector2(sx + Math.sin(timeMs / 130 + k + i) * 5, y - 24 - rise);
      });
      g.strokePoints(points);
    }
  }

  /** Dos baguettitas arriba a la izquierda: las caídas que quedan. */
  private drawLives(falls: number): void {
    const g = this.lives.clear();
    for (let i = 0; i < MAX_FALLS; i++) {
      const x = this.area.x + 24 + i * 30;
      const y = this.area.y + 14;
      const lost = i >= MAX_FALLS - falls;
      g.fillStyle(lost ? POO : CRUST).fillRoundedRect(x, y, 18, 46, 9);
      g.lineStyle(3, COLORS.ink).strokeRoundedRect(x, y, 18, 46, 9);
      if (lost) {
        g.lineStyle(5, SHOE).lineBetween(x - 4, y + 8, x + 22, y + 38);
        g.lineBetween(x + 22, y + 8, x - 4, y + 38);
      } else {
        g.lineStyle(3, CRUMB);
        for (const dy of [12, 22, 32]) g.lineBetween(x + 4, y + dy + 4, x + 14, y + dy - 2);
      }
    }
  }

  private paintHero(pose: Pose, falls: number): void {
    this.paintLegs(pose);
    this.paintBody(pose, falls);
  }

  /** Las piernas cuelgan de la cadera (el origen de su dibujo): así pueden patalear solas. */
  private paintLegs({ mood, seat, stride, timeMs }: Pose): void {
    const g = this.legs.clear().setPosition(0, -seat);
    for (const side of [-1, 1]) {
      const phase = stride + (side > 0 ? Math.PI : 0);
      let foot = {
        x: side * 10 + Math.sin(phase) * 24,
        y: seat - Math.max(0, Math.cos(phase)) * 16,
      };
      let knee = { x: side * 8 + Math.sin(phase) * 8 + 8, y: seat * 0.55 };
      if (mood === 'jump') {
        foot = { x: side * 22 - 12, y: seat * 0.62 };
        knee = { x: side * 18 + 14, y: seat * 0.35 };
      } else if (mood === 'dizzy' && seat <= HERO.hip) {
        foot = { x: side * 46, y: seat };
        knee = { x: side * 24, y: seat * 0.4 };
      } else if (mood === 'ride' || (mood === 'dizzy' && seat > HERO.hip)) {
        // Pedaleando: el pie da vueltas alrededor del eje.
        const turn = timeMs / 75 + (side > 0 ? Math.PI : 0);
        foot = { x: Math.cos(turn) * 13 + side * 4, y: seat - WHEEL.radius + Math.sin(turn) * 13 };
        knee = { x: foot.x * 0.5 + side * 8 + 16, y: foot.y * 0.45 };
      } else if (mood === 'lose') {
        foot = { x: side * 30, y: seat + 8 };
        knee = { x: side * 24, y: seat * 0.45 };
      }
      g.lineStyle(10, COLORS.ink);
      g.lineBetween(side * 10, -4, knee.x, knee.y);
      g.lineBetween(knee.x, knee.y, foot.x, foot.y - 6);
      g.lineStyle(4, CRUST_SHADE);
      g.lineBetween(side * 10, -4, knee.x, knee.y);
      g.lineBetween(knee.x, knee.y, foot.x, foot.y - 6);
      g.fillStyle(COLORS.ink).fillEllipse(foot.x + 6, foot.y - 6, 30, 17);
      g.fillStyle(SHOE).fillEllipse(foot.x + 6, foot.y - 7, 24, 11);
      g.fillStyle(CRUMB, 0.7).fillEllipse(foot.x + 11, foot.y - 10, 8, 3);
    }
  }

  private paintBody({ mood, seat, stride, timeMs }: Pose, falls: number): void {
    const { width, height } = HERO;
    const g = this.body.clear().setPosition(0, -seat);
    const x = -width / 2;
    const top = -height;

    // El brazo de atrás va detrás del pan.
    this.paintArm(g, -1, mood, stride, timeMs);
    g.fillStyle(CRUST).fillRoundedRect(x, top, width, height, width / 2);
    g.fillStyle(CRUST_SHADE).fillRoundedRect(
      x + width * 0.66,
      top + 22,
      width * 0.24,
      height - 40,
      7,
    );
    g.fillStyle(CRUMB, 0.45).fillRoundedRect(x + 8, top + 18, 9, height * 0.55, 4);
    g.lineStyle(INK_WIDTH, COLORS.ink).strokeRoundedRect(x, top, width, height, width / 2);
    // Los cortes del pan, debajo de la cara.
    for (let i = 0; i < 2; i++) {
      const y = top + 82 + i * 22;
      g.lineStyle(11, COLORS.ink).lineBetween(-15, y + 9, 15, y - 7);
      g.lineStyle(6, CRUMB).lineBetween(-14, y + 8, 14, y - 6);
    }
    if (falls > 0) this.paintStains(g, top);
    this.paintFace(g, top + 34, mood);
    this.paintArm(g, 1, mood, stride, timeMs);
  }

  /** Rebozada de la caída: manchas que ya no se quitan. */
  private paintStains(g: Phaser.GameObjects.Graphics, top: number): void {
    const blobs = [
      [-16, 6, 11],
      [2, 3, 13],
      [17, 10, 8],
      [13, 70, 10],
      [-19, 92, 9],
      [6, 108, 7],
    ] as const;
    for (const [bx, by, r] of blobs) {
      g.fillStyle(POO).fillCircle(bx, top + by, r);
      g.fillRoundedRect(bx - 3, top + by, 6, r + 9, 3);
      g.fillStyle(POO_LIGHT).fillCircle(bx - r * 0.3, top + by - r * 0.3, r * 0.3);
    }
  }

  private paintArm(
    g: Phaser.GameObjects.Graphics,
    side: number,
    mood: Mood,
    stride: number,
    timeMs: number,
  ): void {
    const shoulder = { x: side * (HERO.width / 2 - 4), y: -HERO.height * 0.45 };
    let hand = {
      x: shoulder.x + side * 14 + Math.sin(stride + (side > 0 ? 0 : Math.PI)) * 20,
      y: shoulder.y + 20,
    };
    if (mood === 'jump' || mood === 'win') hand = { x: side * 52, y: -HERO.height * 0.82 };
    else if (mood === 'ride' || mood === 'dizzy') {
      // Molinillo para no perder el equilibrio.
      const turn = timeMs / 80 + (side > 0 ? 0 : Math.PI);
      hand = {
        x: shoulder.x + side * 22 + Math.cos(turn) * 12,
        y: shoulder.y + Math.sin(turn) * 30,
      };
    } else if (mood === 'plant' || mood === 'lose') hand = { x: side * 56, y: -HERO.height * 0.5 };
    g.lineStyle(8, COLORS.ink).lineBetween(shoulder.x, shoulder.y, hand.x, hand.y);
    g.fillStyle(CRUMB).fillCircle(hand.x, hand.y, 9);
    g.lineStyle(3, COLORS.ink).strokeCircle(hand.x, hand.y, 9);
  }

  private paintFace(g: Phaser.GameObjects.Graphics, y: number, mood: Mood): void {
    for (const side of [-1, 1]) {
      const x = side * 13 + 5;
      if (mood === 'dizzy' || mood === 'lose') {
        g.fillStyle(CRUMB).fillCircle(x, y, 11);
        g.lineStyle(3, COLORS.ink).strokeCircle(x, y, 11);
        g.lineBetween(x - 6, y - 6, x + 6, y + 6).lineBetween(x - 6, y + 6, x + 6, y - 6);
      } else if (mood === 'plant') {
        g.lineStyle(4, COLORS.ink);
        g.lineBetween(x + side * 8, y - 7, x - side * 6, y);
        g.lineBetween(x - side * 6, y, x + side * 8, y + 7);
      } else if (mood === 'win') {
        g.lineStyle(4, COLORS.ink).beginPath();
        g.arc(x, y + 3, 8, Math.PI, 0).strokePath();
      } else {
        const wide = mood === 'surprised' || mood === 'jump';
        g.fillStyle(0xffffff).fillCircle(x, y, wide ? 13 : 11);
        g.lineStyle(3, COLORS.ink).strokeCircle(x, y, wide ? 13 : 11);
        g.fillStyle(COLORS.ink).fillCircle(x + 4, y + (mood === 'jump' ? 4 : 1), wide ? 3.5 : 5);
        // Cejas: decidida al correr, asustada en el monociclo.
        const slant = mood === 'run' ? 1 : -1;
        g.lineStyle(4, COLORS.ink);
        g.lineBetween(x + side * 10, y - 16 - 4 * slant, x - side * 8, y - 16 + 4 * slant);
      }
    }
    const mouth = y + 24;
    if (mood === 'jump' || mood === 'surprised') {
      g.fillStyle(COLORS.ink).fillEllipse(6, mouth, 15, 19);
      g.fillStyle(SHOE).fillEllipse(6, mouth + 5, 9, 6);
    } else if (mood === 'run') {
      // Sonrisa de fugitiva, con un diente.
      g.fillStyle(COLORS.ink)
        .slice(5, mouth - 4, 14, 0, Math.PI)
        .fillPath();
      g.fillStyle(0xffffff).fillRect(1, mouth - 4, 7, 6);
    } else if (mood === 'win' || mood === 'dizzy' || mood === 'lose') {
      g.lineStyle(4, COLORS.ink).lineBetween(-8, mouth - 2, 18, mouth - 2);
      g.fillStyle(SHOE).fillRoundedRect(2, mouth - 2, 13, 18, 6);
      g.lineStyle(3, COLORS.ink).strokeRoundedRect(2, mouth - 2, 13, 18, 6);
    } else {
      g.lineStyle(4, COLORS.ink).beginPath();
      g.arc(5, mouth + 8, 11, Math.PI * 1.15, Math.PI * 1.85).strokePath();
    }
  }

  /** El monociclo entra rodando por la derecha y se le mete debajo. */
  private drawWheel(run: Run, distance: number, height: number): void {
    const left = run.mountMs - run.elapsedMs;
    const g = this.wheel.clear();
    if (left > ROLL_IN_MS) return;
    const far = this.area.right - 50 * this.scale - this.feetX;
    const x = this.feetX + far * Math.max(0, left / ROLL_IN_MS);
    // Saltando, va detrás de ella: no se despegan.
    g.setPosition(x, this.floorY - (run.riding ? height : 0));
    this.paintWheel(g, distance / WHEEL.radius + Math.max(0, left) / 60);
  }

  private paintWheel(g: Phaser.GameObjects.Graphics, turn: number): void {
    const { radius, saddle } = WHEEL;
    g.lineStyle(9, TYRE).strokeCircle(0, -radius, radius - 4);
    g.lineStyle(3, COLORS.ink).strokeCircle(0, -radius, radius);
    g.lineStyle(3, METAL).strokeCircle(0, -radius, radius - 9);
    for (let i = 0; i < 4; i++) {
      const angle = turn + (i * Math.PI) / 4;
      const [dx, dy] = [Math.cos(angle) * (radius - 9), Math.sin(angle) * (radius - 9)];
      g.lineStyle(2, METAL).lineBetween(-dx, -radius - dy, dx, -radius + dy);
    }
    g.lineStyle(9, COLORS.ink).lineBetween(0, -radius, 0, -saddle);
    g.lineStyle(4, METAL).lineBetween(0, -radius, 0, -saddle);
    g.fillStyle(METAL).fillCircle(0, -radius, 6);
    g.fillStyle(SHOE).fillRoundedRect(-24, -saddle - 6, 48, 13, 6);
    g.lineStyle(3, COLORS.ink).strokeRoundedRect(-24, -saddle - 6, 48, 13, 6);
  }

  private drawEffects(run: Run, sinceFall: number): void {
    const g = this.effects.clear();
    const s = this.scale;
    // Pedete propulsor al despegar.
    const sinceJump = run.elapsedMs - (run.jumpAtMs ?? -Infinity);
    if (sinceJump < PUFF_MS) {
      const age = sinceJump / PUFF_MS;
      for (let i = 0; i < 3; i++) {
        g.fillStyle(STINK, 0.85 * (1 - age)).fillCircle(
          this.feetX - 36 * s - age * (30 + i * 22),
          this.floorY - (22 + i * 9) * s,
          (7 + i * 3 + age * 9) * s,
        );
      }
    } else if (!run.airborne && !run.splayed && !run.riding) {
      // Polvo de la carrera.
      for (let i = 0; i < 3; i++) {
        const age = (run.elapsedMs / 300 + i / 3) % 1;
        g.fillStyle(CRUMB, 0.55 * (1 - age)).fillCircle(
          this.feetX - 30 - age * 70,
          this.floorY - 8 - age * 14,
          4 + age * 7,
        );
      }
    }
    if (sinceFall < SPLASH_MS) {
      const t = sinceFall / SPLASH_MS;
      for (let i = 0; i < 11; i++) {
        const spread = (i - 5) / 5;
        const lift = 70 + ((i * 37) % 60);
        g.fillStyle(i % 3 ? POO : POO_LIGHT).fillCircle(
          this.feetX + 70 * s + spread * t * 150,
          Math.min(this.floorY + 8, this.floorY - (lift * 4 * t * (1 - t) + 4) * s),
          (9 - Math.abs(spread) * 4) * (1 - t * 0.4),
        );
      }
    }
    if (run.splayed) {
      const headY = this.floorY - (HERO.hip + HERO.height + 4) * s * (run.riding ? 1.15 : 0.86);
      for (let i = 0; i < 3; i++) {
        const angle = run.elapsedMs / 130 + (i * Math.PI * 2) / 3;
        this.paintStar(g, this.feetX - 30 + Math.cos(angle) * 40, headY + Math.sin(angle) * 11, 10);
      }
    }
  }

  /** Una nube con el borde de tinta por fuera, no en cada bola. */
  private paintCloud(g: Phaser.GameObjects.Graphics, r: number): void {
    const balls = [
      [0, 0, 1],
      [r * 0.9, r * 0.2, 0.75],
      [-r * 0.85, r * 0.25, 0.7],
      [r * 0.1, -r * 0.75, 0.72],
    ] as const;
    for (const [x, y, size] of balls) g.fillStyle(COLORS.ink).fillCircle(x, y, r * size + 3);
    for (const [x, y, size] of balls) g.fillStyle(STINK).fillCircle(x, y, r * size);
  }

  private paintStar(g: Phaser.GameObjects.Graphics, x: number, y: number, r: number): void {
    const points = Array.from({ length: 10 }, (_, k) => {
      const t = (k / 10) * Math.PI * 2 - Math.PI / 2;
      const radius = k % 2 ? r * 0.45 : r;
      return new Phaser.Math.Vector2(x + Math.cos(t) * radius, y + Math.sin(t) * radius);
    });
    g.fillStyle(STAR).fillPoints(points, true);
    g.lineStyle(2, COLORS.ink).strokePoints(points, true, true);
  }

  /** Gana: brinco, media vuelta, culo en pompa y pedorreta. */
  private celebrate(run: Run): void {
    const riding = run.riding;
    const seat = riding ? WHEEL.saddle : HERO.hip;
    const s = this.scale;
    this.paintHero({ mood: 'win', seat, stride: 0, timeMs: 0 }, run.falls);
    this.hero.setPosition(this.feetX, this.floorY).setAngle(0).setScale(s);
    this.wheel.setPosition(this.feetX, this.floorY);
    // La última pisada puede caer en mitad del salto: baja de golpe y celebra.
    this.scene.tweens.add({
      targets: this.hero,
      angle: 26,
      y: this.floorY - 34 * s,
      duration: 230,
      ease: 'Back.easeOut',
    });
    if (riding) {
      this.scene.tweens.add({
        targets: this.wheel,
        y: this.floorY - 34 * s,
        duration: 230,
        ease: 'Back.easeOut',
      });
    }
    for (let i = 0; i < 7; i++) {
      const puff = this.scene.add.graphics().setPosition(this.feetX - 34 * s, this.floorY - 70 * s);
      this.paintCloud(puff, 15 * s);
      puff.setScale(0.2);
      this.extras.push(puff);
      this.scene.tweens.add({
        targets: puff,
        x: this.feetX - (50 + i * 16) * s,
        y: this.floorY - (40 + ((i * 47) % 100)) * s,
        scale: 1 + (i % 3) * 0.35,
        alpha: { from: 1, to: 0.55 },
        duration: 420,
        delay: i * 55,
        ease: 'Cubic.easeOut',
      });
    }
    for (let i = 0; i < 6; i++) {
      const star = this.scene.add.graphics().setPosition(this.feetX, this.floorY - 140 * s);
      this.paintStar(star, 0, 0, 18);
      this.extras.push(star);
      const angle = -Math.PI * (0.08 + (i / 5) * 0.84);
      this.scene.tweens.add({
        targets: star,
        x: this.feetX + Math.cos(angle) * 165,
        y: this.floorY - 140 * s + Math.sin(angle) * 105 * s,
        angle: 150,
        duration: 480,
        ease: 'Cubic.easeOut',
      });
    }
  }

  /** Pierde: clavada de cabeza en el charco, pataleando, y el monociclo se va solo. */
  private sink(run: Run): void {
    const s = this.scale;
    const headX = this.feetX + 30 * s;
    this.paintHero({ mood: 'lose', seat: HERO.hip, stride: 0, timeMs: 0 }, run.falls);
    // Boca abajo: el origen queda arriba y la cabeza, hundida en el suelo.
    const upside = this.floorY - (HERO.hip + HERO.height - 22) * s;
    this.hero
      .setPosition(headX, upside - 70 * s)
      .setAngle(110)
      .setScale(s);
    this.scene.tweens.add({
      targets: this.hero,
      y: upside,
      angle: 180,
      duration: 260,
      ease: 'Quad.easeIn',
    });
    this.scene.tweens.add({
      targets: this.legs,
      angle: { from: -16, to: 16 },
      duration: 90,
      yoyo: true,
      repeat: 5,
      delay: 260,
    });

    // El charco que se la traga, por delante de la cabeza.
    const pool = this.scene.add.graphics().setPosition(headX, this.floorY + 6);
    pool.fillStyle(COLORS.ink).fillEllipse(0, 0, 170, 40);
    pool.fillStyle(POO).fillEllipse(0, 0, 162, 32);
    pool.fillStyle(POO_LIGHT).fillEllipse(-20, -5, 80, 12);
    pool.setScale(0.5);
    this.extras.push(pool);
    this.scene.tweens.add({ targets: pool, scale: 1, duration: 300, ease: 'Back.easeOut' });

    for (let i = 0; i < 12; i++) {
      const drop = this.scene.add.graphics().setPosition(headX, this.floorY - 6);
      drop.fillStyle(i % 3 ? POO : POO_LIGHT).fillCircle(0, 0, 8 + (i % 4) * 2);
      drop.setAlpha(0);
      this.extras.push(drop);
      const spread = (i - 5.5) / 5.5;
      this.scene.tweens.add({
        targets: drop,
        x: headX + spread * 190,
        alpha: { from: 1, to: 1 },
        duration: 480,
        delay: 220,
      });
      this.scene.tweens.add({
        targets: drop,
        y: this.floorY - (60 + ((i * 41) % 90)) * s,
        duration: 240,
        delay: 220,
        ease: 'Quad.easeOut',
        yoyo: true,
        onComplete: () => drop.setVisible(false),
      });
    }

    if (!run.riding) return;
    this.wheel.setPosition(this.feetX, this.floorY);
    this.scene.tweens.add({
      targets: this.wheel,
      x: this.area.right - 60,
      angle: 24,
      duration: 800,
      ease: 'Sine.easeOut',
    });
  }
}
