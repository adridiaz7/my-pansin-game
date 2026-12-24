import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import disgustUrl from './assets/mula_asco.webp';
import closedUrl from './assets/mula_cerrada.webp';
import happyUrl from './assets/mula_contenta.webp';
import openUrl from './assets/mula_abierta.webp';
import goodUrl from './assets/croissant.webp';
import spatUrl from './assets/croissant_escupido.webp';
import burntUrl from './assets/croissant_quemado.webp';
import forkUrl from './assets/tirachinas.webp';
import { positionAt, RADIUS, type Croissant, type Shot, type Sling, type Vector } from './logic';

/** Dibujo de "¡Alimenta!". Lee la lógica y la pinta: aquí no se decide nada. */

type Graphics = Phaser.GameObjects.Graphics;
type Container = Phaser.GameObjects.Container;
type Image = Phaser.GameObjects.Image;

type Mood = 'open' | 'closed' | 'disgust' | 'happy';

/** Los sprites están guardados al doble de su tamaño en el juego. */
const ART_SCALE = 0.5;
/** Cada cara de la mula. El ancla es el centro de la boca: al cambiar de cara, la cabeza no salta. */
const MULE: Record<Mood, { key: string; url: string; x: number; y: number }> = {
  open: { key: 'alimentar-abierta', url: openUrl, x: 0.133, y: 0.731 },
  closed: { key: 'alimentar-cerrada', url: closedUrl, x: 0.1, y: 0.737 },
  disgust: { key: 'alimentar-asco', url: disgustUrl, x: 0.066, y: 0.777 },
  happy: { key: 'alimentar-contenta', url: happyUrl, x: 0.102, y: 0.764 },
};
const CROISSANT: Record<Croissant, { key: string; url: string }> = {
  good: { key: 'alimentar-bueno', url: goodUrl },
  burnt: { key: 'alimentar-quemado', url: burntUrl },
};
/** El que vuelve a la cara: `zoom` es cuántas veces más grande que el normal está dibujado. */
const SPAT = { key: 'alimentar-escupido', url: spatUrl, zoom: 3.54 };
/** El ancla de la horquilla está entre las dos puntas. */
const FORK = { key: 'alimentar-tirachinas', url: forkUrl, x: 0.499, y: 0.089 };

export function preloadSling(scene: Phaser.Scene): void {
  for (const { key, url } of [...Object.values(MULE), ...Object.values(CROISSANT), SPAT, FORK]) {
    scene.load.image(key, url);
  }
}

const INK = 5;
const PALETTE = {
  wood: 0x8c5a32,
  woodDark: 0x6e4528,
  rubber: 0xb04a34,
  burnt: 0x2b211d,
  smoke: 0x8f8b86,
  straw: 0xddb66c,
  disgust: 0x8fae5a,
  star: 0xe0c060,
  white: 0xfffaf0,
};

