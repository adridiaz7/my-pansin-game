import type * as Phaser from 'phaser';
import { COUNTER_TOP, MICROGAME_AREA } from '../../config';
import type { CommanderFight } from '../../microgames/bombardeo/events';
import { bossSway } from '../boss/BossView';
import { BUN, COMMANDER, commanderKey, CRACKS, FIST, type CommanderFace } from './art';
import { commanderFrame, STAGE_MS, type CommanderStage } from './commanderTimeline';

/** El centro de la zona de juego del infinito, sin la columna. */
const MIDDLE = 424;
/** Los puños van en los márgenes que deja libres la zona `infiniteBoss`. */
const FISTS = [62, 786];
const POUND_MS = 420;
/** Lo que sube un puño al preparar cada ataque, y lo que avanza al lanzar. */
const RAISE = { throw: 34, slam: 78 };
const JAB = { ms: 180, reach: 26 };
/** El bollo devuelto, el retroceso al recibirlo, la risa si se toca un váter y el temblor de un golpe. */
const BUN_MS = 240;
const HURT = { ms: 260, back: 16 };
const LAUGH = { ms: 600, bounce: 9 };
const QUAKE_MS = 320;

/** El miniboss: entero al entrar y al caer, y asomado sobre el mostrador mientras se juega. */
export class CommanderView {
  private stage: CommanderStage = 'flee';
  private ms = 0;
  private timeMs = 0;
  private poundMs = 0;
  private readonly body: Phaser.GameObjects.Image;
  private readonly fists: Phaser.GameObjects.Image[];
  private readonly cracks: Phaser.GameObjects.Image;
  private look: CommanderFace = 'calm';
  private fight: CommanderFight | undefined;
  private readonly jabMs = [0, 0];
  private hurtMs = 0;
  private laughMs = 0;
  private quakeMs = 0;
  /** Lo que le han roto del casco, de 0 a 1. */
  private damage = 0;
  private readonly buns: { image: Phaser.GameObjects.Image; from: number; ms: number }[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: { behind: number; front: number },
  ) {
    const { width, height, helmet } = COMMANDER;
    // Gira y crece desde el centro del casco para arriba: así la cara no se va de sitio.
    this.body = scene.add
      .image(MIDDLE, -height, commanderKey('calm'))
      .setOrigin(helmet.x / width, 0)
      .setDisplaySize(width, height);
    this.cracks = scene.add
      .image(MIDDLE, -height, CRACKS[0])
      .setOrigin(helmet.x / width, 0)
      .setVisible(false);
    this.fists = FISTS.map((x, i) =>
      scene.add
        .image(x, 0, FIST.key)
        .setOrigin(0.5, 0)
        .setDisplaySize(FIST.width, FIST.height)
        .setFlipX(i === 1)
        .setDepth(depth.front)
        .setVisible(false),
    );
    this.advance(0);
  }

  get current(): CommanderStage {
    return this.stage;
  }

  /** Ya ha acabado lo que estaba haciendo. */
  get done(): boolean {
    return this.ms >= STAGE_MS[this.stage];
  }

  get lowered(): number {
    return commanderFrame(this.stage, this.ms).lowered;
  }

  go(stage: CommanderStage): void {
    this.stage = stage;
    this.ms = 0;
  }

  face(look: CommanderFace): void {
    this.look = look;
  }

  /** Lo que se le ve roto del casco, de 0 a 1. */
  get broken(): number {
    return this.damage;
  }

  /** Lo que tiembla la pantalla ahora mismo, de -1 a 1. */
  get quake(): number {
    return Math.sin(this.quakeMs / 22) * (this.quakeMs / QUAKE_MS);
  }

  /** Cómo va su juego: compara con lo anterior y reacciona a lo que haya cambiado. */
  follow(fight: CommanderFight): void {
    const { thrown, slams, mistakes, caught, touch } = fight;
    // Al repetir la pelea, todo vuelve a empezar de cero.
    const before = this.fight && this.fight.thrown <= thrown ? this.fight : undefined;
    if (thrown > (before?.thrown ?? 0)) this.jabMs[(thrown - 1) % 2] = JAB.ms;
    if (slams > (before?.slams ?? 0)) this.quakeMs = QUAKE_MS;
    if (mistakes > (before?.mistakes ?? 0)) this.laughMs = LAUGH.ms;
    if (caught > (before?.caught ?? 0)) this.returnBun(touch.x);
    // Mientras vuela un bollo, el daño espera a que llegue.
    else if (this.buns.length === 0) this.damage = caught / fight.total;
    this.fight = fight;
  }

