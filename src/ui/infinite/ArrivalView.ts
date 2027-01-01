import * as Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import guardUrl from '../../microgames/duelo/assets/guardia.webp';
import { STANCES } from '../../microgames/duelo/stance';
import {
  ARRIVAL_MS,
  arrivalFrame,
  cuesBetween,
  type ArrivalCue,
  type ArrivalStage,
} from './arrivalTimeline';

/** El jefe espacial antes y después del duelo: siempre en sombra. La pelea la dibuja `microgames/duelo`. */

const KEY = 'infinito_sombra';
const GLOW = { key: 'infinito_resplandor', size: 256 };
const [FEET_X, FEET_Y] = STANCES.guardia.feet;
const QUAKE_MS = 520;

/** De más por cada lado: al temblar la pantalla no puede asomar la tienda. */
const SPARE = 40;

const darkness = (scene: Phaser.Scene, depth: number) =>
  scene.add
    .rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      MAX_GAME_WIDTH + SPARE,
      GAME_HEIGHT + SPARE,
      0x03020a,
    )
    .setDepth(depth)
    .setAlpha(0);
/** Solo la forma: nada de su diseño. */
export const silhouette = (scene: Phaser.Scene, depth: number) => {
  const image = scene.add.image(0, 0, KEY).setTint(0).setDepth(depth).setVisible(false);
  return image.setOrigin(FEET_X / image.width, FEET_Y / image.height);
};

/** El resplandor rojo de su porro. */
export function bakeGlow(scene: Phaser.Scene): string {
  if (!scene.textures.exists(GLOW.key)) {
    const { key, size } = GLOW;
    const texture = scene.textures.createCanvas(key, size, size)!;
    const c = texture.context;
    const light = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    light.addColorStop(0, 'rgba(190,22,18,1)');
    light.addColorStop(1, 'rgba(190,22,18,0)');
    c.fillStyle = light;
    c.fillRect(0, 0, size, size);
    texture.refresh();
  }
  return GLOW.key;
}

export function loadArrivalArt(scene: Phaser.Scene): void {
  scene.load.image(KEY, guardUrl);
}

/** El apagón: a oscuras, su sombra se acerca hasta que empieza el duelo. */
export class ArrivalView {
  private stage: ArrivalStage;
  private ms = 0;
  private timeMs = 0;
  private quakeMs = 0;
  private damage = 0;
  private readonly dark: Phaser.GameObjects.Rectangle;
  private readonly glow: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly sound: (cue: ArrivalCue) => void,
    /** Ya rondaba la cola: antes de irse la luz, se planta detrás del primero. */
    prowling: boolean,
  ) {
    this.stage = prowling ? 'hunt' : 'flicker';
    bakeGlow(scene);
    this.dark = darkness(scene, depth);
    this.glow = scene.add.image(GAME_WIDTH / 2, 250, GLOW.key).setDepth(depth);
    this.shadow = silhouette(scene, depth);
    this.advance(0);
  }

  get current(): ArrivalStage {
    return this.stage;
  }

  get done(): boolean {
    return this.ms >= ARRIVAL_MS[this.stage];
  }

  /** Lo que lleva perdido en el duelo, de 0 a 1. */
  get broken(): number {
    return this.damage;
  }

  /** Lo que tiembla la pantalla ahora mismo, de -1 a 1. */
  get quake(): number {
    return Math.sin(this.quakeMs / 22) * (this.quakeMs / QUAKE_MS);
  }

  go(stage: ArrivalStage): void {
    this.stage = stage;
    this.ms = 0;
  }

  hurt(damage: number): void {
    this.damage = damage;
  }

  advance(dtMs: number): void {
    const before = this.ms;
    this.ms += dtMs;
    this.timeMs += dtMs;
    this.quakeMs = Math.max(0, this.quakeMs - dtMs);
    for (const cue of cuesBetween(this.stage, before, this.ms)) {
      if (cue === 'step') this.quakeMs = QUAKE_MS;
      this.sound(cue);
    }
    const { dark, glow, x, y, scale, lean } = arrivalFrame(this.stage, this.ms);
    this.dark.setAlpha(dark);
    const beat = 0.85 + 0.15 * Math.sin(this.timeMs / 330);
    this.glow
      .setVisible(glow > 0)
      .setAlpha(0.55 * glow * beat)
      .setScale(2.6 + scale * 2.4);
    this.shadow
      .setVisible(glow > 0)
      .setAlpha(Math.min(1, glow * 1.6))
      .setPosition(x, y + Math.sin(this.timeMs / 450) * 1.5 * (1 - scale / 2))
      .setRotation(lean)
      .setScale(scale);
  }

  destroy(): void {
    this.dark.destroy();
    this.glow.destroy();
    this.shadow.destroy();
  }
}
