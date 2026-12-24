import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import type { Bug, Hiding, InspectorState } from './logic';

/**
 * Dibujo de "¡Escóndelas!": el inspector enano, las cucarachas y el gorro, en estilo cómic. Todo por código y
 * provisional. Lee la lógica y la pinta: aquí no se decide nada.
 */

type Graphics = Phaser.GameObjects.Graphics;
type Container = Phaser.GameObjects.Container;

const PALETTE = {
  skin: 0xe0a878,
  skinDark: 0xc4885c,
  hair: 0x6b3822,
  coat: 0x7a8450,
  coatDark: 0x59623a,
  cap: 0x4a5568,
  capDark: 0x343c4c,
  gold: 0xe0c060,
  white: 0xfaf4e0,
  red: 0xb04a34,
  tape: 0xe8d8a8,
  glass: 0xd8ecec,
  bug: 0x8c4a26,
  bugShine: 0xb8703c,
  hat: 0xfaf4e0,
  hatShade: 0xe4d4b4,
  gaze: 0xffd850,
  drop: 0x9cc4d8,
};

const INK = 5;
const DEPTH = { gaze: 1, inspector: 2, bug: 4, hat: 6, held: 10 };
/** Ojos del inspector, desde el borde de arriba de la zona: de ahí sale la mirada. */
const EYE_Y = 74;
/** El inspector sube un poco, para que en hora punta el gorro no le tape los pies. */
const LIFT = 6;
const TURN_MS = 90;
const CRAWL_MS = 220;
const SWALLOW_MS = 90;
const WALK_MS = 700;
const FLY_MS = 320;
/** Lo que engorda el gorro con cada cucaracha. */
const GROWTH = 0.05;

interface BugSprite {
  root: Container;
  hidden: boolean;
}

