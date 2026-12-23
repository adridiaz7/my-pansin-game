import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { es } from '../../i18n/es';
import { BREAD_HALF_WIDTH, type Flock, type Pigeon, type TapOutcome } from './logic';

/** Dibujo de "¡Espanta!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

type Graphics = Phaser.GameObjects.Graphics;
type Container = Phaser.GameObjects.Container;

const INK = 5;
const PIGEON = {
  grey: { body: 0x7c7876, wing: 0x5e5a5e, head: 0x8f8b86, neck: 0x547088 },
  white: { body: 0xf7f0e0, wing: 0xd8d0c0, head: 0xfffaf0, neck: 0x7c9cb0 },
};
const BEAK = 0xe0c060;
const FOOT = 0xd38f6a;
const CRUST = 0xc4924f;
const CRUST_LIGHT = 0xddb66c;
const CRUMB = 0xf7dcc0;
const SKIN = 0xecb891;
const SLEEVE = 0xf7f0e0;
const STAR = 0xe0c060;
const ALERT = 0xb04a34;
const WOOD = { top: 0x8c5a32, grain: 0x6e4528 };
/** El dibujo de la paloma mide unos 80 px de medio ancho: así cabe en su radio y un tercio. */
const ART_RADIUS = 62;
const BREAD_HEIGHT = 140;
/** La que se ha tragado el pan: medio largo y alto de su cuerpo. */
const GLUTTON = { half: 190, height: 136 };
/** Desde cuánto antes del picotazo el pan entra en pánico. */
const PANIC_MS = 900;

interface Bird {
  pigeon: Pigeon;
  /** Lleva la posición que manda la lógica. */
  holder: Container;
  /** Dentro va el dibujo: aquí se mueven los adornos. */
  body: Container;
  head: Container;
  eyes: Graphics;
  steps: [Graphics, Graphics];
  alert: Graphics;
  daze: Graphics;
  scale: number;
  seen: boolean;
  out: boolean;
}

type Mood = 'worried' | 'panic' | 'relief' | 'horror';

