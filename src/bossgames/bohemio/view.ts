/** Pinta «Pollo a la fuga». No decide nada: enseña lo que dice `Chicken`. */
import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { createRng } from '../../core/rng';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import { INK_TEXT } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import { addBucket, addDrumstick, addRunner, addStove, bucketTextures, poseRunner } from './art';
import { BUCKET, chickAt, FLOOR_Y, HOVER_Y, MOUTH_Y, PAN, RUN_Y } from './layout';
import type { Bird } from './encore';
import { FRIED, type Chicken } from './logic';

const TEXTS = es.boss.bohemio;
const POP_MS = 320;
const SHOUT_MS = 800;
/** Lo que tarda el cubo en caer al plantarlo, lo que se queda y lo que tarda en subir. */
const SLAM = { downMs: 90, holdMs: 220, upMs: 130 };
/** Cuánto se ve el pollo bajo el cubo antes de darle la vuelta, ya lleno. */
const FLIP_MS = 450;
const CENTER_X = 628;
/** Dónde se enseña el cubo terminado: a la izquierda, que en la despedida él se planta a la derecha. */
const DONE_X = 500;
const HAIRS = 46;
/** El hueco del cubo, por donde se ve subir el pollo: en el frente, bajo el borde. */
const WINDOW = { x: -22, y: 24, width: 44, height: 64 };
const CHICKEN_GOLD = 0xd98a2b;
const CHICKEN_SHINE = 0xf2b552;
/** El montón que asoma por la boca: un muslo por cada trozo. */
const HEAP = [
  [-32, -6],
  [30, -6],
  [-10, -10],
  [12, -13],
  [-22, -22],
  [22, -25],
  [0, -32],
] as const;

/** Un adorno que vuela o cae: un pelo, o un muslo que no ha entrado. */
interface Bit extends Point {
  vx: number;
  vy: number;
  spin: number;
  ageMs: number;
  lifeMs: number;
  art: Phaser.GameObjects.Graphics | Phaser.GameObjects.Image;
}