export class HidingView {
  private readonly gaze: Graphics;
  private readonly inspector: Container;
  private readonly poses: Record<InspectorState, Graphics>;
  private readonly mustache: Graphics;
  private readonly alert: Graphics;
  private readonly sneeze: Graphics;
  private readonly hat: Container;
  private readonly hatArt: Graphics;
  private readonly bugs: BugSprite[] = [];
  private readonly extras: Graphics[] = [];
  private pose: InspectorState = 'back';
  private inside = -1;
  private finished = false;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
  ) {
    this.gaze = scene.add.graphics().setDepth(DEPTH.gaze);
    this.poses = {
      back: scene.add.graphics(),
      warning: scene.add.graphics(),
      looking: scene.add.graphics(),
      sneezing: scene.add.graphics(),
    };
    paintBack(this.poses.back);
    paintProfile(this.poses.warning);
    paintFront(this.poses.looking, false);
    paintFront(this.poses.sneezing, true);
    this.mustache = scene.add.graphics();
    paintMustache(this.mustache);
    this.alert = scene.add.graphics().setPosition(92, 52);
    paintAlert(this.alert);
    this.sneeze = scene.add.graphics();
    paintSneeze(this.sneeze);
    this.inspector = scene.add
      .container(area.x + area.width / 2, area.y - LIFT, [
        ...Object.values(this.poses),
        this.mustache,
        this.sneeze,
        this.alert,
      ])
      .setDepth(DEPTH.inspector);
    this.hatArt = scene.add.graphics();
    this.hat = scene.add.container(0, 0, [this.hatArt]).setDepth(DEPTH.hat);
    this.show('back');
  }

  /** `timeMs` es tiempo de juego, para que los meneos se paren con la pausa. */
  draw(hiding: Hiding, timeMs: number): void {
    if (this.finished) return;
    if (hiding.inspector !== this.pose) this.turn(hiding.inspector);
    this.drawGaze(hiding.inspector === 'looking', hiding.watching);
    this.drawHat(hiding);
    for (const bug of hiding.bugs) this.drawBug(hiding, bug, timeMs);
    // El aviso: el bigote se despega y tiembla, y la exclamación late.
    if (hiding.inspector === 'warning') {
      this.mustache.setAngle(30 + Math.sin(timeMs / 35) * 8);
      this.alert.setScale(1 + Math.sin(timeMs / 60) * 0.12);
    }
  }

  /** Remate. Ya no habrá `update`. */
  finish(hiding: Hiding, success: boolean): void {
    this.draw(hiding, 0);
    this.finished = true;
    if (success) return this.walkAway();
    this.show('looking');
    this.drawGaze(true, true);
    if (hiding.caught !== undefined) this.denounce(hiding.caught);
  }

  /** Se puede llamar más de una vez. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    const objects = [
      this.gaze,
      this.mustache,
      this.alert,
      this.inspector,
      this.hat,
      ...this.bugs.map((sprite) => sprite.root),
      ...this.extras,
    ];
    for (const object of objects) this.scene.tweens.killTweensOf(object);
    for (const object of objects) object.destroy();
  }

  private show(state: InspectorState): void {
    this.pose = state;
    for (const [name, art] of Object.entries(this.poses)) art.setVisible(name === state);
    // De espaldas no se le ve el bigote.
    this.mustache.setVisible(state !== 'back');
    if (state === 'warning') this.mustache.setPosition(66, 134).setAngle(30);
    else this.mustache.setPosition(0, state === 'sneezing' ? 106 : 113).setAngle(0);
    this.alert.setVisible(state === 'warning');
    this.sneeze.setVisible(state === 'sneezing');
  }

  private turn(state: InspectorState): void {
    this.show(state);
    this.scene.tweens.killTweensOf(this.inspector);
    this.inspector.setScale(0.7, 1);
    this.scene.tweens.add({ targets: this.inspector, scaleX: 1, duration: TURN_MS });
  }

  /** Un foco desde sus ojos que tiñe el mostrador entero: se nota aunque mires a otro lado. */
  private drawGaze(looking: boolean, watching: boolean): void {
    const g = this.gaze.clear();
    if (!looking) return;
    const { x, y, width, height, centerX, right, bottom } = this.area;
    const cone = [
      [centerX - 30, y + EYE_Y],
      [centerX + 30, y + EYE_Y],
      [right - 6, bottom - 160],
      [right - 6, bottom - 6],
      [x + 6, bottom - 6],
      [x + 6, bottom - 160],
    ].map(([px, py]) => new Phaser.Math.Vector2(px, py));
    // Más flojo durante la gracia: se ve venir.
    g.fillStyle(PALETTE.gaze, watching ? 0.4 : 0.22).fillPoints(cone, true);
    g.lineStyle(4, PALETTE.red, watching ? 1 : 0.5).strokePoints(cone, true, true);
    g.lineStyle(8, PALETTE.red, watching ? 1 : 0.5);
    g.strokeRoundedRect(x + 4, y + 4, width - 8, height - 8, 16);
  }

  private drawHat({ hat, bugs }: Hiding): void {
    this.hat.setPosition(this.area.x + hat.x, this.area.y + hat.y);
    const inside = bugs.filter((bug) => bug.hidden).length;
    if (inside === this.inside) return;
    const grew = this.inside >= 0 && inside > this.inside;
    this.inside = inside;
    paintHat(this.hatArt, inside);
    this.scene.tweens.killTweensOf(this.hat);
    const scale = 1 + inside * GROWTH;
    this.hat.setScale(scale);
    if (!grew) return;
    this.hat.setScale(scale * 1.15, scale * 0.8);
    this.scene.tweens.add({
      targets: this.hat,
      scaleX: scale,
      scaleY: scale,
      duration: SWALLOW_MS,
    });
  }

  private drawBug(hiding: Hiding, bug: Bug, timeMs: number): void {
    const x = this.area.x + bug.x;
    const y = this.area.y + bug.y;
    let sprite = this.bugs[bug.id];
    if (!sprite) {
      const art = this.scene.add.graphics();
      paintBug(art);
      sprite = { root: this.scene.add.container(x, y, [art]), hidden: false };
      this.bugs[bug.id] = sprite;
    }
    const { root } = sprite;
    const held = hiding.held === bug;
    const came = sprite.hidden && !bug.hidden;
    sprite.hidden = bug.hidden;
    root.setVisible(!bug.hidden);
    root.setDepth(held ? DEPTH.held : DEPTH.bug).setScale(held ? 1.1 : 1);
    if (came) {
      // La fugitiva asoma del gorro y corre a su sitio, por encima de él.
      root.setPosition(this.hat.x, this.hat.y).setDepth(DEPTH.held);
      this.scene.tweens.add({ targets: root, x, y, duration: CRAWL_MS });
      return;
    }
    if (held) this.scene.tweens.killTweensOf(root);
    if (!this.scene.tweens.isTweening(root)) root.setPosition(x, y);
    // Se menean mientras él no mira; en cuanto avisa, quietas como estatuas.
    const calm = hiding.inspector === 'back' || hiding.inspector === 'sneezing';
    root.setAngle(calm && !held ? Math.sin(timeMs / 90 + bug.id * 2) * 7 : 0);
  }

  /** Te ha visto: pita, se le vuela el bigote y la culpable queda señalada. */
  private denounce(id: number): void {
    const { root } = this.bugs[id]!;
    const ring = this.scene.add
      .graphics()
      .setDepth(DEPTH.bug - 1)
      .setPosition(root.x, root.y);
    ring.fillStyle(PALETTE.red, 0.75).fillCircle(0, 0, 46);
    ring.lineStyle(INK, COLORS.ink).strokeCircle(0, 0, 46);
    const whistle = this.scene.add.graphics().setDepth(DEPTH.held);
    whistle.setPosition(this.area.centerX, this.area.y + 122);
    paintWhistle(whistle);
    this.extras.push(ring, whistle);
    // El bigote sale del inspector para volar por su cuenta.
    this.scene.tweens.killTweensOf(this.inspector);
    this.inspector.setScale(1).remove(this.mustache);
    this.mustache.setDepth(DEPTH.held).setPosition(this.area.centerX, this.area.y + 113);
    this.scene.tweens.add({
      targets: this.mustache,
      x: this.area.centerX - 170,
      y: this.area.y + 62,
      angle: -400,
      duration: FLY_MS,
      ease: 'Cubic.easeOut',
    });
  }

  /** El gorro echa patas y se larga a espaldas del inspector. */
  private walkAway(): void {
    this.show('back');
    this.gaze.clear();
    const legs = this.scene.add.graphics();
    for (const side of [-1, 1]) {
      legs.lineStyle(10, COLORS.ink).lineBetween(side * 30, 34, side * 42, 60);
      legs.fillStyle(COLORS.ink).fillEllipse(side * 50, 61, 30, 13);
    }
    this.hat.addAt(legs, 0);
    this.scene.tweens.killTweensOf(this.hat);
    this.scene.tweens.add({ targets: this.hat, x: this.hat.x + 260, duration: WALK_MS });
    this.scene.tweens.add({
      targets: this.hat,
      y: this.hat.y - 14,
      angle: 7,
      duration: WALK_MS / 8,
      yoyo: true,
      repeat: 3,
    });
  }
}