export class FlockView {
  private readonly root: Container;
  private readonly bread: Container;
  private readonly face: Graphics;
  /** Los estallidos van detrás de las palomas, para que se vea cómo se aplastan. */
  private readonly bursts: Container;
  private readonly flockLayer: Container;
  private readonly fx: Container;
  private readonly birds: Bird[];
  private readonly objects = new Set<object>();
  private finished = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    private readonly flock: Flock,
    private readonly playSound: (name: string) => void,
  ) {
    const { width, height } = area;
    this.root = this.track(scene.add.container(area.x, area.y));
    const board = this.graphics();
    board.fillStyle(WOOD.top).fillRoundedRect(8, height - 52, width - 16, 38, 14);
    board.lineStyle(4, WOOD.grain);
    for (let x = 60; x < width - 120; x += 190)
      board.lineBetween(x, height - 28, x + 90, height - 28);
    board.lineStyle(INK, COLORS.ink).strokeRoundedRect(8, height - 52, width - 16, 38, 14);

    this.bread = this.container(flock.bread.x, height - 30);
    const loaf = this.graphics();
    paintLoaf(loaf);
    this.face = this.graphics();
    this.bread.add([loaf, this.face]);
    this.bursts = this.container(0, 0);
    this.flockLayer = this.container(0, 0);
    this.fx = this.container(0, 0);
    this.root.add([board, this.bread, this.bursts, this.flockLayer, this.fx]);

    // Las de las filas de delante se pintan encima.
    this.birds = [...flock.pigeons]
      .sort((a, b) => a.y - b.y)
      .map((pigeon) => this.createBird(pigeon));
  }

  /** `timeMs` es tiempo de juego, para que los andares se paren con la pausa. */
  draw(timeMs: number): void {
    if (this.finished) return;
    let urgent: Pigeon | undefined;
    for (const bird of this.birds) {
      const { pigeon } = bird;
      if (bird.out || pigeon.state === 'waiting') continue;
      if (pigeon.state === 'gone') {
        // La mensajera que ha terminado de cruzar. Los manotazos se animan aparte.
        bird.out = true;
        bird.holder.setVisible(false);
        this.puff(pigeon.x, pigeon.y);
        continue;
      }
      if (!bird.seen) {
        bird.seen = true;
        bird.holder.setVisible(true);
        this.puff(pigeon.x, pigeon.y + 20);
        this.playSound('zureo');
      }
      this.pose(bird, timeMs);
      if (pigeon.msToPeck < (urgent?.msToPeck ?? Infinity)) urgent = pigeon;
    }
    const panic = !!urgent && urgent.msToPeck < PANIC_MS;
    const shake = panic ? 4 : 1;
    this.bread.x = this.flock.bread.x + Math.sin(timeMs / 22) * shake;
    const look = urgent ? Math.sign(urgent.x - this.flock.bread.x) : 0;
    this.drawFace(panic ? 'panic' : 'worried', look, timeMs);
  }

  /** La mano cae donde se ha tocado. */
  slap(outcome: TapOutcome, x: number, y: number): void {
    if (outcome.type === 'locked' || outcome.type === 'ignored') return;
    this.hand(x, y);
    if (!('pigeon' in outcome)) {
      this.playSound('aire');
      this.whoosh(x, y);
      return;
    }
    const bird = this.birds.find((b) => b.pigeon.id === outcome.pigeon.id)!;
    this.playSound('plaf');
    if (outcome.type === 'warning') {
      this.star(x, y, 0.9);
      this.word(es.espantar.notThatOne, x, y - 105, 50, false, 700);
      this.feathers(bird.pigeon.x, bird.pigeon.y, true);
      this.bounce(bird);
      return;
    }
    this.star(x, y, outcome.type === 'knock' ? 0.9 : 1.15);
    this.word(es.espantar.plaf, x, y - 105, outcome.type === 'knock' ? 44 : 58);
    this.feathers(bird.pigeon.x, bird.pigeon.y, bird.pigeon.kind === 'messenger');
    this.shake();
    if (outcome.type === 'knock') this.bounce(bird);
    if (outcome.type === 'ko') this.launch(bird);
  }

  /** Última pose, con tweens: ya no habrá `update`. */
  finish(): void {
    this.finished = true;
    for (const bird of this.birds) bird.alert.setVisible(false);
    const { loser } = this.flock;
    if (!loser) {
      this.playSound('suspiro');
      for (const bird of this.birds) {
        if (bird.out || !bird.seen) continue;
        bird.holder.setVisible(false);
        this.puff(bird.holder.x, bird.holder.y, 2);
      }
      this.bread.x = this.flock.bread.x;
      this.drawFace('relief', 0, 0);
      this.tween({
        targets: this.bread,
        scaleY: 1.12,
        scaleX: 0.93,
        duration: 140,
        yoyo: true,
        repeat: 1,
      });
      return;
    }
    this.playSound('picotazo');
    const bird = this.birds.find((b) => b.pigeon.id === loser.pigeon.id)!;
    if (loser.reason === 'peck') this.gorge(bird);
    else this.spoilLetter(bird);
  }

  destroy(): void {
    for (const object of this.objects) {
      this.scene.tweens.killTweensOf(object);
      (object as Phaser.GameObjects.GameObject).destroy();
    }
    this.objects.clear();
  }

  private track<T extends object>(object: T): T {
    this.objects.add(object);
    return object;
  }

  private graphics(): Graphics {
    return this.track(this.scene.add.graphics());
  }

  private container(x: number, y: number): Container {
    return this.track(this.scene.add.container(x, y));
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): void {
    this.scene.tweens.add(config);
  }

  private discard(object: Phaser.GameObjects.GameObject): void {
    this.objects.delete(object);
    object.destroy();
  }

  private createBird(pigeon: Pigeon): Bird {
    const messenger = pigeon.kind === 'messenger';
    const colors = messenger ? PIGEON.white : PIGEON.grey;
    const scale = pigeon.radius / ART_RADIUS;
    // La mensajera va hacia el lado contrario del que entra; las demás, hacia el pan.
    const facing = -pigeon.side;

    const holder = this.container(pigeon.x, pigeon.y).setVisible(false);
    const body = this.container(0, 0).setScale(scale * facing, scale);
    const steps: [Graphics, Graphics] = [this.graphics(), this.graphics()];
    paintLegs(steps[0], -20, 14);
    paintLegs(steps[1], 2, -10);
    const trunk = this.graphics();
    paintTrunk(trunk, colors, pigeon.kind === 'fat');
    const head = this.container(24, -20);
    const skull = this.graphics();
    paintHead(skull, colors);
    const eyes = this.graphics();
    paintEyes(eyes, pigeon.kind === 'messenger' ? 'calm' : 'crazy');
    head.add([skull, eyes]);
    body.add([...steps, trunk, head]);
    if (messenger) {
      const extras = this.graphics();
      paintCap(extras);
      paintEnvelope(extras, 34, 10, 0.8);
      head.add(extras);
    }

    const alert = this.graphics().setVisible(false);
    alert.fillStyle(COLORS.ink).fillRoundedRect(-9, -34, 18, 34, 8).fillCircle(0, 11, 10);
    alert.fillStyle(ALERT).fillRoundedRect(-5, -30, 10, 26, 5).fillCircle(0, 11, 6);
    alert.setPosition(0, -62 * scale);
    const daze = this.graphics().setVisible(false);
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      paintStar(daze, Math.cos(angle) * 34, Math.sin(angle) * 12, 13, 6, 5, 3);
    }
    daze.setPosition(20 * scale * facing, -52 * scale);

    holder.add([body, alert, daze]);
    this.flockLayer.add(holder);
    return { pigeon, holder, body, head, eyes, steps, alert, daze, scale, seen: false, out: false };
  }

  /** Andares de paloma: contoneo, cabezazos y, antes de picar, la cabeza echada atrás. */
  private pose(bird: Bird, timeMs: number): void {
    const { pigeon, holder, head, steps, alert, daze } = bird;
    const aiming = pigeon.state === 'aiming';
    const still = aiming || pigeon.dazed;
    const phase = timeMs / 75 + pigeon.id * 2;
    const step = Math.sin(phase) > 0;
    steps[0].setVisible(still || step);
    steps[1].setVisible(!still && !step);
    holder.setPosition(pigeon.x, pigeon.y - (still ? 0 : Math.abs(Math.sin(phase)) * 5));
    holder.x += aiming ? Math.sin(timeMs / 15) * 3 : 0;
    head.x = 24 + (still ? 0 : Math.sin(phase) * 7);
    head.rotation = aiming ? -0.6 : pigeon.dazed ? 0.5 : 0;
    alert.setVisible(aiming);
    daze.setVisible(pigeon.dazed);
    daze.rotation = Math.sin(timeMs / 90) * 0.25;
  }

  /** La gorda encaja el golpe: se aplasta y recupera. */
  private bounce(bird: Bird): void {
    const { body, scale } = bird;
    const facing = Math.sign(body.scaleX);
    this.scene.tweens.killTweensOf(body);
    body.setScale(scale * 1.3 * facing, scale * 0.6);
    this.tween({
      targets: body,
      scaleX: scale * facing,
      scaleY: scale,
      duration: 260,
      ease: 'Back.easeOut',
    });
  }

  /** Aplastada un instante, sale volando, se estampa contra el cristal y resbala. */
  private launch(bird: Bird): void {
    const { pigeon, holder, body, eyes, daze, scale } = bird;
    const { width, height } = this.area;
    bird.out = true;
    daze.setVisible(false);
    bird.alert.setVisible(false);
    this.scene.tweens.killTweensOf(body);
    paintEyes(eyes.clear(), 'dead');
    const facing = Math.sign(body.scaleX);
    // Margen para que gire y crezca sin salirse.
    const margin = Math.min(pigeon.radius * 2, height / 2);
    const x = Phaser.Math.Clamp(pigeon.x + pigeon.side * 90, margin, width - margin);
    const y = Math.min(margin, height / 2);
    holder.x = Phaser.Math.Clamp(holder.x, pigeon.radius * 1.9, width - pigeon.radius * 1.9);
    body.setScale(scale * 1.5 * facing, scale * 0.55);
    holder.y = pigeon.y + pigeon.radius * 0.3;
    // La pausa aplastada es lo que hace que el golpe pese.
    this.tween({
      targets: holder,
      x,
      y,
      angle: pigeon.side * 720,
      delay: 110,
      duration: 260,
      ease: 'Cubic.easeOut',
      onStart: () => {
        this.flockLayer.bringToTop(holder);
        body.setScale(scale * 1.35 * facing, scale * 1.35);
      },
      onComplete: () => {
        holder.setAngle(pigeon.side * 25);
        body.setScale(scale * 1.5 * facing, scale * 1.2);
        this.star(x, y, 0.8);
        this.tween({
          targets: holder,
          y: y + 45,
          alpha: 0,
          delay: 140,
          duration: 330,
          ease: 'Quad.easeIn',
        });
      },
    });
  }

  /** La que pica se traga el pan entero, y se le queda la forma en la barriga. */
  private gorge(bird: Bird): void {
    const { width, height } = this.area;
    const x = this.flock.bread.x;
    this.drawFace('horror', Math.sign(bird.pigeon.x - x), 0);
    bird.head.rotation = 0.7;
    this.shake();
    this.tween({
      targets: this.bread,
      x: bird.holder.x,
      y: bird.holder.y,
      scale: 0.05,
      delay: 120,
      duration: 200,
      ease: 'Back.easeIn',
      onComplete: () => {
        this.bread.setVisible(false);
        bird.holder.setVisible(false);
        this.puff(x, height - 110, 3);
        const glutton = this.glutton(Math.min(x, width - x), height - 30);
        glutton.setScale(1.4, 0.5);
        this.tween({ targets: glutton, scaleX: 1, scaleY: 1, duration: 260, ease: 'Back.easeOut' });
        this.word(es.espantar.pruu, x + 190, height - 190, 56, true);
      },
    });
  }

  private glutton(x: number, floor: number): Container {
    const glutton = this.container(x, floor);
    const art = this.graphics();
    for (const side of [-1, 1]) {
      art.fillStyle(COLORS.ink).fillEllipse(side * 70, -2, 52, 22);
      art.fillStyle(FOOT).fillEllipse(side * 70, -2, 42, 13);
    }
    // El cuerpo es una barra de pan con plumas: alargada, de puntas romas y con sus cortes.
    const bar = (grow: number) =>
      Array.from({ length: 40 }, (_, i) => {
        const angle = (i / 40) * Math.PI * 2;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        return new Phaser.Math.Vector2(
          Math.sign(cos) * Math.abs(cos) ** 0.75 * (GLUTTON.half + grow),
          -GLUTTON.height / 2 -
            6 +
            Math.sign(sin) * Math.abs(sin) ** 0.75 * (GLUTTON.height / 2 + grow),
        );
      });
    art.fillStyle(COLORS.ink).fillPoints(bar(INK), true);
    art.fillStyle(PIGEON.grey.body).fillPoints(bar(0), true);
    // Por los cortes, de lo tirante que está la piel, se ve la miga.
    for (const x of [-134, -76, 76, 134]) {
      for (const [color, size] of [
        [COLORS.ink, 1],
        [CRUST_LIGHT, 0.7],
      ] as const) {
        const cut = [
          [34, -34],
          [18, 14],
          [-34, 38],
          [-18, -10],
        ].map(([dx, dy]) => new Phaser.Math.Vector2(x + dx! * size, -84 + dy! * size));
        art.fillStyle(color).fillPoints(cut, true);
      }
    }
    // La cara del pan, que empuja desde dentro.
    art.lineStyle(4, COLORS.ink);
    for (const side of [-1, 1]) {
      art.strokeCircle(side * 30, -76, 19);
      art.lineBetween(side * 14, -106, side * 46, -98);
    }
    art.fillStyle(PIGEON.grey.wing).fillEllipse(0, -36, 44, 34).strokeEllipse(0, -36, 44, 34);
    for (const side of [-1, 1]) {
      art.fillStyle(COLORS.ink).fillEllipse(side * GLUTTON.half, -72, 48, 72);
      art.fillStyle(PIGEON.grey.wing).fillEllipse(side * GLUTTON.half, -72, 38, 62);
    }
    const head = this.container(0, -178).setScale(1.7);
    const skull = this.graphics();
    paintHead(skull, PIGEON.grey);
    const eyes = this.graphics();
    paintEyes(eyes, 'smug');
    head.add([skull, eyes]);
    const crumbs = this.graphics();
    for (const [cx, cy, r] of [
      [78, -186, 8],
      [96, -158, 6],
      [66, -150, 5],
      [108, -200, 5],
    ] as const) {
      crumbs.fillStyle(COLORS.ink).fillCircle(cx, cy, r + 3);
      crumbs.fillStyle(CRUST_LIGHT).fillCircle(cx, cy, r);
    }
    glutton.add([art, head, crumbs]);
    this.fx.add(glutton);
    return glutton;
  }

  /** A la mensajera no se le pega: la carta sale volando y acaba tachada. */
  private spoilLetter(bird: Bird): void {
    const { width, height } = this.area;
    paintEyes(bird.eyes.clear(), 'dead');
    this.drawFace('horror', Math.sign(bird.pigeon.x - this.flock.bread.x), 0);
    const letter = this.graphics().setPosition(bird.holder.x, bird.holder.y - 20);
    paintEnvelope(letter, 0, 0, 4);
    letter.setScale(0.3);
    this.fx.add(letter);
    const cross = this.graphics()
      .setPosition(width / 2, height * 0.42)
      .setVisible(false);
    for (const [ink, color] of [
      [34, COLORS.ink],
      [20, ALERT],
    ] as const) {
      cross.lineStyle(ink, color).lineBetween(-70, -55, 70, 55).lineBetween(-70, 55, 70, -55);
    }
    this.fx.add(cross);
    this.tween({
      targets: letter,
      x: width / 2,
      y: height * 0.42,
      scale: 1,
      angle: 352,
      duration: 320,
      ease: 'Back.easeOut',
      onComplete: () => {
        cross.setVisible(true).setScale(1.5);
        this.tween({ targets: cross, scale: 1, duration: 110 });
        this.word(es.espantar.pruu, bird.pigeon.x, bird.pigeon.y - 90, 52, true);
        this.shake();
      },
    });
  }

  private drawFace(mood: Mood, look: number, timeMs: number): void {
    const g = this.face.clear();
    const eyeY = -BREAD_HEIGHT * 0.56;
    for (const side of [-1, 1]) {
      const x = side * 34;
      if (mood === 'relief') {
        g.lineStyle(6, COLORS.ink).beginPath();
        g.arc(x, eyeY + 6, 17, Math.PI, 0).strokePath();
        continue;
      }
      const wide = mood === 'worried' ? 20 : 27;
      g.fillStyle(0xffffff).fillCircle(x, eyeY, wide);
      g.lineStyle(INK, COLORS.ink).strokeCircle(x, eyeY, wide);
      g.fillStyle(COLORS.ink).fillCircle(x + look * 8, eyeY + 2, mood === 'worried' ? 8 : 5);
      // Cejas de pena, levantadas por dentro.
      g.lineStyle(7, COLORS.ink).lineBetween(
        x - side * 18,
        eyeY - wide - 14,
        x + side * 18,
        eyeY - wide - 2,
      );
    }
    const mouthY = -BREAD_HEIGHT * 0.24;
    if (mood === 'relief') {
      g.lineStyle(7, COLORS.ink).beginPath();
      g.arc(0, mouthY - 14, 28, 0.15 * Math.PI, 0.85 * Math.PI).strokePath();
    } else if (mood === 'worried') {
      g.fillStyle(COLORS.ink).fillEllipse(0, mouthY, 30, 18);
    } else {
      const open = mood === 'horror' ? 50 : 36 + Math.sin(timeMs / 45) * 5;
      g.fillStyle(COLORS.ink).fillEllipse(0, mouthY + 2, 50, open);
      g.fillStyle(ALERT).fillEllipse(0, mouthY + open / 4, 30, open / 3);
    }
    if (mood === 'panic') {
      for (const side of [-1, 1]) {
        const drop = (timeMs / 420 + (side > 0 ? 0.5 : 0)) % 1;
        const x = side * (86 + drop * 18);
        const y = eyeY - 30 + drop * 40;
        g.fillStyle(0x7c9cb0)
          .fillCircle(x, y, 8)
          .fillTriangle(x - 7, y - 3, x + 7, y - 3, x, y - 20);
        g.lineStyle(3, COLORS.ink).strokeCircle(x, y, 8);
      }
    }
  }

  /** La mano del aprendiz: baja de golpe, se queda un instante y se va. */
  private hand(x: number, y: number): void {
    const { width, height } = this.area;
    const at = {
      x: Phaser.Math.Clamp(x, 80, width - 80),
      y: Phaser.Math.Clamp(y, 90, height - 72),
    };
    const hand = this.graphics()
      .setPosition(at.x, at.y - 45)
      .setScale(1.15);
    paintHand(hand);
    this.fx.add(hand);
    this.tween({
      targets: hand,
      y: at.y,
      scale: 1,
      duration: 55,
      ease: 'Quad.easeIn',
      onComplete: () =>
        this.tween({
          targets: hand,
          alpha: 0,
          y: at.y - 30,
          delay: 110,
          duration: 110,
          onComplete: () => this.discard(hand),
        }),
    });
  }

  private star(x: number, y: number, size: number): void {
    const { width, height } = this.area;
    const reach = 100 * size;
    const star = this.graphics().setPosition(
      Phaser.Math.Clamp(x, reach, width - reach),
      Phaser.Math.Clamp(y, reach, height - reach),
    );
    paintStar(star, 0, 0, 90 * size, 46 * size, 11, INK);
    this.bursts.add(star);
    star.setScale(0.4);
    this.tween({
      targets: star,
      scale: 1,
      duration: 80,
      ease: 'Back.easeOut',
      onComplete: () =>
        this.tween({
          targets: star,
          alpha: 0,
          delay: 130,
          duration: 120,
          onComplete: () => this.discard(star),
        }),
    });
  }

  /** Letras de cómic. Si `stays`, se quedan hasta el final; si no, `holdMs`. */
  private word(
    text: string,
    x: number,
    y: number,
    size: number,
    stays = false,
    holdMs = 220,
  ): void {
    const { width, height } = this.area;
    const [sideways, upright] = [size * Math.max(2.2, text.length * 0.36), size];
    const word = this.track(
      this.scene.add.text(
        Phaser.Math.Clamp(x, sideways, width - sideways),
        Phaser.Math.Clamp(y, upright, height - upright),
        text,
        {
          fontFamily: 'Impact, "Arial Black", sans-serif',
          fontSize: `${size}px`,
          color: '#f7dcc0',
          stroke: '#1e130f',
          strokeThickness: 10,
          padding: { x: 6, y: 4 },
        },
      ),
    )
      .setOrigin(0.5)
      .setAngle(x < width / 2 ? -10 : 10)
      .setScale(0.3);
    this.fx.add(word);
    this.tween({
      targets: word,
      scale: 1,
      duration: 130,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (stays) return;
        this.tween({
          targets: word,
          alpha: 0,
          delay: holdMs,
          duration: 130,
          onComplete: () => this.discard(word),
        });
      },
    });
  }

  private feathers(x: number, y: number, white: boolean): void {
    const { width, height } = this.area;
    const colors = white ? PIGEON.white : PIGEON.grey;
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const reach = 80 + (i % 3) * 30;
      const feather = this.graphics().setPosition(x, y).setRotation(angle);
      feather.fillStyle(COLORS.ink).fillEllipse(0, 0, 34, 15);
      feather.fillStyle(i % 2 ? colors.wing : colors.head).fillEllipse(0, 0, 28, 9);
      this.fx.add(feather);
      this.tween({
        targets: feather,
        x: Phaser.Math.Clamp(x + Math.cos(angle) * reach, 20, width - 20),
        y: Phaser.Math.Clamp(y + Math.sin(angle) * reach * 0.7 + 35, 20, height - 20),
        rotation: angle + 3,
        alpha: 0,
        duration: 520,
        ease: 'Cubic.easeOut',
        onComplete: () => this.discard(feather),
      });
    }
  }

  /** Nubecilla de cuando algo aparece o desaparece. */
  private puff(x: number, y: number, size = 1): void {
    const cloud = this.graphics().setPosition(x, y).setScale(0.5);
    for (const [dx, dy, r] of [
      [-22, 6, 14],
      [0, -6, 19],
      [22, 8, 13],
    ] as const) {
      cloud.fillStyle(CRUMB, 0.85).fillCircle(dx, dy, r);
    }
    this.fx.add(cloud);
    this.tween({
      targets: cloud,
      scale: size,
      alpha: 0,
      duration: 260,
      onComplete: () => this.discard(cloud),
    });
  }

  /** Rayas del manotazo que no ha dado a nada. */
  private whoosh(x: number, y: number): void {
    const { width, height } = this.area;
    const lines = this.graphics().setPosition(
      Phaser.Math.Clamp(x, 100, width - 100),
      Phaser.Math.Clamp(y, 100, height - 72),
    );
    lines.lineStyle(6, CRUMB);
    for (const from of [-0.2, 0.75]) {
      for (const r of [68, 84]) {
        lines.beginPath();
        lines.arc(0, 0, r, from * Math.PI, (from + 0.45) * Math.PI).strokePath();
      }
    }
    this.fx.add(lines);
    this.tween({ targets: lines, alpha: 0, duration: 250, onComplete: () => this.discard(lines) });
  }

  /** Se sacude lo propio, nunca la cámara: la barra de tiempo no es nuestra. */
  private shake(): void {
    this.scene.tweens.killTweensOf(this.root);
    this.root.setPosition(this.area.x, this.area.y);
    this.tween({ targets: this.root, y: this.area.y + 7, duration: 35, yoyo: true, repeat: 2 });
  }
}