export class ChickenView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly shadows: Phaser.GameObjects.Graphics;
  private readonly bubbles: Phaser.GameObjects.Graphics;
  /** El cubo va en dos capas, con el pollo entero en medio: detrás, lo que lleva; delante, lo que tapa. */
  private readonly back: Phaser.GameObjects.Container;
  private readonly bucket: Phaser.GameObjects.Container;
  private readonly front: Phaser.GameObjects.Image;
  private readonly textures: ReturnType<typeof bucketTextures>;
  private readonly heap: Phaser.GameObjects.Image[];
  private readonly fill: Phaser.GameObjects.Graphics;
  private readonly hairs: Phaser.GameObjects.Graphics;
  private readonly help: Phaser.GameObjects.Graphics;
  private readonly morsels: Phaser.GameObjects.Image[];
  private readonly chicks = new Map<number, Phaser.GameObjects.Image>();
  private readonly chickLayer: Phaser.GameObjects.Container;
  private readonly bitLayer: Phaser.GameObjects.Container;
  private readonly runner: Phaser.GameObjects.Container;
  private readonly exit: Phaser.GameObjects.Container;
  private readonly rays: Phaser.GameObjects.Graphics;
  private readonly count: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly warn: Phaser.GameObjects.Text;
  private readonly shoutText: Phaser.GameObjects.Text;
  private readonly say: Phaser.GameObjects.Text;
  /** Solo adorna: su azar no cambia la partida. */
  private readonly rng = createRng('pelos');
  private bits: Bit[] = [];
  private timeMs = 0;
  private popMs = 0;
  private shoutMs = 0;
  private slamMs: number | undefined;
  private pinnedMs = 0;
  private fledX: number | undefined;
  private shown = 0;
  /** La tienda quiere que se vea. */
  private onStage = false;
  private readonly flock: Phaser.GameObjects.Container;
  private readonly birds = new Map<number, Phaser.GameObjects.Container>();
  private catches: { art: Phaser.GameObjects.Container; y: number; ageMs: number }[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
    private readonly game: Chicken,
  ) {
    const graphics = () => scene.add.graphics();
    const sticker = (size: number, color?: string) => this.sticker(size, color);

    const stove = addStove(scene);
    this.bubbles = graphics();
    this.rays = graphics();
    this.shadows = graphics();

    this.textures = bucketTextures(scene);
    this.front = addBucket(scene, this.textures.front);
    this.fill = graphics();
    // La carne arriba y el hueso hacia el centro del cubo.
    this.heap = HEAP.map(([x, y], i) =>
      addDrumstick(scene, x, y, 0.85)
        .setFlipX(x < 0)
        .setRotation((i % 2 ? 1 : -1) * 0.25),
    );
    this.hairs = graphics();
    this.back = scene.add.container(0, 0, [addBucket(scene, this.textures.whole), ...this.heap]);
    this.bucket = scene.add.container(0, 0, [this.front, this.fill, this.hairs]);

    this.chickLayer = scene.add.container(0, 0);
    this.bitLayer = scene.add.container(0, 0);
    this.runner = addRunner(scene).setVisible(false);

    const sign = graphics();
    sign.fillStyle(COLORS.ink).fillRoundedRect(-44, -30, 88, 60, 10);
    sign.fillStyle(COLORS.button).fillRoundedRect(-40, -26, 80, 52, 8);
    sign.fillStyle(COLORS.flour).fillRect(-26, 8, 34, 8).fillTriangle(8, 2, 8, 22, 28, 12);
    this.exit = scene.add.container(892, 340, [sign, sticker(17).setText(TEXTS.exit).setY(-10)]);

    this.help = graphics();
    this.morsels = [0, 1, 2].map((i) => addDrumstick(scene, 344 + i * 38, 208, 0.7));
    this.count = sticker(34).setPosition(370, 168);
    this.hint = sticker(18).setPosition(CENTER_X + 20, 156);
    this.warn = sticker(56, '#e0c060').setPosition(CENTER_X, 210).setVisible(false);
    this.shoutText = sticker(30, '#e0c060');
    this.say = sticker(22).setVisible(false);

    this.root = scene.add
      .container(0, 0, [
        this.rays,
        stove,
        this.bubbles,
        this.exit,
        this.shadows,
        this.back,
        this.runner,
        this.bucket,
        this.chickLayer,
        this.bitLayer,
        this.help,
        ...this.morsels,
        this.count,
        this.hint,
        this.warn,
        this.say,
        this.shoutText,
      ])
      // Por delante del bohemio, que no tape la sartén.
      .setDepth(depth + 4);
    this.flock = scene.add
      .container(0, 0)
      .setDepth(depth + 4)
      .setVisible(false);
    this.setVisible(false);
  }

  private sticker(size: number, color = '#f7dcc0'): Phaser.GameObjects.Text {
    return addText(this.scene, 0, 0, '', {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: `${size}px`,
      color,
    })
      .setStroke(INK_TEXT, size > 30 ? 10 : 6)
      .setOrigin(0.5);
  }

  setVisible(visible: boolean): void {
    this.onStage = visible;
    this.root.setVisible(visible);
  }

  /** En el bis la mesa se despeja para la bandada: fuera cubo, sartén y carteles. */
  drawBirds(birds: readonly Bird[] | null, dtMs: number): void {
    this.root.setVisible(birds === null && this.onStage);
    this.flock.setVisible(birds !== null);
    if (birds === null) return;
    for (const [id, art] of this.birds) {
      if (birds.some((bird) => bird.id === id)) continue;
      art.destroy();
      this.birds.delete(id);
    }
    for (const { id, x, y, dir, ageMs } of birds) {
      let art = this.birds.get(id);
      if (!art) {
        art = addRunner(this.scene).setScale(0.75);
        this.flock.add(art);
        this.birds.set(id, art);
      }
      // Ladeado hacia donde va.
      art.setPosition(x, y).setRotation(dir * 0.16);
      poseRunner(art, ageMs / 55 + id, 'run');
    }
    for (const gain of this.catches) {
      gain.ageMs += dtMs;
      const t = gain.ageMs / SHOUT_MS;
      gain.art.setY(gain.y - 40 * t).setAlpha(Math.min(1, (1 - t) * 3));
      if (t >= 1) gain.art.destroy();
    }
    this.catches = this.catches.filter(({ ageMs }) => ageMs < SHOUT_MS);
  }

  /** Atrapado: lo que vale sale donde estaba, y saltan migas. */
  grabbed(at: Point, text: string): void {
    const art = this.scene.add.container(at.x, at.y);
    const bone = addDrumstick(this.scene, -26, 0, 0.8);
    art.add([bone, this.sticker(30, '#e0c060').setText(text).setX(14)]);
    this.flock.add(art);
    this.catches.push({ art, y: at.y, ageMs: 0 });
  }

  shout(text: string, at: Point): void {
    // Que no se salga de la mesa.
    this.shoutText.setText(text);
    const half = this.shoutText.width / 2;
    this.shoutText.setPosition(Phaser.Math.Clamp(at.x, 316 + half, 940 - half), at.y);
    this.shoutMs = SHOUT_MS;
  }

  thrown(): void {
    for (let i = 0; i < 5; i++) this.drop({ x: PAN.x, y: PAN.y - 4 }, 0.16, -0.2, 320);
  }

  caught(toX: number): void {
    this.popMs = POP_MS;
    for (let i = 0; i < 6; i++) this.drop({ x: toX, y: MOUTH_Y - 6 }, 0.3, -0.25, 300);
  }

  completedPiece(): void {
    this.shout(TEXTS.piece, { x: this.game.bucketX, y: MOUTH_Y - 76 });
  }

  /** Sigue hasta el suelo y se queda un momento. */
  dropped(toX: number): void {
    const motion = { vx: 0, vy: 0.35, spin: 0.004, lifeMs: 900 };
    this.bit({ x: toX, y: MOUTH_Y }, motion, addDrumstick(this.scene));
  }

  bounced(toX: number): void {
    const vx = (this.rng.next() < 0.5 ? -1 : 1) * 0.25;
    const motion = { vx, vy: -0.45, spin: 0.012, lifeMs: 900 };
    this.bit({ x: toX, y: MOUTH_Y - 20 }, motion, addDrumstick(this.scene));
    this.shout(TEXTS.bounced, { x: toX, y: MOUTH_Y - 90 });
  }

  laughed(): void {
    this.scene.cameras.main.shake(380, 0.008);
    // Vuelan pelos por toda la mesa.
    for (let i = 0; i < 40; i++) {
      const at = { x: 330 + this.rng.next() * 600, y: 160 + this.rng.next() * 220 };
      this.hair(at, 0.5, -0.1, 700);
    }
    this.shout(TEXTS.laugh, { x: CENTER_X, y: 210 });
  }

  cleaned(): void {
    for (let i = 0; i < 22; i++) this.hair({ x: this.game.bucketX, y: MOUTH_Y }, 0.6, -0.4, 500);
    this.shout(TEXTS.clean, { x: this.game.bucketX, y: MOUTH_Y - 80 });
  }

  spoiled(): void {
    this.dropped(this.game.bucketX + 80);
    this.shout(TEXTS.spoiled, { x: this.game.bucketX, y: MOUTH_Y - 80 });
  }

  slam(): void {
    this.slamMs = 0;
  }

  chickenSays(line: string): void {
    this.say.setText(line).setVisible(true);
  }

  missed(): void {
    this.slam();
  }

  update(dtMs: number, playing: boolean): void {
    const { game } = this;
    const { phase, warning, result } = game;
    this.timeMs += dtMs;
    this.popMs = Math.max(0, this.popMs - dtMs);
    this.shoutMs = Math.max(0, this.shoutMs - dtMs);
    // El aviso de la carcajada: todo empieza a temblar, cada vez más.
    this.root.setX(warning === null ? 0 : Math.sin(this.timeMs / 18) * 6 * warning);
    this.warn
      .setVisible(warning !== null)
      .setText(TEXTS.warn)
      .setScale(0.7 + 0.6 * (warning ?? 0))
      .setRotation(Math.sin(this.timeMs / 60) * 0.08);

    this.drawMorsels();
    this.drawOil();
    this.drawBucketAndRunner(dtMs);
    this.drawChicks();
    this.drawBits(dtMs);
    this.drawHair(playing);

    this.count.setText(`${game.pieces}/${game.total}`);
    this.count.setScale(game.pieces === this.shown ? 1 : 1.6);
    if (this.popMs === 0) this.shown = game.pieces;

    const hint = game.hairy ? 'hairy' : phase === 'ended' ? 'finale' : phase;
    this.hint
      .setVisible(playing && !result && warning === null && this.shoutMs === 0)
      .setText(TEXTS.hints[hint]);
    this.shoutText
      .setVisible(this.shoutMs > 0)
      .setScale(this.shoutMs > SHOUT_MS - 120 ? 1.35 : 1)
      .setAlpha(Math.min(1, (this.shoutMs / SHOUT_MS) * 4));
  }

  /** Bajo la cuenta, los muslos que faltan para el siguiente trozo: apagados hasta cazarlos. */
  private drawMorsels(): void {
    const { phase, perPiece, morsels } = this.game;
    for (const [i, art] of this.morsels.entries()) {
      art
        .setVisible((phase === 'learn' || phase === 'twist') && i < perPiece)
        .setAlpha(i < morsels ? 1 : 0.3);
    }
  }

  /** La sartén chisporrotea. */
  private drawOil(): void {
    const g = this.bubbles.clear().fillStyle(0xf6d878);
    for (let i = 0; i < 6; i++) {
      const t = (this.timeMs / 420 + i / 6) % 1;
      g.fillCircle(PAN.x - 36 + ((i * 29) % 72), PAN.y - 3 - t * 9, 3.5 * (1 - t));
    }
  }

  /** El cubo y, en el final, el pollo entero. Terminado, va dentro del cubo lleno, asomando. */
  private drawBucketAndRunner(dtMs: number): void {
    const { game } = this;
    const { runner, result, bucketX, pieces } = game;
    const full = result?.completed ?? false;
    const shadows = this.shadows.clear();
    this.exit.setVisible(game.phase === 'finale');
    this.exit.setScale(1 + 0.08 * Math.sin(this.timeMs / 110));

    let x = bucketX;
    let y = MOUTH_Y;
    let upside = false;
    if (this.slamMs !== undefined) this.slamMs += dtMs;

    if (game.phase === 'finale') {
      // El cubo, boca abajo, listo para plantarlo.
      upside = true;
      y = HOVER_Y + Math.sin(this.timeMs / 160) * 6;
      const { downMs, holdMs, upMs } = SLAM;
      const t = this.slamMs ?? Infinity;
      const low = Math.min(1, t / downMs, Math.max(0, (downMs + holdMs + upMs - t) / upMs));
      if (low > 0) y += (RUN_Y + 46 - BUCKET.height - y) * low;
      shadows.fillStyle(COLORS.ink, 0.3).fillEllipse(x, FLOOR_Y, 110, 18);
    }

    if (full) {
      this.pinnedMs += dtMs;
      if (this.pinnedMs < FLIP_MS) {
        upside = true;
        x = runner!.x + Math.sin(this.pinnedMs / 30) * 5 * (1 - this.pinnedMs / FLIP_MS);
        y = RUN_Y + 46 - BUCKET.height;
      } else {
        x = DONE_X;
        y = MOUTH_Y;
        this.drawRays({ x, y: y + 20 });
      }
    }

    const bounce = Math.sin((this.popMs / POP_MS) * Math.PI);
    // Boca abajo se le da la vuelta entero, con el hueco en sombra: el origen es la boca.
    this.front.setTexture(upside ? this.textures.hollow : this.textures.front);
    for (const layer of [this.back, this.bucket])
      layer
        .setPosition(x, upside ? y + BUCKET.height : y - bounce * 4)
        .setRotation(upside ? Math.PI : 0)
        .setScale(1 + 0.1 * bounce, 1 - 0.07 * bounce);
    this.back.setVisible(!upside);
    for (const [i, art] of this.heap.entries()) art.setVisible(!upside && !full && i < pieces);
    this.drawFill(upside);
    this.drawRunner(dtMs);
  }

  /** Por la ventana del cubo se ve subir el pollo: una raya por trozo. */
  private drawFill(upside: boolean): void {
    const { game } = this;
    const g = this.fill.clear();
    const { x, y, width, height } = WINDOW;
    g.fillStyle(COLORS.ink).fillRoundedRect(x - 4, y - 4, width + 8, height + 8, 8);
    g.fillStyle(0x3a2219).fillRoundedRect(x, y, width, height, 5);
    const morsels = game.phase === 'finale' || game.result ? 0 : game.morsels / game.perPiece;
    const level = (height * Math.min(game.total, game.pieces + morsels * 0.999)) / game.total;
    // Una banda de pollo por trozo; la de arriba, a medias mientras faltan muslos.
    const band = height / game.total;
    for (let i = 0; i * band < level; i++) {
      const size = Math.min(band, level - i * band);
      const top = upside ? y + i * band : y + height - i * band - size;
      g.fillStyle(CHICKEN_GOLD).fillRect(x, top, width, size);
      g.fillStyle(CHICKEN_SHINE).fillRect(x + 4, top + 1, width - 8, Math.min(3, size));
      g.fillStyle(COLORS.ink).fillRect(x, upside ? top + size - 1 : top, width, 1.5);
    }
    // Las marcas de los trozos que faltan.
    g.lineStyle(2, COLORS.flour, 0.8);
    for (let i = 1; i < game.total; i++) {
      const at = upside ? y + band * i : y + height - band * i;
      if (band * i <= level) continue;
      g.lineBetween(x, at, x + 9, at).lineBetween(x + width - 9, at, x + width, at);
    }
  }

  private drawRunner(dtMs: number): void {
    const { runner, result } = this.game;
    if (!runner) return;
    let { x } = runner;
    let y = RUN_Y;
    let scale = 1;
    let rotation = 0;
    let mood: 'run' | 'squirm' | 'pinned' = 'run';
    let visible = true;
    const step = this.timeMs / 55;

    if (runner.state === 'leap') {
      // Salta del cubo y saca las patas.
      const t = runner.progress;
      x = this.game.bucketX + (runner.x - this.game.bucketX) * t;
      y = MOUTH_Y - 40 + (RUN_Y - MOUTH_Y + 40) * t - Math.sin(t * Math.PI) * 130;
      scale = 0.5 + 0.5 * t;
      rotation = (1 - t) * -Math.PI * 2;
    } else if (runner.state === 'squirm') {
      mood = 'squirm';
      y -= Math.sin(runner.progress * Math.PI) * 90;
      rotation = runner.progress * Math.PI * 2;
    } else if (runner.state === 'pinned') {
      mood = 'pinned';
      // Debajo del cubo y, luego, asomando por arriba, muy digno.
      visible = this.pinnedMs >= FLIP_MS;
      x = DONE_X;
      y = MOUTH_Y - 24;
      scale = 0.95;
    } else if (runner.state === 'gone') {
      this.fledX = (this.fledX ?? runner.x) + dtMs * 0.35;
      x = this.fledX;
      visible = x < 1_000;
    }
    if (runner.state === 'run' || runner.state === 'gone') y -= Math.abs(Math.sin(step)) * 9;
    if (result && !result.completed && runner.state !== 'gone') visible = false;

    this.runner.setVisible(visible).setPosition(x, y).setScale(scale).setRotation(rotation);
    poseRunner(this.runner, runner.state === 'pinned' ? this.timeMs / 300 : step, mood);
    this.say.setPosition(
      Phaser.Math.Clamp(x, 320 + this.say.width / 2, 938 - this.say.width / 2),
      runner.state === 'pinned' ? y - 84 : RUN_Y - 78,
    );
    if (runner.state === 'gone' && x >= 1_000) this.say.setPosition(820, RUN_Y - 78);
  }

  private drawChicks(): void {
    const flying = this.game.flying;
    const shadows = this.shadows;
    for (const [id, art] of this.chicks) {
      if (flying.some((chick) => chick.id === id)) continue;
      art.destroy();
      this.chicks.delete(id);
    }
    for (const { id, x, toX, progress } of flying) {
      let art = this.chicks.get(id);
      if (!art) {
        art = addDrumstick(this.scene);
        this.chickLayer.add(art);
        this.chicks.set(id, art);
      }
      const at = chickAt(x, progress);
      art.setPosition(at.x, at.y).setRotation(progress * 9 + id);
      // La sombra de donde va a caer: crece al acercarse, y en verde si el cubo está debajo.
      const under = Math.abs(toX - this.game.bucketX) <= FRIED.catchReach && !this.game.hairy;
      const size = 0.35 + 0.65 * progress;
      shadows.fillStyle(COLORS.ink, 0.25 + 0.3 * progress);
      shadows.fillEllipse(toX, FLOOR_Y + 6, 120 * size, 20 * size);
      shadows.lineStyle(4, under ? COLORS.good : COLORS.coin, 0.9);
      shadows.strokeEllipse(toX, FLOOR_Y + 6, 140, 24);
    }
  }

  /** Los pelos pegados al cubo, las flechas de barrer y lo que queda antes de perder un trozo. */
  private drawHair(playing: boolean): void {
    const { game } = this;
    const hairs = this.hairs.clear();
    this.help.clear();
    if (!game.hairy) return;
    const hairRng = createRng('mata');
    const left = Math.ceil(HAIRS * game.hair);
    for (let i = 0; i < left; i++) {
      const x = (hairRng.next() - 0.5) * 130;
      const y = hairRng.next() * 62 - 30;
      const curl = (hairRng.next() - 0.5) * 26;
      const points = [
        new Phaser.Math.Vector2(x - 10, y + curl / 3),
        new Phaser.Math.Vector2(x, y - curl / 2),
        new Phaser.Math.Vector2(x + 9, y + 4),
        new Phaser.Math.Vector2(x + 14, y - 8),
      ];
      hairs.lineStyle(i % 3 ? 3 : 4, i % 4 ? COLORS.ink : 0x6b3a22).strokePoints(points);
    }
    if (!playing) return;
    const x = game.bucketX;
    const slide = Math.sin(this.timeMs / 110) * 46;
    const y = MOUTH_Y - 56;
    // Flecha de ida y vuelta con un «dedo» que barre.
    this.help.lineStyle(11, COLORS.ink).lineBetween(x - 70, y, x + 70, y);
    this.help.lineStyle(5, COLORS.flour).lineBetween(x - 70, y, x + 70, y);
    for (const side of [-1, 1]) {
      this.help
        .fillStyle(COLORS.ink)
        .fillTriangle(x + side * 92, y, x + side * 66, y - 17, x + side * 66, y + 17);
    }
    this.help.fillStyle(COLORS.ink).fillCircle(x + slide, y, 16);
    this.help.fillStyle(COLORS.flour).fillCircle(x + slide, y, 12);
    const fresh = Math.max(0, game.freshness);
    this.help.fillStyle(COLORS.ink).fillRoundedRect(x - 54, y - 36, 108, 14, 6);
    this.help
      .fillStyle(fresh < 0.4 ? COLORS.timerLow : COLORS.timer)
      .fillRect(x - 50, y - 32, 100 * fresh, 6);
  }

  private hair(at: Point, spread: number, lift: number, lifeMs: number): void {
    const vx = (this.rng.next() - 0.5) * spread;
    const vy = lift + (this.rng.next() - 0.5) * 0.3;
    const spin = (this.rng.next() - 0.5) * 0.02;
    const art = this.scene.add.graphics().lineStyle(3, COLORS.ink);
    art.lineBetween(-11, 3, -2, -5).lineBetween(-2, -5, 6, 3).lineBetween(6, 3, 12, -4);
    this.bit(at, { vx, vy, spin, lifeMs }, art);
  }

  /** Una gota de aceite. */
  private drop(at: Point, spread: number, lift: number, lifeMs: number): void {
    const vx = (this.rng.next() - 0.5) * spread;
    const vy = lift - this.rng.next() * 0.15;
    const art = this.scene.add.graphics().fillStyle(COLORS.ink).fillCircle(0, 0, 5);
    art.fillStyle(0xf6c860).fillCircle(0, 0, 3);
    this.bit(at, { vx, vy, spin: 0, lifeMs }, art);
  }

  private bit(
    at: Point,
    motion: { vx: number; vy: number; spin: number; lifeMs: number },
    art: Bit['art'],
  ): void {
    art.setPosition(at.x, at.y);
    this.bitLayer.add(art);
    this.bits.push({ ...at, ...motion, ageMs: 0, art });
  }

  private drawBits(dtMs: number): void {
    for (const bit of this.bits) {
      bit.ageMs += dtMs;
      bit.vy += 0.0012 * dtMs;
      bit.x += bit.vx * dtMs;
      bit.y += bit.vy * dtMs;
      // Lo que llega al suelo se queda ahí.
      if (bit.y >= FLOOR_Y && bit.vy > 0) bit.vx = bit.vy = bit.spin = 0;
      if (bit.y > FLOOR_Y) bit.y = FLOOR_Y;
      bit.art
        .setPosition(bit.x, bit.y)
        .setRotation(bit.art.rotation + bit.spin * dtMs)
        .setAlpha(Math.min(1, ((bit.lifeMs - bit.ageMs) / bit.lifeMs) * 3));
      if (bit.ageMs >= bit.lifeMs) bit.art.destroy();
    }
    this.bits = this.bits.filter(({ ageMs, lifeMs }) => ageMs < lifeMs);
  }

  /** Rayos de gloria tras el cubo lleno. */
  private drawRays(center: Point): void {
    const g = this.rays.clear().fillStyle(COLORS.coin, 0.5);
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + this.timeMs / 2600;
      const at = (offset: number) => ({
        x: center.x + Math.cos(angle + offset) * 140,
        y: center.y + Math.sin(angle + offset) * 140,
      });
      const [a, b] = [at(-0.12), at(0.12)];
      g.fillTriangle(center.x, center.y, a.x, a.y, b.x, b.y);
    }
  }
}