function points(list: readonly (readonly [number, number])[]): Phaser.Math.Vector2[] {
  return list.map(([x, y]) => new Phaser.Math.Vector2(x, y));
}

/** Polígono relleno y entintado. */
function shape(g: Graphics, color: number, list: readonly (readonly [number, number])[]): void {
  const outline = points(list);
  g.fillStyle(color).fillPoints(outline, true);
  g.lineStyle(INK, COLORS.ink).strokePoints(outline, true, true);
}

function oval(g: Graphics, color: number, x: number, y: number, w: number, h: number): void {
  g.fillStyle(color).fillEllipse(x, y, w, h);
  g.lineStyle(INK, COLORS.ink).strokeEllipse(x, y, w, h);
}

/** Piernas cortas y gabardina: es un enano. */
function paintBody(g: Graphics): void {
  for (const side of [-1, 1]) {
    shape(g, PALETTE.capDark, [
      [side * 8, 180],
      [side * 34, 180],
      [side * 34, 198],
      [side * 8, 198],
    ]);
    oval(g, COLORS.ink, side * 26, 200, 40, 14);
  }
  shape(g, PALETTE.coat, [
    [-40, 114],
    [40, 114],
    [58, 186],
    [-58, 186],
  ]);
}

/** De espaldas: ni ojos ni bigote; la nuca, las orejas y las manos atrás. */
function paintBack(g: Graphics): void {
  paintBody(g);
  g.lineStyle(4, PALETTE.coatDark).lineBetween(0, 120, 0, 182);
  for (const side of [-1, 1]) oval(g, PALETTE.skin, side * 46, 86, 22, 30);
  oval(g, PALETTE.skin, 0, 80, 90, 86);
  oval(g, PALETTE.hair, 0, 82, 84, 56);
  // La gorra, por detrás: sin visera y con la correa.
  shape(g, PALETTE.cap, [
    [-48, 62],
    [-40, 28],
    [-16, 16],
    [16, 16],
    [40, 28],
    [48, 62],
  ]);
  g.lineStyle(6, PALETTE.capDark).lineBetween(-40, 54, 40, 54);
  // Manos cruzadas a la espalda, con su carpeta de apuntar.
  shape(g, PALETTE.white, [
    [-22, 130],
    [22, 130],
    [22, 176],
    [-22, 176],
  ]);
  g.lineStyle(3, COLORS.ink).lineBetween(-13, 143, 13, 143).lineBetween(-13, 153, 13, 153);
  for (const side of [-1, 1]) {
    g.lineStyle(16, COLORS.ink).lineBetween(side * 42, 124, side * 18, 166);
    g.lineStyle(9, PALETTE.coatDark).lineBetween(side * 42, 124, side * 18, 166);
    oval(g, PALETTE.skin, side * 16, 168, 22, 18);
  }
}

