import * as Phaser from 'phaser';
import { COLORS, COUNTER_TOP, GAME_WIDTH, MAX_GAME_WIDTH, RENDER_SCALE } from '../../config';
import skyUrl from '../../../assets/backgrounds/infinito_espacio.webp';
import baguetteUrl from '../../../assets/sprites/infinito_vuelo_baguette.webp';
import fighterUrl from '../../../assets/sprites/infinito_vuelo_caza.webp';
import cruiserUrl from '../../../assets/sprites/infinito_vuelo_crucero.webp';
import guardUrl from '../../../assets/sprites/infinito_vuelo_guardia.webp';
import loafUrl from '../../../assets/sprites/infinito_vuelo_hogaza.webp';
import cupUrl from '../../../assets/sprites/infinito_vuelo_taza.webp';
import { SHOP_COUNTER_TEXTURE } from '../story/storySteps';

const LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
const SKY = 'infinito_espacio';
/** Apagado, para que los clientes destaquen. */
const DUSK = 0x7c7fa6;
const ART = {
  infinito_vuelo_baguette: baguetteUrl,
  infinito_vuelo_caza: fighterUrl,
  infinito_vuelo_crucero: cruiserUrl,
  infinito_vuelo_guardia: guardUrl,
  infinito_vuelo_hogaza: loafUrl,
  infinito_vuelo_taza: cupUrl,
};
/** El color de esta dimensión: todas llevan el mostrador teñido del suyo. */
const COUNTER = { key: 'infinito_mostrador', color: '#4a5088', light: '#0c1030' };
interface Drift {
  texture: keyof typeof ART;
  y: number;
  /** En píxeles por milisegundo: hacia la izquierda, negativo. */
  speed: number;
  spin: number;
  scale: number;
}
/** La guerra del fondo, tras la cola. Sin váteres: aquí significan peligro. */
const FLEET: readonly Drift[] = [
  { texture: 'infinito_vuelo_crucero', y: 34, speed: -0.007, spin: 0, scale: 0.4 },
  { texture: 'infinito_vuelo_caza', y: 72, speed: -0.03, spin: 0, scale: 0.2 },
  { texture: 'infinito_vuelo_baguette', y: 26, speed: 0.036, spin: 0, scale: 0.22 },
];
/** Lo que flota por encima del mostrador, con su sombra. */
const FLOTSAM: readonly Drift[] = [
  { texture: 'infinito_vuelo_guardia', y: 210, speed: 0.015, spin: 0.00022, scale: 0.42 },
  { texture: 'infinito_vuelo_taza', y: 330, speed: -0.012, spin: -0.0003, scale: 0.42 },
  { texture: 'infinito_vuelo_baguette', y: 420, speed: 0.022, spin: 0, scale: 0.42 },
  { texture: 'infinito_vuelo_hogaza', y: 270, speed: -0.009, spin: 0.00015, scale: 0.4 },
  { texture: 'infinito_vuelo_caza', y: 380, speed: -0.019, spin: 0, scale: 0.4 },
];
const SHADOW = { x: 9, y: 18, alpha: 0.3 };
const FADE_MS = 220;
/** El canto de la nave: una chapa remachada en el borde del mostrador. */
const EDGE = { height: 11, steel: 0x68708a, shine: 0x9aa4c4, rivet: 0x3c425a, gap: 56 };

/** La madera es marrón: un tinte normal solo la oscurece, así que se le cambia el color conservando las vetas. */
function dyeCounter(scene: Phaser.Scene): void {
  if (scene.textures.exists(COUNTER.key)) return;
  const wood = scene.textures.get(SHOP_COUNTER_TEXTURE).getSourceImage() as HTMLImageElement;
  const { width, height } = wood;
  const dyed = scene.textures.createCanvas(COUNTER.key, width, height)!;
  const c = dyed.context;
  c.drawImage(wood, 0, 0);
  for (const [mode, color] of [
    ['color', COUNTER.color],
    ['screen', COUNTER.light],
  ] as const) {
    c.globalCompositeOperation = mode;
    c.fillStyle = color;
    c.fillRect(0, 0, width, height);
  }
  dyed.refresh();
}

