import type * as Phaser from 'phaser';
import grannyHappyUrl from './assets/foto_abuela_contento.webp';
import grannyAngryUrl from './assets/foto_abuela_enfadado.webp';
import grannyCalmUrl from './assets/foto_abuela_tranquilo.webp';
import henHappyUrl from './assets/foto_gallina_contento.webp';
import henAngryUrl from './assets/foto_gallina_enfadado.webp';
import henCalmUrl from './assets/foto_gallina_tranquilo.webp';
import wrestlerHappyUrl from './assets/foto_luchador_contento.webp';
import wrestlerAngryUrl from './assets/foto_luchador_enfadado.webp';
import wrestlerCalmUrl from './assets/foto_luchador_tranquilo.webp';
import pansinUrl from '../../../assets/sprites/final_pansin_feliz.webp';
import underwearUrl from '../abanicar/assets/abanicar_calzoncillo.webp';
import cloudUrl from '../aguantar/assets/aguantar_nube.webp';
import { COLORS } from '../../config';
import { dots, INK, PAINT, Stage, type G } from '../stage';
import type { Photo, Pose } from './logic';

const FAMILY = ['abuela', 'luchador', 'gallina'] as const;
const ART = {
  'foto-abuela-contento': grannyHappyUrl,
  'foto-abuela-enfadado': grannyAngryUrl,
  'foto-abuela-tranquilo': grannyCalmUrl,
  'foto-luchador-contento': wrestlerHappyUrl,
  'foto-luchador-enfadado': wrestlerAngryUrl,
  'foto-luchador-tranquilo': wrestlerCalmUrl,
  'foto-gallina-contento': henHappyUrl,
  'foto-gallina-enfadado': henAngryUrl,
  'foto-gallina-tranquilo': henCalmUrl,
  'foto-pansin': pansinUrl,
  'foto-calzoncillo': underwearUrl,
  'foto-nube': cloudUrl,
};
const MOOD: Record<Pose, string> = {
  ok: 'contento',
  angry: 'enfadado',
  distracted: 'tranquilo',
  fart: 'tranquilo',
};
const SPACING = 196;

export const preloadPhoto = (scene: Phaser.Scene) => Stage.load(scene, ART, 'paper');

export class PhotoView extends Stage {
  private readonly sitters: {
    body: Phaser.GameObjects.Image;
    cloud: Phaser.GameObjects.Image;
    thought: G;
  }[];
  private readonly looks: (Pose | undefined)[] = [];
  private intruding = false;
  private readonly intruder: Phaser.GameObjects.Container;
  private readonly frame: G;
  private readonly flash: G;

  constructor(
    scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    private readonly game: Photo,
  ) {
    super(scene, area, ART);
    const { width, height } = area;
    this.room('paper', 0xb493b6, height - 60);
    this.intruder = this.group(width / 2 + SPACING / 2, height - 70);
    this.image('foto-pansin', 0, 0, 176, this.intruder).setOrigin(0.5, 0.98);
    this.image('foto-calzoncillo', 0, -92, 100, this.intruder);
    const seat = height - 60;
    this.sitters = FAMILY.map((name, i) => {
      const x = width / 2 + (i - 1) * SPACING;
      const body = this.image(`foto-${name}-contento`, x, seat, 224).setOrigin(0.5, 1);
      const cloud = this.image('foto-nube', x + 62, seat - 40, 100);
      const thought = this.graphics().setPosition(x, seat - 200);
      // Está a otra cosa: tres puntos sobre la cabeza.
      thought.fillStyle(PAINT.paper).fillRoundedRect(-32, -16, 64, 30, 12);
      thought.lineStyle(INK, COLORS.ink).strokeRoundedRect(-32, -16, 64, 30, 12);
      thought.fillStyle(COLORS.ink);
      for (const dx of [-15, 0, 15]) thought.fillCircle(dx, -1, 4);
      this.popIn(body, i * 2);
      return { body, cloud, thought };
    });
    this.frame = this.graphics();
    this.flash = this.graphics();
  }

  draw(timeMs: number): void {
    const { game, area } = this;
    const { poses, intruder } = game.now;
    for (const [i, { body, cloud, thought }] of this.sitters.entries()) {
      const pose = poses[i]!;
      const key = `foto-${FAMILY[i]!}-${MOOD[pose]}`;
      if (body.texture.key !== key) body.setTexture(key);
      // Cada cambio de gesto, con su respingo: se nota sin mirarlos a todos.
      if (this.looks[i] !== undefined && this.looks[i] !== pose) this.squash(body, 0.09);
      this.looks[i] = pose;
      body.setFlipX(pose === 'distracted');
      cloud.setVisible(pose === 'fart').setY(area.height - 100 + Math.sin(timeMs / 90) * 4);
      thought.setVisible(pose === 'distracted');
    }
    if (intruder && !this.intruding) this.popIn(this.intruder);
    this.intruding = intruder;
    this.intruder.setVisible(intruder).setAngle(Math.sin(timeMs / 70) * 4);
    this.drawFrame();
    this.flash.clear();
    // Al fallar el último disparo el juego acaba con el flash a tope: más suave, para que se vea la foto.
    const glow = game.result ? 0.25 : game.flash * 0.85;
    if (game.flash > 0) {
      this.flash
        .fillStyle(0xffffff, glow)
        .fillRoundedRect(6, 6, area.width - 12, area.height - 12, 16);
    }
  }

  /** El visor: las esquinas del encuadre y las fotos que quedan. */
  private drawFrame(): void {
    const { area, game } = this;
    const g = this.frame.clear();
    const [left, right] = [area.width / 2 - 330, area.width / 2 + 330];
    const [top, bottom] = [48, area.height - 26];
    for (const [width, color] of [
      [12, COLORS.ink],
      [6, PAINT.paper],
    ] as const) {
      g.lineStyle(width, color);
      for (const [x, dx] of [
        [left, 44],
        [right, -44],
      ] as const) {
        for (const [y, dy] of [
          [top, 44],
          [bottom, -44],
        ] as const) {
          g.lineBetween(x, y, x + dx, y).lineBetween(x, y, x, y + dy);
        }
      }
    }
    dots(
      g,
      area.width - 62,
      area.height / 2,
      game.filmLeft + game.shots,
      game.filmLeft,
      PAINT.gold,
    );
  }
}