/** La gorra de frente: copa, visera y chapa. */
function paintCap(g: Graphics, shift: number): void {
  shape(g, PALETTE.cap, [
    [-46, 54],
    [-42, 26],
    [-18, 12],
    [18, 12],
    [42, 26],
    [46, 54],
  ]);
  shape(g, PALETTE.capDark, [
    [-44 + shift, 50],
    [44 + shift, 50],
    [52 + shift, 62],
    [-52 + shift, 62],
  ]);
  oval(g, PALETTE.gold, shift / 2, 32, 20, 22);
}

/** De perfil, empezando a girarse: la nariz por delante y un ojo de reojo. */
function paintProfile(g: Graphics): void {
  paintBody(g);
  g.lineStyle(4, PALETTE.coatDark).lineBetween(20, 118, 30, 182);
  oval(g, PALETTE.skin, 4, 80, 86, 86);
  oval(g, PALETTE.hair, -24, 86, 34, 58);
  oval(g, PALETTE.skinDark, -8, 86, 20, 28);
  oval(g, PALETTE.skin, 50, 90, 40, 28);
  oval(g, PALETTE.white, 26, 76, 24, 24);
  g.fillStyle(COLORS.ink).fillCircle(33, 76, 6);
  g.lineStyle(7, COLORS.ink).lineBetween(12, 60, 40, 66);
  paintCap(g, 22);
}

/** De frente. `sneezing`: con los ojos cerrados y la boca abierta, o sea, sin peligro. */
function paintFront(g: Graphics, sneezing: boolean): void {
  paintBody(g);
  // Solapas y corbata.
  shape(g, PALETTE.white, [
    [-18, 116],
    [18, 116],
    [0, 148],
  ]);
  shape(g, PALETTE.red, [
    [-6, 122],
    [6, 122],
    [9, 154],
    [0, 164],
    [-9, 154],
  ]);
  for (const side of [-1, 1]) oval(g, PALETTE.skin, side * 46, 86, 22, 30);
  oval(g, PALETTE.skin, 0, 80, 90, 86);
  for (const side of [-1, 1]) {
    const x = side * 21;
    if (sneezing) {
      g.lineStyle(6, COLORS.ink);
      g.lineBetween(x - side * 12, 70, x + side * 4, 77);
      g.lineBetween(x + side * 4, 77, x - side * 12, 84);
    } else {
      oval(g, PALETTE.white, x, 76, 36, 36);
      g.fillStyle(COLORS.ink).fillCircle(x - side * 3, 78, 7);
    }
  }
  paintCap(g, 0);
  if (!sneezing) {
    // Ceño fruncido, por delante de la visera.
    g.lineStyle(8, COLORS.ink);
    for (const side of [-1, 1]) g.lineBetween(side * 40, 60, side * 7, 70);
  }
  if (sneezing) oval(g, COLORS.ink, 0, 115, 24, 20);
  oval(g, PALETTE.skinDark, 0, 95, 26, 24);
}

/** El bigote postizo, con su celo a la vista. Centrado en su origen. */
function paintMustache(g: Graphics): void {
  for (const side of [-1, 1]) {
    shape(g, COLORS.ink, [
      [0, -6],
      [side * 18, -10],
      [side * 36, -4],
      [side * 48, -16],
      [side * 50, 2],
      [side * 36, 12],
      [side * 16, 10],
      [0, 4],
    ]);
  }
  g.fillStyle(PALETTE.tape, 0.9).fillRect(-7, -13, 14, 16);
  g.lineStyle(2, COLORS.ink).strokeRect(-7, -13, 14, 16);
}