/** Cúpula de base plana apoyada en (0, 0): el pan. */
function paintDome(g: Graphics, width: number, height: number, color: number): void {
  const shape = (grow: number) =>
    g.fillRoundedRect(-width / 2 - grow, -height - grow, width + grow * 2, height + grow * 2, {
      tl: height * 0.6 + grow,
      tr: height * 0.6 + grow,
      bl: 24 + grow,
      br: 24 + grow,
    });
  g.fillStyle(COLORS.ink);
  shape(INK);
  g.fillStyle(color);
  shape(0);
}

function paintLoaf(g: Graphics): void {
  paintDome(g, BREAD_HALF_WIDTH * 2 - 20, BREAD_HEIGHT, CRUST);
  g.fillStyle(CRUST_LIGHT).fillEllipse(-28, -BREAD_HEIGHT + 34, 110, 34);
  g.lineStyle(6, COLORS.ink);
  for (const x of [-38, 0, 38]) g.lineBetween(x - 8, -BREAD_HEIGHT + 26, x + 8, -BREAD_HEIGHT + 8);
}

function paintLegs(g: Graphics, back: number, front: number): void {
  for (const x of [back, front]) {
    for (const [width, color] of [
      [13, COLORS.ink],
      [6, FOOT],
    ] as const) {
      g.lineStyle(width, color)
        .lineBetween(x * 0.4, 24, x, 48)
        .lineBetween(x, 48, x + 16, 49);
    }
  }
}

