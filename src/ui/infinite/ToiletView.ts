import type * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, INFINITE, MAX_GAME_WIDTH } from '../../config';
import { es } from '../../i18n/es';
import type { Point } from '../coords';
import { SHOUT } from '../fonts';
import { addText } from '../text';
import { BROWN, TOILET, TOILET_FOOT, toiletKey, TURD } from './toiletArt';
import {
  BOWL,
  drained,
  FLIGHT_MS,
  FLOOD_MS,
  FLUSH_MS,
  RAGE_MS,
  SPLASH_MS,
  splashScale,
  turdAt,
} from './toiletTimeline';

/** Dónde apoya, y cuánto del salto de `splashScale` se le nota: entero, taparía los desatascadores. */
const FLOOR_Y = 536;
const JUMP = 0.35;
const SHOUT_Y = 370;
const LAMPS_Y = 431;

export interface ToiletSounds {
  transform(): void;
  plop(): void;
}

/**
 * La vida del modo infinito: un váter que se llena de clientes hartos. Va por detrás de la partida: enseña a cada uno
 * cuando cae, no cuando se harta.
 */
export class ToiletView {
  private inside = 0;
  private timeMs = 0;
  private splashMs = SPLASH_MS;
  private shoutMs = 0;
  private flushing: { from: number; to: number; ms: number } | undefined;
  private floodMs: number | undefined;
  /** Los que se han pescado sin que hubieran caído todavía. */
  private owed = 0;
  /** Los que enseña de mentira el guía. */
  private fake: number | null = null;
  private readonly lamps: Phaser.GameObjects.Graphics;
  private readonly image: Phaser.GameObjects.Image;
  private readonly shout: Phaser.GameObjects.Text;
  private readonly tide: Phaser.GameObjects.Graphics;
  /** Los que van de camino; con el tiempo en negativo, aún están temblando. */
  private turds: { image: Phaser.GameObjects.Image; from: Point; ms: number }[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: { column: number; tide: number },
    private readonly sounds: ToiletSounds,
  ) {
    this.image = scene.add
      .image(BOWL.x, FLOOR_Y, toiletKey(0))
      .setOrigin(TOILET_FOOT.x, TOILET_FOOT.y)
      .setDepth(depth.column);
    this.shout = addText(scene, BOWL.x, SHOUT_Y, '', {
      ...SHOUT,
      fontSize: '24px',
      color: COLORS.text,
      stroke: '#1e130f',
      strokeThickness: 7,
    })
      .setOrigin(0.5)
      .setDepth(depth.column + 3);
    this.lamps = scene.add.graphics().setDepth(depth.column + 2);
    this.tide = scene.add.graphics().setDepth(depth.tide);
  }

  /** Los que se ven dentro. */
  get shown(): number {
    return this.inside;
  }

  /** Hay alguien por el aire. */
  get flying(): boolean {
    return this.turds.some(({ ms }) => ms >= 0);
  }

  /** Por dónde va el primero de los que están de camino. */
  get chased(): Point | null {
    const [turd] = this.turds;
    if (!turd) return null;
    return turd.ms < 0 ? turd.from : { x: turd.image.x, y: turd.image.y };
  }

  /** Se llena de mentira, con una luz por cada uno que cabe; `null`, vuelve a la verdad. */
  pretend(inside: number | null): boolean {
    const more = inside !== null && inside > (this.fake ?? inside);
    this.fake = inside;
    if (more) this.splashMs = 0;
    return more;
  }

  /** Ya no queda nadie por caer ni nada moviéndose. */
  get settled(): boolean {
    return this.turds.length === 0 && !this.flushing;
  }

  /** La marea ya lo tapa todo. */
  get flooded(): boolean {
    return this.floodMs !== undefined && this.floodMs >= FLOOD_MS;
  }

  set(inside: number): void {
    this.inside = inside;
    this.owed = 0;
    this.flushing = undefined;
    for (const { image } of this.turds.splice(0)) image.destroy();
  }

  /** Alguien se ha hartado ahí: tiembla, se transforma y vuela hasta la taza. */
  send(from: Point, rageMs = RAGE_MS): void {
    const image = this.scene.add
      .image(from.x, from.y, TURD.key)
      .setDepth(this.depth.column + 2)
      .setVisible(false);
    this.turds.push({ image, from, ms: -rageMs });
  }

