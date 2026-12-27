import { SHOUT } from '../../ui/fonts';
import * as Phaser from 'phaser';
import boardUrl from './assets/espantar_balda.webp';
import { COLORS } from '../../config';
import { es } from '../../i18n/es';
import type { Flock, Pigeon, TapOutcome } from './logic';
import handUrl from './assets/mano_abierta.webp';
import aimUrl from './assets/paloma_apunta.webp';
import gluttonUrl from './assets/paloma_glotona.webp';
import hitUrl from './assets/paloma_golpe.webp';
import fatUrl from './assets/paloma_gorda.webp';
import messengerUrl from './assets/paloma_mensajera.webp';
import stepOneUrl from './assets/paloma_paso_1.webp';
import stepTwoUrl from './assets/paloma_paso_2.webp';
import breadUrl from './assets/pan_redondo.webp';

/** Dibujo de "¡Espanta!": imágenes con los efectos y la cara del pan por código. Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

type Graphics = Phaser.GameObjects.Graphics;
type Container = Phaser.GameObjects.Container;

const INK = 5;
const PIGEON = {
  grey: { wing: 0x5e5a5e, head: 0x8f8b86 },
  white: { wing: 0xd8d0c0, head: 0xfffaf0 },
};
const CRUMB = 0xf7dcc0;
const STAR = 0xe0c060;
const ALERT = 0xb04a34;
/** La balda: solo se estira el centro, así que sus puntas no se deforman. */
const BOARD = { key: 'espantar-balda', side: 60 };
/** El dibujo de la paloma mide unos 80 px de medio ancho: así cabe en su radio y un tercio. */
const ART_RADIUS = 62;
const BREAD_HEIGHT = 140;
/** Los archivos van al doble de su tamaño en el juego. */
const ART_SCALE = 0.5;
/** Textura, archivo y ancho en el juego de una paloma de radio `ART_RADIUS`. */
const ART = {
  stepOne: { key: 'espantar-paso-1', url: stepOneUrl, width: 104 },
  stepTwo: { key: 'espantar-paso-2', url: stepTwoUrl, width: 103 },
  aim: { key: 'espantar-apunta', url: aimUrl, width: 102 },
  hit: { key: 'espantar-golpe', url: hitUrl, width: 129 },
  fat: { key: 'espantar-gorda', url: fatUrl, width: 116 },
  messenger: { key: 'espantar-mensajera', url: messengerUrl, width: 112 },
} as const;
type ArtName = keyof typeof ART;
const GLUTTON = 'espantar-glotona';
const BREAD = 'espantar-pan';
const HAND = 'espantar-mano';
/** Dónde pisan las palomas, desde el centro. */
const FEET_Y = 52;
/** Punto de la mano que cae donde se ha tocado: la palma. */
const PALM_Y = 0.56;
/** Desde cuánto antes del picotazo el pan entra en pánico. */
const PANIC_MS = 900;

export function preloadFlock(scene: Phaser.Scene): void {
  for (const { key, url } of Object.values(ART)) scene.load.image(key, url);
  scene.load.image(GLUTTON, gluttonUrl);
  scene.load.image(BOARD.key, boardUrl);
  scene.load.image(BREAD, breadUrl);
  scene.load.image(HAND, handUrl);
}

interface Bird {
  pigeon: Pigeon;
  /** Lleva la posición que manda la lógica. */
  holder: Container;
  /** Dentro va el dibujo: aquí se mueven los adornos. */
  body: Container;
  art: Phaser.GameObjects.Image;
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
    const { side } = BOARD;
    const board = this.track(
      scene.add
        .nineslice(width / 2, height - 33, BOARD.key, undefined, (width - 16) * 2, 0, side, side)
        .setScale(0.5),
    );

    this.bread = this.container(flock.bread.x, height - 30);
    const loaf = this.image(BREAD).setOrigin(0.5, 1).setScale(ART_SCALE);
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

