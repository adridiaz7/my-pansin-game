import * as Phaser from 'phaser';
import type { Mouth } from '../../audio/talk';
import { GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import type { GuideLine } from '../../core/infinite/guide';
import { hugArt } from '../../microgames/estrujar/art';
import { HugFilm, type TalkShot } from '../../microgames/estrujar/film';
import { DOOR, GRAB, HugPainter, SCREEN } from '../../microgames/estrujar/paint';
import { SceneCanvas } from '../../microgames/sceneCanvas';

/** El plano de cada frase. */
const SHOTS: Partial<Record<GuideLine, TalkShot>> = {
  scold: 'wide',
  excuse: 'pansin',
  where: 'eloise',
  squeeze: 'grab',
  misfire: 'misfire',
  tooPretty: 'tooPretty',
  isOpen: 'door',
};
export type QuarrelCue = 'clonk' | 'zas' | 'bell';
/** Lo que pasa en algunos planos, y cuándo, en segundos. */
const CUES: readonly (readonly [shot: TalkShot, s: number, cue: QuarrelCue, shake: number])[] = [
  ['grab', GRAB.lands, 'clonk', 18],
  ['grab', GRAB.pounce, 'zas', 16],
  ['door', DOOR.bell, 'bell', 0],
];
/** En la puerta, la frase la dice el hámster, que aún tiene que entrar. */
const SPEAKS_AT = { door: DOOR.enters + 0.5 };

/**
 * La escena de después de la intro: la bronca y, tras el abrazo, el gatillazo y la campanilla. Ocupa la pantalla entera
 * y la pinta lo mismo que el microjuego, para que no se note dónde se empieza a jugar.
 */
export class QuarrelView {
  private readonly film = new HugFilm();
  private readonly black: Phaser.GameObjects.Rectangle;
  private readonly canvas: SceneCanvas;
  private shot: TalkShot = 'wide';
  private ms = 0;
  private text = '';
  private covered = false;

  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly sound: (cue: QuarrelCue) => void,
    /** La boca de quien habla ahora, o `null`. */
    private readonly mouth: () => Mouth | null,
  ) {
    // En pantallas más anchas, los lados quedan en negro.
    this.black = scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, MAX_GAME_WIDTH, GAME_HEIGHT, 0x120c18)
      .setDepth(depth);
    const painter = new HugPainter(hugArt(scene));
    const whole = new Phaser.Geom.Rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.canvas = new SceneCanvas(scene, whole, {
      key: 'bronca_lienzo',
      size: SCREEN,
      opaque: true,
      depth,
      paint: (pen) => {
        if (this.covered) return;
        const s = this.ms / 1_000;
        const from = this.shot === 'door' ? SPEAKS_AT.door : 0;
        const subtitle = s > from && this.text ? { text: this.text, s: s - from } : undefined;
        painter.paint(pen, { shot: this.shot, s, film: this.film, subtitle, mouth: this.mouth() });
      },
    });
  }

  /** Lo que tiene que durar este plano como poco, diga lo que diga. */
  static leastMs(line: GuideLine): number {
    return SHOTS[line] === 'door' ? DOOR.ends * 1_000 : 0;
  }

  /** Cuándo empieza a oírse la frase, desde que sale su plano. */
  static speaksAtMs(line: GuideLine): number {
    return SHOTS[line] === 'door' ? SPEAKS_AT.door * 1_000 : 0;
  }

  /** `covered`: el microjuego la tapa entera, así que no hace falta pintarla. */
  update(dtMs: number, line: GuideLine | undefined, text: string, covered: boolean): void {
    this.covered = covered;
    if (covered) {
      // Al destaparse tiene que seguir donde lo deja el juego.
      this.shot = 'misfire';
      this.ms = 0;
      this.text = '';
      return;
    }
    const shot = line && SHOTS[line];
    // Entre frase y frase se queda el plano que había.
    if (shot && shot !== this.shot) {
      this.shot = shot;
      this.ms = 0;
    }
    if (shot) this.text = text;
    const before = this.ms / 1_000;
    this.ms += dtMs;
    const now = this.ms / 1_000;
    for (const [where, at, cue, shake] of CUES) {
      if (where !== this.shot || before > at || now <= at) continue;
      this.film.shout(cue, shake);
      this.sound(cue);
    }
    this.film.advance(dtMs);
  }

  destroy(): void {
    this.black.destroy();
    this.canvas.destroy();
  }
}