function paintTrunk(g: Graphics, colors: typeof PIGEON.grey, fat: boolean): void {
  const belly = fat ? 78 : 62;
  g.fillStyle(COLORS.ink)
    .fillTriangle(-30, -12, -74, -22, -68, 20)
    .fillEllipse(-6, 6, 96, belly + 10);
  g.fillStyle(colors.wing).fillTriangle(-30, -6, -66, -14, -62, 12);
  g.fillStyle(colors.body).fillEllipse(-6, 6, 86, belly);
  g.fillStyle(colors.neck).fillEllipse(20, -6, 34, 40);
  g.fillStyle(COLORS.ink).fillEllipse(-16, 8, 58, 36);
  g.fillStyle(colors.wing).fillEllipse(-16, 8, 50, 28);
  g.lineStyle(4, COLORS.ink).lineBetween(-36, 10, -8, 14).lineBetween(-32, 17, -12, 20);
}

function paintHead(g: Graphics, colors: typeof PIGEON.grey): void {
  g.fillStyle(COLORS.ink).fillCircle(0, -4, 29).fillTriangle(16, -14, 46, 4, 16, 14);
  g.fillStyle(BEAK).fillTriangle(18, -8, 40, 3, 18, 9);
  g.fillStyle(colors.head).fillCircle(0, -4, 24);
  g.lineStyle(3, COLORS.ink).lineBetween(19, 2, 37, 3);
}