  private image(key: string): Phaser.GameObjects.Image {
    return this.track(this.scene.add.image(0, 0, key));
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
    const scale = pigeon.radius / ART_RADIUS;
    // La mensajera va hacia el lado contrario del que entra; las demás, hacia el pan.
    const facing = -pigeon.side;

    const holder = this.container(pigeon.x, pigeon.y).setVisible(false);
    const body = this.container(0, 0).setScale(scale * facing, scale);
    // Apoyada en las patas: al inclinarse, bascula sobre ellas. Las imágenes miran a la izquierda.
    const art = this.image(ART.stepOne.key).setOrigin(0.5, 1).setY(FEET_Y).setFlipX(true);
    show(art, pigeon.kind === 'fat' ? 'fat' : messenger ? 'messenger' : 'stepOne');
    body.add(art);

    const alert = this.graphics().setVisible(false);
    alert.fillStyle(COLORS.ink).fillRoundedRect(-9, -34, 18, 34, 8).fillCircle(0, 11, 10);
    alert.fillStyle(ALERT).fillRoundedRect(-5, -30, 10, 26, 5).fillCircle(0, 11, 6);
    alert.setPosition(0, -68 * scale);
    const daze = this.graphics().setVisible(false);
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      paintStar(daze, Math.cos(angle) * 34, Math.sin(angle) * 12, 13, 6, 5, 3);
    }
    daze.setPosition(20 * scale * facing, -52 * scale);

    holder.add([body, alert, daze]);
    this.flockLayer.add(holder);
    return { pigeon, holder, body, art, alert, daze, scale, seen: false, out: false };
  }

  /** Andares de paloma: contoneo y, antes de picar, la cabeza echada atrás. */
  private pose(bird: Bird, timeMs: number): void {
    const { pigeon, holder, art, alert, daze } = bird;
    const aiming = pigeon.state === 'aiming';
    const still = aiming || pigeon.dazed;
    const phase = timeMs / 75 + pigeon.id * 2;
    const step = Math.sin(phase) > 0;
    holder.setPosition(pigeon.x, pigeon.y - (still ? 0 : Math.abs(Math.sin(phase)) * 5));
    holder.x += aiming ? Math.sin(timeMs / 15) * 3 : 0;
    if (pigeon.kind === 'small') show(art, aiming ? 'aim' : step ? 'stepOne' : 'stepTwo');
    // Las que solo tienen una imagen echan atrás el cuerpo entero.
    const leanBack = aiming && pigeon.kind !== 'small' ? -0.22 : 0;
    art.rotation = still ? (pigeon.dazed ? 0.16 : leanBack) : Math.sin(phase) * 0.09;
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
    const { pigeon, holder, body, art, daze, scale } = bird;
    const { width, height } = this.area;
    bird.out = true;
    daze.setVisible(false);
    bird.alert.setVisible(false);
    this.scene.tweens.killTweensOf(body);
    // Gira sobre su centro, no sobre las patas.
    art.setRotation(0).setOrigin(0.5).setY(0);
    if (pigeon.kind === 'small') show(art, 'hit');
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
    bird.art.rotation = 0.35;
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
        this.word(es.espantar.pruu, x - 130, height - 225, 56, true);
      },
    });
  }

  private glutton(x: number, floor: number): Container {
    const glutton = this.container(x, floor);
    const art = this.image(GLUTTON).setOrigin(0.5, 1).setScale(ART_SCALE);
    // La cara del pan, que empuja desde dentro: es lo que cuenta qué ha pasado.
    const face = this.graphics();
    face.lineStyle(5, COLORS.ink);
    for (const side of [-1, 1]) {
      face.strokeCircle(side * 27 - 6, -98, 18);
      face.lineBetween(side * 12 - 6, -128, side * 44 - 6, -118);
    }
    face.strokeEllipse(-6, -58, 40, 28);
    glutton.add([art, face]);
    this.fx.add(glutton);
    return glutton;
  }

  /** A la mensajera no se le pega: la carta sale volando y acaba tachada. */
  private spoilLetter(bird: Bird): void {
    const { width, height } = this.area;
    bird.daze.setVisible(true);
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
    const hand = this.image(HAND)
      .setOrigin(0.5, PALM_Y)
      .setPosition(at.x, at.y - 45)
      .setScale(ART_SCALE * 1.15);
    this.fx.add(hand);
    this.tween({
      targets: hand,
      y: at.y,
      scale: ART_SCALE,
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
          ...SHOUT,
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

/** Cambia la imagen de una paloma sin que cambie su tamaño en el juego. */
function show(art: Phaser.GameObjects.Image, name: ArtName): void {
  const { key, width } = ART[name];
  if (art.texture.key !== key) art.setTexture(key);
  art.setScale(width / art.width);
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