/** Una guerra de panaderías en lugar de la pared, y el mostrador de siempre en azul noche. */
export class SpaceBackdrop {
  private readonly fleet: Phaser.GameObjects.Image[];
  private readonly flotsam: { image: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Image }[];
  private readonly counter: Phaser.GameObjects.Container;
  /** Lo que se ve de lo que flota: nada, mientras se juega. */
  private shown = 1;

  static load(scene: Phaser.Scene): void {
    scene.load.image(SKY, skyUrl);
    for (const [key, url] of Object.entries(ART)) scene.load.image(key, url);
  }

  constructor(scene: Phaser.Scene, wallDepth: number, counterDepth: number) {
    scene.add
      .image(LEFT, 0, SKY)
      .setOrigin(0)
      .setTint(DUSK)
      .setScale(1 / RENDER_SCALE)
      .setDepth(wallDepth);
    this.fleet = FLEET.map(({ texture, scale }) =>
      scene.add.image(0, 0, texture).setScale(scale).setAlpha(0.9).setDepth(wallDepth),
    );
    this.counter = scene.add.container(0, 0).setDepth(counterDepth);
    dyeCounter(scene);
    const wood = scene.add
      .image(LEFT, COUNTER_TOP.normal, COUNTER.key)
      .setOrigin(0)
      .setScale(1 / RENDER_SCALE);
    this.counter.add([wood, this.edge(scene)]);
    this.flotsam = FLOTSAM.map(({ texture, scale }) => ({
      shadow: scene.add
        .image(0, 0, texture)
        .setScale(scale)
        .setTint(0)
        .setDepth(counterDepth + 1),
      image: scene.add
        .image(0, 0, texture)
        .setScale(scale)
        .setDepth(counterDepth + 2),
    }));
  }

  private edge(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
    const y = COUNTER_TOP.normal;
    const g = scene.add.graphics();
    g.fillStyle(EDGE.steel).fillRect(LEFT, y, MAX_GAME_WIDTH, EDGE.height);
    g.fillStyle(EDGE.shine).fillRect(LEFT, y + 2, MAX_GAME_WIDTH, 2);
    g.fillStyle(EDGE.rivet);
    for (let x = LEFT + EDGE.gap / 2; x < LEFT + MAX_GAME_WIDTH; x += EDGE.gap) {
      g.fillCircle(x, y + 7, 2.2);
    }
    g.fillStyle(COLORS.ink).fillRect(LEFT, y, MAX_GAME_WIDTH, 2);
    return g.fillRect(LEFT, y + EDGE.height, MAX_GAME_WIDTH, 2);
  }

  /**
   * `lowered`: de 0 a 1, cuánto baja el mostrador para hacerle sitio al jefe. `busy`: se está jugando, y lo que
   * flota por encima molestaría.
   */
  update(timeMs: number, lowered: number, dtMs: number, busy: boolean): void {
    this.counter.setY(lowered * (COUNTER_TOP.rush - COUNTER_TOP.normal));
    const step = dtMs / FADE_MS;
    this.shown = Phaser.Math.Clamp(this.shown + (busy ? -step : step), 0, 1);
    const place = (image: Phaser.GameObjects.Image, drift: Drift, i: number, sway: number) => {
      const width = MAX_GAME_WIDTH + 160;
      const x = Phaser.Math.Wrap(i * 290 + 90 + timeMs * drift.speed, 0, width);
      image.setPosition(LEFT - 80 + x, drift.y + Math.sin(timeMs / 1700 + i * 1.7) * sway);
      image.setRotation(timeMs * drift.spin + Math.sin(timeMs / 2300 + i) * 0.08);
    };
    this.fleet.forEach((image, i) => place(image, FLEET[i]!, i, 4));
    this.flotsam.forEach(({ image, shadow }, i) => {
      place(image, FLOTSAM[i]!, i, 9);
      image.setAlpha(0.92 * this.shown);
      shadow
        .setPosition(image.x + SHADOW.x, image.y + SHADOW.y)
        .setRotation(image.rotation)
        .setAlpha(SHADOW.alpha * this.shown);
    });
  }
}