function paintEyes(g: Graphics, look: 'crazy' | 'calm' | 'smug' | 'dead'): void {
  const eyes = [
    [-9, -10, 9],
    [10, -12, 13],
  ] as const;
  for (const [x, y, r] of eyes) {
    g.fillStyle(COLORS.ink).fillCircle(x, y, r + 3);
    g.fillStyle(0xffffff).fillCircle(x, y, r);
    g.lineStyle(4, COLORS.ink);
    if (look === 'crazy')
      g.fillStyle(COLORS.ink).fillCircle(x + r * 0.3, y + (r > 10 ? -2 : 3), 3.5);
    if (look === 'calm') g.fillStyle(COLORS.ink).fillCircle(x + 2, y, r * 0.45);
    if (look === 'smug') g.lineBetween(x - r, y + 2, x + r, y - 2);
    if (look === 'dead') {
      const d = r * 0.6;
      g.lineBetween(x - d, y - d, x + d, y + d).lineBetween(x - d, y + d, x + d, y - d);
    }
  }
}

function paintCap(g: Graphics): void {
  g.fillStyle(COLORS.ink).fillRoundedRect(-24, -45, 44, 24, 9).fillRoundedRect(8, -30, 30, 11, 5);
  g.fillStyle(0x547088).fillRoundedRect(-20, -41, 36, 16, 6).fillRoundedRect(11, -27, 24, 5, 2);
  g.fillStyle(STAR).fillCircle(-2, -33, 5);
}