  /** El fontanero saca uno. */
  take(): void {
    if (this.inside > 0) this.inside--;
    else this.owed++;
    this.splashMs = 0;
  }

  flush(to: number): void {
    this.flushing = { from: this.inside, to, ms: 0 };
    this.say(es.infinite.flush);
  }

  flood(): void {
    this.floodMs ??= 0;
  }

  update(dtMs: number): void {
    this.timeMs += dtMs;
    this.splashMs += dtMs;
    this.shoutMs = Math.max(0, this.shoutMs - dtMs);
    this.moveTurds(dtMs);
    if (this.flushing) {
      this.flushing.ms += dtMs;
      this.inside = drained(this.flushing.from, this.flushing.to, this.flushing.ms);
      if (this.flushing.ms >= FLUSH_MS) this.flushing = undefined;
    }

    const { x, y } = splashScale(this.splashMs);
    const inside = this.fake ?? this.inside;
    const brim = inside >= INFINITE.clog.max - 1;
    const shake = this.flushing ? 0.12 : this.floodMs !== undefined ? 0.16 : brim ? 0.04 : 0;
    this.image
      .setTexture(toiletKey(inside))
      .setDisplaySize(TOILET.width * (1 + (x - 1) * JUMP), TOILET.height * (1 + (y - 1) * JUMP))
      .setRotation(Math.sin(this.timeMs / 24) * shake);
    this.shout.setAlpha(Math.min(1, this.shoutMs / 250)).setVisible(this.shoutMs > 0);
    this.drawLamps();
    this.drawTide(dtMs);
  }

  private drawLamps(): void {
    const g = this.lamps.clear();
    if (this.fake === null) return;
    for (let i = 0; i < INFINITE.clog.max; i++) {
      const x = BOWL.x + (i - (INFINITE.clog.max - 1) / 2) * 19;
      g.fillStyle(COLORS.ink).fillCircle(x, LAMPS_Y, 8);
      g.fillStyle(i < this.fake ? 0xff5a48 : 0x3a3550).fillCircle(x, LAMPS_Y, 5.5);
    }
  }

  private moveTurds(dtMs: number): void {
    for (const turd of [...this.turds]) {
      const before = turd.ms;
      turd.ms += dtMs;
      if (turd.ms < 0) continue;
      if (before < 0) this.sounds.transform();
      const t = Math.min(1, turd.ms / FLIGHT_MS);
      const { x, y } = turdAt(turd.from, t);
      const size = 1.5 - 0.7 * t;
      turd.image
        .setVisible(true)
        .setPosition(x, y)
        .setDisplaySize(TURD.width * size, TURD.height * size)
        .setRotation(t * 12.5);
      if (t < 1) continue;
      turd.image.destroy();
      this.turds.splice(this.turds.indexOf(turd), 1);
      if (this.owed > 0) this.owed--;
      else this.inside = Math.min(INFINITE.clog.max, this.inside + 1);
      this.splashMs = 0;
      this.say(es.infinite.plop);
      this.sounds.plop();
    }
  }

  private say(text: string): void {
    this.shout.setText(text);
    this.shoutMs = 900;
  }

  private drawTide(dtMs: number): void {
    if (this.floodMs === undefined) return;
    this.floodMs = Math.min(FLOOD_MS, this.floodMs + dtMs);
    const top = GAME_HEIGHT + 20 - (GAME_HEIGHT + 40) * (this.floodMs / FLOOD_MS) ** 2;
    const left = (GAME_WIDTH - MAX_GAME_WIDTH) / 2;
    const right = left + MAX_GAME_WIDTH;
    const g = this.tide.clear().fillStyle(BROWN).lineStyle(6, COLORS.ink);
    const wave = (x: number) => top + Math.sin(x / 60 + this.timeMs / 160) * 9;
    const crest = () => {
      g.beginPath().moveTo(left, wave(left));
      for (let x = left + 20; x <= right + 20; x += 20) g.lineTo(x, wave(x));
    };
    crest();
    g.lineTo(right + 20, GAME_HEIGHT + 30)
      .lineTo(left, GAME_HEIGHT + 30)
      .closePath()
      .fillPath();
    crest();
    g.strokePath();
  }
}
