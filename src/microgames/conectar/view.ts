import type * as Phaser from 'phaser';
import cakeHappyUrl from '../proteger/assets/proteger_tarta_feliz.webp';
import cakeScaredUrl from '../proteger/assets/proteger_tarta_susto.webp';
import { PAINT, Stage, type G } from '../stage';
import toiletUrl from '../trile/assets/trile_abierto.webp';
import splatUrl from '../trile/assets/trile_mancha.webp';
import sewerUrl from './assets/conectar_alcantarilla.webp';
import elbowUrl from './assets/conectar_codo.webp';
import straightUrl from './assets/conectar_recto.webp';
import { CELL, fits, type Plumbing } from './logic';

const ART = {
  'conectar-vater': toiletUrl,
  'conectar-mancha': splatUrl,
  'conectar-tarta': cakeHappyUrl,
  'conectar-susto': cakeScaredUrl,
  'conectar-straight': straightUrl,
  'conectar-elbow': elbowUrl,
  'conectar-alcantarilla': sewerUrl,
};
/** El codo sin girar une el este y el sur: el centro de la casilla cae en su curva. */
const ELBOW = { width: 90, x: 0.31, y: 0.31 };
/** Lo que abulta la boca del codo: el tramo recto se estrecha hasta eso para que casen. */
const THICK = 54;
/** La parte del giro que se recorre en cada dibujo. */
const TURN = 0.38;
/** Lo que ocupa lo marrón, que se ve a través del tubo. */
const FLOW = 22;
/** Hacia dónde cae cada lado: este, sur, oeste, norte. */
const STEP = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
] as const;

export const preloadPlumbing = (scene: Phaser.Scene) => Stage.load(scene, ART, 'tiles');

export class PlumbingView extends Stage {
  private readonly pieces: Phaser.GameObjects.Image[];
  /** Lo girada que se ve cada pieza: va detrás de la lógica, para que el giro se vea. */
  private readonly angles: number[];
  private readonly sewer: Phaser.GameObjects.Image;
  private drained = false;
  private readonly shadows: G;
  private readonly flow: G;
  private readonly cake: Phaser.GameObjects.Image;
  private readonly splat: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    private readonly game: Plumbing,
  ) {
    super(scene, area, ART);
    const { origin, cols, startRow, endRow } = game;
    this.room('tiles', 0x9aa888, area.height - 34);
    const start = game.centerOf({ col: 0, row: startRow });
    const end = game.centerOf({ col: cols - 1, row: endRow });
    const right = origin.x + cols * CELL;
    // La tarta, donde acabaría todo si se sale; la alcantarilla, donde tiene que ir.
    const other = game.centerOf({ col: cols - 1, row: 1 - endRow });
    this.cake = this.image('conectar-tarta', right + 74, other.y, 104);
    // El tubo que sale del váter y el que llega a la alcantarilla.
    this.image('conectar-straight', start.x - CELL / 2 - 26, start.y, 1).setDisplaySize(56, THICK);
    this.image('conectar-straight', end.x + CELL / 2 + 26, end.y, 1).setDisplaySize(56, THICK);
    this.image('conectar-vater', origin.x - 74, start.y - 14, 82);
    this.sewer = this.image('conectar-alcantarilla', right + 74, end.y, 98);
    this.shadows = this.graphics();
    this.pieces = game.pipes.map(({ kind }) => {
      if (kind === 'straight') {
        return this.image('conectar-straight', 0, 0, CELL).setDisplaySize(CELL, THICK);
      }
      return this.image('conectar-elbow', 0, 0, ELBOW.width).setOrigin(ELBOW.x, ELBOW.y);
    });
    this.angles = game.pipes.map(({ turns }) => turns * 90);
    this.pieces.forEach((piece, i) => this.popIn(piece, i));
    this.popIn(this.cake, this.pieces.length);
    this.flow = this.graphics();
    this.splat = this.image('conectar-mancha', 0, 0, 62).setVisible(false);
  }

  draw(timeMs: number): void {
    const { game } = this;
    const g = this.shadows.clear();
    const flow = this.flow.clear();
    for (const [i, pipe] of game.pipes.entries()) {
      const { x, y } = game.centerOf(pipe);
      const half = CELL / 2;
      g.fillStyle(0x000000, 0.22).fillRoundedRect(
        x - half + 5,
        y - half + 5,
        CELL - 10,
        CELL - 10,
        12,
      );
      // La que se acaba de soltar tiembla hasta que se arregla.
      const loose = i === game.looseId && game.slipped && !fits(pipe);
      const dx = loose ? Math.sin(timeMs / 20) * 4 : 0;
      const filled = Math.min(1, Math.max(0, game.flow - i));
      this.pieces[i]!.setPosition(x + dx, y).setAngle(
        this.turn(i, pipe.turns * 90, filled > 0 || !!game.result),
      );
      if (filled > 0) drawFlow(flow, x + dx, y, pipe.joins, filled);
      if (loose) {
        g.lineStyle(5, PAINT.red);
        for (const d of [-1, 1]) g.lineBetween(x + d * 44, y - 44, x + d * 54, y - 54);
      }
    }
    if (game.result?.success && !this.drained) {
      this.drained = true;
      this.squash(this.sewer, 0.25);
      this.squash(this.cake, 0.2);
    }
    const { spilled } = game;
    if (spilled === undefined) return;
    const at = game.centerOf(game.pipes[spilled]!);
    this.splat.setPosition(at.x, at.y).setVisible(true);
    if (this.cake.texture.key !== 'conectar-susto') {
      this.cake.setTexture('conectar-susto');
      this.squash(this.cake, 0.25);
    }
  }

  /** Gira por el lado corto. Con lo marrón dentro, o al acabar, ya está en su sitio. */
  private turn(i: number, goal: number, settled: boolean): number {
    const shown = this.angles[i]!;
    const left = ((((goal - shown) % 360) + 540) % 360) - 180;
    const next = settled || Math.abs(left) < 1 ? goal : shown + left * TURN;
    this.angles[i] = next;
    return next;
  }
}

/** Entra por un lado y sale por el otro: primero medio tramo y luego el otro medio. */
function drawFlow(
  g: G,
  x: number,
  y: number,
  [enter, leave]: readonly [number, number],
  filled: number,
): void {
  const reach = CELL / 2;
  g.fillStyle(PAINT.muck);
  const inside = Math.min(1, filled * 2);
  arm(g, x, y, enter, reach * (1 - inside), reach, FLOW);
  if (filled <= 0.5) return;
  g.fillCircle(x, y, FLOW / 2);
  arm(g, x, y, leave, 0, reach * (filled * 2 - 1), FLOW);
}

/** Medio tramo, del centro hacia un lado. */
function arm(g: G, x: number, y: number, side: number, from: number, to: number, size: number) {
  const [dx, dy] = STEP[side]!;
  if (dx !== 0) g.fillRect(dx > 0 ? x + from : x - to, y - size / 2, to - from, size);
  else g.fillRect(x - size / 2, dy > 0 ? y + from : y - to, size, to - from);
}