function paintAlert(g: Graphics): void {
  const star = Array.from({ length: 16 }, (_, i) => {
    const angle = (i / 16) * Math.PI * 2;
    const radius = i % 2 === 0 ? 38 : 26;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
  });
  shape(g, PALETTE.gaze, star);
  g.fillStyle(COLORS.ink).fillRoundedRect(-6, -22, 12, 28, 5);
  g.fillCircle(0, 17, 7);
}

/** La rociada del estornudo. */
function paintSneeze(g: Graphics): void {
  for (const side of [-1, 1]) {
    for (const [x, y, r] of [
      [52, 116, 11],
      [76, 104, 7],
      [80, 132, 9],
      [102, 118, 5],
    ] as const) {
      oval(g, PALETTE.drop, side * x, y, r * 2, r * 2);
    }
  }
}

function paintWhistle(g: Graphics): void {
  shape(g, PALETTE.gold, [
    [-10, -10],
    [30, -10],
    [30, 2],
    [12, 2],
    [-10, 2],
  ]);
  oval(g, PALETTE.gold, -10, 2, 28, 28);
  g.lineStyle(6, PALETTE.red);
  for (const [x, y] of [
    [48, -24],
    [56, -4],
    [48, 16],
  ] as const) {
    g.lineBetween(x - 10, y * 0.5 - 2, x + 8, y);
  }
}

/** Una cucaracha cabezona vista desde arriba, mirando hacia arriba. */
function paintBug(g: Graphics): void {
  g.lineStyle(5, COLORS.ink);
  for (const side of [-1, 1]) {
    for (const [y, dy] of [
      [-4, -12],
      [8, 2],
      [18, 16],
    ] as const) {
      g.strokePoints(
        points([
          [side * 16, y],
          [side * 30, y + dy / 2],
          [side * 36, y + dy],
        ]),
      );
    }
    g.strokePoints(
      points([
        [side * 8, -28],
        [side * 18, -38],
        [side * 30, -37],
      ]),
    );
  }
  oval(g, PALETTE.bug, 0, 10, 42, 54);
  g.lineStyle(3, COLORS.ink).lineBetween(0, -2, 0, 36);
  g.fillStyle(PALETTE.bugShine).fillEllipse(-10, 8, 8, 24);
  oval(g, PALETTE.hair, 0, -18, 34, 26);
  for (const side of [-1, 1]) {
    oval(g, PALETTE.white, side * 8, -21, 14, 16);
    g.fillStyle(COLORS.ink).fillCircle(side * 7, -19, 3.5);
  }
}

/** El gorro de cocinero, algo levantado: por debajo se ve el hueco, y quien ya está dentro. */
function paintHat(g: Graphics, inside: number): void {
  g.clear();
  g.fillStyle(COLORS.ink, 0.3).fillEllipse(8, 50, 180, 30);
  oval(g, COLORS.ink, 0, 40, 152, 30);
  for (let i = 0; i < inside; i++) {
    const x = [-36, 36, 0, -58][i]!;
    for (const side of [-1, 1]) g.fillStyle(PALETTE.white).fillCircle(x + side * 7, 42, 5);
    for (const side of [-1, 1]) g.fillStyle(COLORS.ink).fillCircle(x + side * 7, 43, 2);
    // Antenas que asoman por los lados.
    const edge = i % 2 === 0 ? -1 : 1;
    const height = 30 - Math.floor(i / 2) * 26;
    g.lineStyle(5, COLORS.ink).strokePoints(
      points([
        [edge * 56, height],
        [edge * 84, height - 4],
        [edge * 96, height - 20],
      ]),
    );
  }
  // La copa: tres bollos de tela, primero la tinta y luego el relleno, para que sea una sola silueta.
  const puffs = [
    [-42, -18, 38],
    [42, -18, 38],
    [0, -34, 44],
  ] as const;
  for (const [x, y, r] of puffs) g.fillStyle(COLORS.ink).fillCircle(x, y, r + INK);
  for (const [x, y, r] of puffs) g.fillStyle(PALETTE.hat).fillCircle(x, y, r);
  shape(g, PALETTE.hatShade, [
    [-62, -8],
    [62, -8],
    [70, 34],
    [-70, 34],
  ]);
  g.lineStyle(3, COLORS.ink);
  for (const x of [-30, 0, 30]) g.lineBetween(x, 0, x * 1.08, 24);
}