  /** Sale por arriba de la zona de juego, a la altura del toque, y le da en el casco. */
  private returnBun(from: number): void {
    const image = this.scene.add
      .image(from, MICROGAME_AREA.infiniteBoss.full.y, BUN.key)
      .setDisplaySize(BUN.width, BUN.height)
      .setDepth(this.depth.front);
    this.buns.push({ image, from, ms: 0 });
  }

  private moveBuns(dtMs: number): void {
    const { y: top } = MICROGAME_AREA.infiniteBoss.full;
    for (const bun of [...this.buns]) {
      bun.ms += dtMs;
      const t = Math.min(1, bun.ms / BUN_MS);
      const target =
        this.body.y + (COMMANDER.helmet.y * this.body.displayHeight) / COMMANDER.height;
      bun.image
        .setPosition(bun.from + (MIDDLE - bun.from) * t, top + (target - top) * t)
        .setRotation(t * 5);
      if (t < 1) continue;
      bun.image.destroy();
      this.buns.splice(this.buns.indexOf(bun), 1);
      this.hurtMs = HURT.ms;
      if (this.fight) this.damage = this.fight.caught / this.fight.total;
    }
  }

  /** Golpea el mostrador con los dos puños. */
  pound(): void {
    this.poundMs = POUND_MS;
  }

  advance(dtMs: number): void {
    this.ms += dtMs;
    this.timeMs += dtMs;
    const tick = (ms: number) => Math.max(0, ms - dtMs);
    this.poundMs = tick(this.poundMs);
    this.hurtMs = tick(this.hurtMs);
    this.laughMs = tick(this.laughMs);
    this.quakeMs = tick(this.quakeMs);
    this.jabMs.forEach((ms, i) => (this.jabMs[i] = tick(ms)));
    this.moveBuns(dtMs);
    const { y, scale, rotation, behind, fists } = commanderFrame(this.stage, this.ms);
    const sway = this.stage === 'ready' ? bossSway(this.timeMs) : 0;
    const hurt = Math.sin((this.hurtMs / HURT.ms) * Math.PI);
    const laugh = Math.abs(Math.sin(this.laughMs / 60)) * (this.laughMs > 0 ? LAUGH.bounce : 0);
    const look = this.hurtMs > 0 ? 'beaten' : this.laughMs > 0 ? 'calm' : this.look;
    const crack = Math.min(CRACKS.length, Math.ceil(this.damage * CRACKS.length - 0.01));
    this.body.setTexture(commanderKey(look));
    this.cracks.setVisible(crack > 0).setTexture(CRACKS[Math.max(0, crack - 1)]!);
    for (const image of [this.body, this.cracks]) {
      image
        .setPosition(MIDDLE, y + sway - hurt * HURT.back - laugh)
        .setDisplaySize(COMMANDER.width * scale, COMMANDER.height * scale)
        .setRotation(rotation + hurt * 0.05)
        .setDepth(behind ? this.depth.behind : this.depth.front);
    }
    // Tamborilea por turnos mientras espera.
    const windUp = this.fight?.windUp;
    this.fists.forEach((fist, i) => {
      const drum = Math.max(0, Math.sin(this.timeMs / 260 + i * Math.PI)) * 5;
      // Levanta el puño con el que va a lanzar, o los dos si va a golpear.
      const raises = windUp && (windUp.kind === 'slam' || windUp.side === i);
      const raise = raises ? RAISE[windUp.kind] * windUp.progress : 0;
      const jab = Math.sin((this.jabMs[i]! / JAB.ms) * Math.PI) * JAB.reach;
      const lift = Math.sin((this.poundMs / POUND_MS) * Math.PI) * 34;
      fist
        .setVisible(fists > 0)
        .setX(FISTS[i]! + (i === 0 ? jab : -jab))
        .setY(COUNTER_TOP.rush - 16 - (1 - fists) * 130 - drum - lift - raise)
        .setAlpha(Math.min(1, fists * 3));
    });
  }

  destroy(): void {
    this.body.destroy();
    this.cracks.destroy();
    for (const { image } of this.buns) image.destroy();
    for (const fist of this.fists) fist.destroy();
  }
}
