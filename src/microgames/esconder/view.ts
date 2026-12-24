import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import bugUrl from './assets/cucaracha.webp';
import hatUrl from './assets/gorro.webp';
import warningUrl from './assets/inspector_avisa.webp';
import backUrl from './assets/inspector_espaldas.webp';
import sneezingUrl from './assets/inspector_estornuda.webp';
import lookingUrl from './assets/inspector_mira.webp';
import type { Bug, Hiding, InspectorState } from './logic';

/**
 * Dibujo de "¡Escóndelas!": el inspector enano, las cucarachas y el gorro. Lee la lógica y la pinta: aquí no se decide nada.
 */

type Graphics = Phaser.GameObjects.Graphics;
type Container = Phaser.GameObjects.Container;
type Image = Phaser.GameObjects.Image;

/** Los sprites están guardados al doble de su tamaño en el juego. */
const ART_SCALE = 0.5;
/** Cada pose del inspector. El ancla está entre los pies: al girarse no se mueve del sitio. */
const POSES: Record<InspectorState, { key: string; url: string; x: number; y: number }> = {
  back: { key: 'esconder-espaldas', url: backUrl, x: 0.498, y: 0.97 },
  warning: { key: 'esconder-avisa', url: warningUrl, x: 0.453, y: 0.965 },
  looking: { key: 'esconder-mira', url: lookingUrl, x: 0.5, y: 0.968 },
  sneezing: { key: 'esconder-estornuda', url: sneezingUrl, x: 0.547, y: 0.968 },
};
const BUG = { key: 'esconder-cucaracha', url: bugUrl };
const HAT = { key: 'esconder-gorro', url: hatUrl, x: 0.497, y: 0.684 };

export function preloadHiding(scene: Phaser.Scene): void {
  for (const { key, url } of [...Object.values(POSES), BUG, HAT]) scene.load.image(key, url);
}

const PALETTE = {
  white: 0xfaf4e0,
  red: 0xb04a34,
  gaze: 0xffd850,
  drop: 0x9cc4d8,
};

const INK = 5;
const DEPTH = { gaze: 1, inspector: 2, bug: 4, hat: 6, held: 10 };
/** Ojos del inspector, desde el borde de arriba de la zona: de ahí sale la mirada. */
const EYE_Y = 74;
/** El inspector sube un poco, para que en hora punta el gorro no le tape los pies. */
const LIFT = 6;
/** Dónde pisa, desde el borde de arriba de la zona. */
const FEET_Y = 207;
const TURN_MS = 90;
const CRAWL_MS = 220;
const SWALLOW_MS = 90;
const WALK_MS = 700;
/** Lo que engorda el gorro con cada cucaracha. */
const GROWTH = 0.05;

interface BugSprite {
  root: Container;
  hidden: boolean;
}

export class HidingView {
  private readonly gaze: Graphics;
  private readonly inspector: Container;
  private readonly art: Image;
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
    this.art = scene.add.image(0, FEET_Y, POSES.back.key).setScale(ART_SCALE);
    this.alert = scene.add.graphics().setPosition(92, 52);
    paintAlert(this.alert);
    this.sneeze = scene.add.graphics();
    paintSneeze(this.sneeze);
    this.inspector = scene.add
      .container(area.x + area.width / 2, area.y - LIFT, [this.art, this.sneeze, this.alert])
      .setDepth(DEPTH.inspector);
    this.hatArt = scene.add.graphics();
    const hat = scene.add.image(0, 0, HAT.key).setOrigin(HAT.x, HAT.y).setScale(ART_SCALE);
    this.hat = scene.add.container(0, 0, [this.hatArt, hat]).setDepth(DEPTH.hat);
    this.show('back');
  }

  /** `timeMs` es tiempo de juego, para que los meneos se paren con la pausa. */
  draw(hiding: Hiding, timeMs: number): void {
    if (this.finished) return;
    if (hiding.inspector !== this.pose) this.turn(hiding.inspector);
    this.drawGaze(hiding.inspector === 'looking', hiding.watching);
    this.drawHat(hiding);
    for (const bug of hiding.bugs) this.drawBug(hiding, bug, timeMs);
    // El aviso: el bigote se le despega, él tiembla y la exclamación late.
    if (hiding.inspector === 'warning') {
      this.art.setAngle(Math.sin(timeMs / 35) * 1.5);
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
    const { key, x, y } = POSES[state];
    this.art.setTexture(key).setOrigin(x, y).setAngle(0);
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
      const art = this.scene.add.image(0, 0, BUG.key).setScale(ART_SCALE);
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

  /** Te ha visto: pita y la culpable queda señalada. */
  private denounce(id: number): void {
    const { root } = this.bugs[id]!;
    // Por encima de todo, incluido el gorro: que se vea quién ha sido.
    root.setDepth(DEPTH.held + 1);
    const ring = this.scene.add.graphics().setDepth(DEPTH.held).setPosition(root.x, root.y);
    ring.fillStyle(PALETTE.red, 0.75).fillCircle(0, 0, 46);
    ring.lineStyle(INK, COLORS.ink).strokeCircle(0, 0, 46);
    const whistle = this.scene.add.graphics().setDepth(DEPTH.held);
    whistle.setPosition(this.area.centerX, this.area.y + 92);
    paintWhistle(whistle);
    this.extras.push(ring, whistle);
    // Y da un respingo.
    this.scene.tweens.killTweensOf(this.inspector);
    this.inspector.setScale(1.12);
    this.scene.tweens.add({
      targets: this.inspector,
      scale: 1,
      duration: 260,
      ease: 'Back.easeOut',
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

/** La rociada del estornudo, por delante de la cara. */
function paintSneeze(g: Graphics): void {
  for (const [x, y, r] of [
    [60, 104, 11],
    [84, 92, 7],
    [88, 118, 9],
    [110, 106, 5],
  ] as const) {
    oval(g, PALETTE.drop, x, y, r * 2, r * 2);
  }
}

/** Los pitidos: el silbato ya lo lleva en la boca. */
function paintWhistle(g: Graphics): void {
  for (const side of [-1, 1]) {
    for (const [width, color] of [
      [12, COLORS.ink],
      [6, PALETTE.red],
    ] as const) {
      g.lineStyle(width, color);
      for (const y of [-26, 0, 26]) g.lineBetween(side * 62, y * 0.6, side * 88, y);
    }
  }
}

/** Lo que asoma bajo el gorro, que está algo levantado: el hueco y quien ya está dentro. */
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
}