/** Cuánto duran los adornos tras llegar un croissant. */
const CHEW_MS = 300;
/** El tirón de la cabeza al abrir o cerrar la boca. */
const JOLT_MS = 70;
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
  private readonly mule: Image;
  private readonly fence: Graphics;
  private readonly fork: Image;
  private readonly guide: Graphics;
  private readonly band: Graphics;
  private readonly pouch: Image;
  private readonly flying: Container;
  private readonly fx: Graphics;
  private readonly hud: Graphics;
  private readonly eaten: Image[];
  private readonly splat: Graphics;
  private readonly shots: Image[] = [];
  private readonly objects: Phaser.GameObjects.GameObject[] = [];
  private mood: Mood | undefined;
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
    this.mule = this.image(MULE.closed.key);
    this.fence = this.graphics();
    this.fork = this.image(FORK.key).setOrigin(FORK.x, FORK.y);
    this.fork.setPosition(sling.anchor.x, sling.anchor.y - 16);
    this.guide = this.graphics();
    this.band = this.graphics();
    this.pouch = this.image(CROISSANT.good.key);
    this.flying = this.track(scene.add.container(0, 0));
    this.fx = this.graphics();
    this.hud = this.graphics();
    this.eaten = Array.from({ length: sling.goal }, (_, i) =>
      this.image(CROISSANT.good.key)
        .setPosition(area.width / 2 + HUD.fromCenter + i * HUD.gap, HUD.y)
        .setScale(ART_SCALE * 0.65),
    );
    this.splat = this.graphics().setVisible(false);
    // El orden de esta lista es el orden en que se pintan.
    this.root.add([this.back, this.mule, this.fence, this.fork, this.guide, this.band]);
    this.root.add([this.pouch, this.flying, this.fx, this.hud, ...this.eaten, this.splat]);

    paintGround(this.back, area.width, area.height, sling.anchor.x, sling.mouthX);
    paintFence(this.fence, sling.mouthX, sling.mouthBaseY, area);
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
    const open = sling.mouthOpenAt(now);
    this.setMood(sling.stunned ? 'disgust' : chewing ? 'happy' : open ? 'open' : 'closed');
    // Al masticar sube y baja; al abrir o cerrar da un tirón, para que el cambio se note sin mirar fijo.
    const jolt = open === sling.mouthOpenAt(now - JOLT_MS) ? 0 : 0.05;
    const chew = chewing ? Math.sin((eaten / CHEW_MS) * Math.PI * 4) * 0.04 : 0;
    this.mule.setPosition(sling.mouthX, sling.mouthYAt(now));
    this.mule.setScale(ART_SCALE * (1 - jolt), ART_SCALE * (1 + jolt + chew));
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
    this.setMood(success ? 'happy' : 'disgust');
    this.scene.tweens.add({
      targets: this.mule,
      scaleY: ART_SCALE * 0.92,
      scaleX: ART_SCALE * 1.04,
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

  private image(key: string): Image {
    return this.track(this.scene.add.image(0, 0, key).setScale(ART_SCALE));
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

  private setMood(mood: Mood): void {
    if (mood === this.mood) return;
    this.mood = mood;
    const { key, x, y } = MULE[mood];
    this.mule.setTexture(key).setOrigin(x, y);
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
      band.lineBetween(anchor.x - 39, anchor.y - 6, at.x - 16, at.y + 6);
      band.lineBetween(anchor.x + 39, anchor.y - 6, at.x + 16, at.y + 6);
    }
    this.pouch.setVisible(loaded !== null).setPosition(at.x, at.y);
    if (loaded) this.pouch.setTexture(CROISSANT[loaded].key);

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
        g = this.image(CROISSANT[shot.croissant].key);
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
        g.setTexture(SPAT.key);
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
        .setScale((ART_SCALE * scale) / (shot.outcome === 'spit' ? SPAT.zoom : 1));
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
      g.lineStyle(4, i < this.sling.hits ? PALETTE.star : PALETTE.straw).strokeCircle(x, y, 30);
      // Los que faltan, apagados: se ve qué hay que meter.
      const got = i < this.sling.hits;
      this.eaten[i]!.setAlpha(got ? 1 : 0.4);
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

function paintGround(g: Graphics, width: number, height: number, fork: number, mule: number): void {
  g.fillStyle(PALETTE.straw, 0.9);
  for (const center of [fork, mule + 140]) {
    g.fillEllipse(center, height - 12, 190, 18);
  }
  g.lineStyle(3, COLORS.ink, 0.5);
  for (let x = 24; x < width - 24; x += 38) g.lineBetween(x, height - 6, x + 14, height - 12);
}

/** La valla del establo: tapa el corte del cuello, y la cabeza asoma por encima. */
function paintFence(
  g: Graphics,
  mouthX: number,
  mouthY: number,
  area: { width: number; height: number },
): void {
  const left = mouthX + 70;
  const right = Math.min(area.width - 12, left + 170);
  const floor = area.height - 6;
  const plank = (x: number, y: number, w: number, h: number, color: number) => {
    g.fillStyle(color).fillRoundedRect(x, y, w, h, 5);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x, y, w, h, 5);
  };
  const top = mouthY - 14;
  for (let i = 0; top + 14 + i * 36 < floor - 10; i++) {
    const y = top + 14 + i * 36;
    plank(
      left + 6,
      y,
      right - left - 12,
      Math.min(30, floor - y),
      i % 2 ? PALETTE.woodDark : PALETTE.wood,
    );
    // Vetas.
    g.lineStyle(2, COLORS.ink, 0.35);
    g.lineBetween(left + 40, y + 11, left + 84, y + 11).lineBetween(
      left + 78,
      y + 19,
      left + 128,
      y + 19,
    );
  }
  for (const x of [left, right - 24]) plank(x, top, 24, floor - top, PALETTE.wood);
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