function paintEnvelope(g: Graphics, x: number, y: number, scale: number): void {
  const [w, h] = [40 * scale, 28 * scale];
  g.fillStyle(CRUMB).fillRect(x - w / 2, y - h / 2, w, h);
  g.lineStyle(4, COLORS.ink).strokeRect(x - w / 2, y - h / 2, w, h);
  g.lineBetween(x - w / 2, y - h / 2, x, y + 2 * scale).lineBetween(
    x,
    y + 2 * scale,
    x + w / 2,
    y - h / 2,
  );
  g.fillStyle(ALERT).fillCircle(x, y + 2 * scale, 5 * scale);
}

function paintStar(
  g: Graphics,
  x: number,
  y: number,
  outer: number,
  inner: number,
  points: number,
  ink: number,
): void {
  const path = Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    return new Phaser.Math.Vector2(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  });
  g.fillStyle(STAR).fillPoints(path, true);
  g.lineStyle(ink, COLORS.ink).strokePoints(path, true, true);
}

/** Mano abierta, centrada en la palma, con su manga de panadero. */
function paintHand(g: Graphics): void {
  const parts = (grow: number) => {
    for (const [x, top] of [
      [-33, -58],
      [-13, -70],
      [8, -68],
      [28, -54],
    ] as const) {
      g.fillRoundedRect(x - 9 - grow, top - grow, 18 + grow * 2, 62 + grow * 2, 9 + grow);
    }
    g.fillRoundedRect(-42 - grow, -20 - grow, 80 + grow * 2, 60 + grow * 2, 24 + grow);
    g.fillTriangle(28, -8 - grow, 58 + grow, -24 - grow, 36 + grow, 26 + grow);
    g.fillCircle(50, -18, 10 + grow);
  };
  g.fillStyle(COLORS.ink);
  parts(INK);
  g.fillStyle(SKIN);
  parts(0);
  g.fillStyle(COLORS.ink).fillRoundedRect(-35, 31, 66, 36, 10);
  g.fillStyle(SLEEVE).fillRoundedRect(-30, 36, 56, 26, 7);
}
