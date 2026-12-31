import type * as Phaser from 'phaser';
import { COLORS, COUNTER_TOP, INFINITE, RENDER_SCALE } from '../../../config';
import type { CardPlay } from '../../../core/infinite/run';
import type { Customer } from '../../../core/shop';
import { es } from '../../../i18n/es';
import type { Actor } from '../../shop/queueModel';
import { bake } from '../art';
import { BOWL } from '../toiletTimeline';
import { BROWN } from '../toiletArt';
import { ease, mix, within } from './brush';
import { FACES, type Face } from './faces';
import {
  burnt,
  BUTT,
  butt,
  crack,
  DISASTER,
  drool,
  EYE,
  FISH,
  fish,
  foot,
  GULP,
  handprint,
  mouth,
  NOSE,
  nose,
  slap,
  SLAP,
  sneeze,
  SNEEZE,
  sock,
  SOCK,
  splat,
  stare,
  swallowed,
  tail,
  tongue,
} from './limbs';
import { Sheet } from './Sheet';

/** Medidas del archivo de un cliente: en ellas se dibuja todo. */
const SPRITE = { width: 264, height: 216 };
const UNIT = 1 / RENDER_SCALE;
const BOX = { width: 520, height: 310, originX: 260, originY: 262 };
const PLUMBER = { box: { width: 260, height: 380, originX: 160, originY: 230 }, scale: 0.52 };
const CRACK = { key: 'carta_grieta', width: 156, height: 60 };
const BURNT = { key: 'carta_quemado', width: 68, height: 68 };
/** La nariz llega un poco después del fallo; el resto del bollo se va antes de que se aburra nadie. */
const NOSE_LATE_S = 0.1;
const DISASTER_S = 1.15;
/** Lo del fallo va hacia la izquierda, para que no lo tape el bocadillo del pedido. */
const FAIL_DX = -32;
const SPLASH_FLIGHT_S = 0.32;

/** Lo que le está pasando a un cliente; los tiempos, en segundos desde que empezó cada cosa. */
interface Marks {
  print?: boolean;
  drool?: boolean;
  sock?: boolean;
  slapS?: number;
  gulpS?: number;
  spitS?: number;
  sneezeS?: number;
  eyeS?: number;
  footS?: number;
  noseS?: number;
  buttS?: number;
  failS?: number;
  splatS?: number;
  splatTotalS?: number;
}
const CLOCKS = [
  'slapS',
  'gulpS',
  'spitS',
  'sneezeS',
  'eyeS',
  'footS',
  'noseS',
  'buttS',
  'failS',
  'splatS',
] as const satisfies readonly (keyof Marks)[];

export type FxActor = Actor & { rise: number };

export interface CardFxHooks {
  shout(text: string, x: number): void;
  sound(id: string, delayMs?: number): void;
  /** El fontanero ya lo tiene. */
  fished(): void;
}

export interface CardFxDepth {
  /** Entre los clientes y el mostrador. */
  client: number;
  /** Encima del mostrador. */
  counter: number;
  column: number;
}

/**
 * Enseña las cartas actuando en la cola: los trozos del ente que salen por una grieta y lo que dejan en los clientes.
 * Las reglas ya han decidido qué pasa; aquí solo se ve.
 */
export class CardFx {
  private readonly marks = new Map<number, Marks>();
  private readonly limbs = new Map<number, Sheet>();
  private readonly stains = new Map<number, { sheet: Sheet; drawn: string }>();
  private readonly cracks: Phaser.GameObjects.Image[] = [];
  private usedCracks = 0;
  private readonly drops: Phaser.GameObjects.Graphics;
  private plumber: { sheet: Sheet; s: number } | undefined;
  private thrown: { image: Phaser.GameObjects.Image; from: number; to: number; s: number }[] = [];
  private launches: { from: number; to: number; s: number }[] = [];
  private frozenS = 0;
  private splashed = true;
  private nowS = 0;
  private sheets = 0;
  private xs = new Map<number, number>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: CardFxDepth,
    private readonly hooks: CardFxHooks,
  ) {
    bake(scene, CRACK.key, CRACK, 1, (c) => crack(c, CRACK.width / 2, CRACK.height / 2, 1));
    bake(scene, BURNT.key, BURNT, 1, (c) => burnt(c, BURNT.width / 2, BURNT.height / 2 + 4));
    this.drops = scene.add.graphics().setDepth(depth.column + 4);
  }

  /** Una carta acaba de actuar. */
  play({ card, customerId, targetId }: CardPlay): void {
    if (card === 'fontanero') {
      this.plumber?.sheet.destroy();
      const { box, scale } = PLUMBER;
      const sheet = new Sheet(this.scene, 'lienzo_fontanero', box, this.depth.column + 5, scale);
      sheet.image.setPosition(BOWL.x, BOWL.y - 8).setVisible(true);
      this.plumber = { sheet, s: 0 };
      return;
    }
    if (card === 'salpicadura') {
      this.frozenS = INFINITE.cards.salpicadura.ms / 1_000;
      this.splashed = false;
      return;
    }
    if (customerId === undefined) return;
    const marks = this.of(customerId);
    switch (card) {
      case 'mano':
        marks.slapS = 0;
        break;
      case 'buche':
        marks.gulpS = 0;
        this.shout(customerId, es.infinite.fx.gulp);
        this.hooks.sound('intro.plof', 250);
        break;
      case 'estornudo':
        marks.sneezeS = 0;
        break;
      case 'ojo':
        // Se asoma cuando el cliente ya está en su sitio.
        marks.eyeS = -1;
        break;
      case 'calcetin':
        marks.footS = 0;
        marks.sock = true;
        break;
      case 'arte':
        marks.noseS = -NOSE_LATE_S;
        break;
      case 'llevar':
        marks.buttS = -BUTT.starts;
        if (targetId !== undefined) {
          this.launches.push({ from: customerId, to: targetId, s: -(BUTT.starts + BUTT.hits) });
        }
        break;
    }
  }

  /** Ha fallado: se queda el bollo quemado delante. */
  failed(customerId: number): void {
    this.of(customerId).failS = 0;
  }

  /** El harto ya ha caído: si llevaba salpicadura, le llega a toda la cola. */
  landed(): void {
    if (this.splashed || this.frozenS <= 0) return;
    this.splashed = true;
    let i = 0;
    for (const [id] of this.xs) {
      const marks = this.of(id);
      marks.splatS = -SPLASH_FLIGHT_S - 0.03 * i++;
      marks.splatTotalS = Math.max(0.6, this.frozenS + marks.splatS);
    }
    this.hooks.shout(es.infinite.fx.splash, 640);
    this.hooks.sound('intro.pedo');
  }

  /** Cuánto se hunde y se menea por culpa de una carta. */
  pose(id: number): { sink: number; swayX: number } {
    const marks = this.marks.get(id);
    if (!marks) return { sink: 0, swayX: 0 };
    const { gulpS, spitS, eyeS, slapS, splatS, sneezeS } = marks;
    let sink = 0;
    let swayX = 0;
    if (gulpS !== undefined) sink = swallowed(gulpS) * 1.1;
    else if (spitS !== undefined && spitS < 0.5) {
      sink = 1 - ease(spitS, 0, 0.12);
      if (spitS >= 0.12) sink = -0.12 * Math.sin(((spitS - 0.12) / 0.38) * Math.PI);
    }
    if (eyeS !== undefined && eyeS > 0.18 && eyeS < 0.95) swayX = -3 + Math.sin(this.nowS * 55);
    if (slapS !== undefined && slapS > SLAP.hit && slapS < 0.6) {
      swayX = -5 * Math.sin((slapS - SLAP.hit) * 26);
    }
    if (splatS !== undefined && splatS > 0 && splatS < 0.3) swayX = Math.sin(this.nowS * 70) * 2;
    if (sneezeS !== undefined && sneezeS < SNEEZE.at) swayX = Math.sin(this.nowS * 60) * 1.5;
    return { sink, swayX };
  }

  /** Está dentro de la boca: no se dibuja. */
  hides(id: number): boolean {
    return (this.marks.get(id)?.gulpS ?? 0) >= GULP.gone;
  }

  /** Cambia la tienda: se va todo con ella. */
  clear(): void {
    for (const id of [...this.marks.keys()]) this.forget(id);
    for (const { image } of this.thrown.splice(0)) image.destroy();
    this.launches = [];
    this.plumber?.sheet.destroy();
    this.plumber = undefined;
    this.frozenS = 0;
    this.splashed = true;
    this.xs.clear();
    this.drops.clear();
    for (const image of this.cracks) image.setVisible(false);
  }

  update(
    dtMs: number,
    actors: readonly FxActor[],
    customers: ReadonlyMap<number, Customer>,
    arrived: (id: number) => boolean,
  ): void {
    const dt = dtMs / 1_000;
    this.nowS += dt;
    this.frozenS = Math.max(0, this.frozenS - dt);
    this.usedCracks = 0;
    this.xs = new Map(actors.map(({ id, x }) => [id, x]));
    this.drops.clear();
    for (const id of [...this.marks.keys()]) if (!this.xs.has(id)) this.forget(id);

    for (const actor of actors) {
      const marks = this.marks.get(actor.id);
      if (!marks) continue;
      this.tick(actor, marks, dt, customers.get(actor.id), arrived(actor.id));
      this.drawLimbs(actor, marks);
      this.drawStains(actor, marks);
    }
    this.tickPlumber(dt);
    this.tickThrown(dt);
    this.cracks.forEach((image, i) => image.setVisible(i < this.usedCracks));
  }

  destroy(): void {
    this.clear();
    this.drops.destroy();
    for (const image of this.cracks.splice(0)) image.destroy();
  }

  private of(id: number): Marks {
    let marks = this.marks.get(id);
    if (!marks) this.marks.set(id, (marks = {}));
    return marks;
  }

  private forget(id: number): void {
    this.marks.delete(id);
    this.limbs.get(id)?.destroy();
    this.limbs.delete(id);
    this.stains.get(id)?.sheet.destroy();
    this.stains.delete(id);
  }

  private shout(id: number, text: string): void {
    const x = this.xs.get(id);
    if (x !== undefined) this.hooks.shout(text, x);
  }

  /** Avanza sus relojes y suelta lo que toca en cada momento. */
  private tick(
    { id }: FxActor,
    marks: Marks,
    dt: number,
    customer: Customer | undefined,
    arrived: boolean,
  ): void {
    const { hooks } = this;
    const before = { ...marks };
    for (const clock of CLOCKS) if (marks[clock] !== undefined) marks[clock] += dt;
    const passes = (clock: (typeof CLOCKS)[number], at: number) =>
      before[clock] !== undefined && before[clock] < at && marks[clock]! >= at;

    if (marks.eyeS !== undefined && before.eyeS! < 0) marks.eyeS = arrived ? 0 : -1;
    if (passes('slapS', SLAP.hit)) {
      marks.print = true;
      hooks.sound('masa');
    }
    if (passes('footS', SOCK.on)) hooks.sound('masa');
    if (passes('sneezeS', SNEEZE.at)) {
      this.shout(id, es.infinite.fx.sneeze);
      hooks.sound('aire');
    }
    // Si además sale volando, lo que se grita es eso.
    if (passes('noseS', NOSE.pays) && marks.buttS === undefined) this.shout(id, es.infinite.fx.art);
    // Las reglas mandan: sale cuando lo sueltan.
    if (marks.gulpS !== undefined && !customer?.held && marks.gulpS > GULP.gone) {
      delete marks.gulpS;
      marks.spitS = 0;
      marks.drool = true;
      this.shout(id, es.infinite.fx.spit);
      hooks.sound('aire');
    }
    const ends: [(typeof CLOCKS)[number], number][] = [
      ['slapS', SLAP.end],
      ['spitS', 0.5],
      ['sneezeS', SNEEZE.end],
      ['eyeS', EYE.end],
      ['footS', SOCK.end],
      ['noseS', NOSE.end],
      ['buttS', BUTT.end],
      ['failS', DISASTER_S],
      ['splatS', marks.splatTotalS ?? 0],
    ];
    for (const [clock, end] of ends) if ((marks[clock] ?? 0) > end) delete marks[clock];
  }

  /** Su cara, donde está ahora mismo. */
  private faceOf({ type, drop }: FxActor): Face {
    const { x, y, eyes, radius } = FACES[type];
    const lift = drop * SPRITE.height - SPRITE.height;
    return { x: x - SPRITE.width / 2, y: y + lift, eyes: eyes + lift, radius };
  }

  private drawLimbs(actor: FxActor, marks: Marks): void {
    const { slapS, gulpS, spitS, sneezeS, eyeS, footS, noseS, buttS, failS } = marks;
    const busy = [slapS, gulpS, spitS, sneezeS, eyeS, footS, noseS, buttS, failS];
    let sheet = this.limbs.get(actor.id);
    if (busy.every((clock) => clock === undefined || clock < 0)) {
      sheet?.image.setVisible(false);
      return;
    }
    if (!sheet) this.limbs.set(actor.id, (sheet = this.sheet(this.depth.client + 1)));
    sheet.image.setPosition(actor.x, COUNTER_TOP.normal).setVisible(true);
    const face = this.faceOf(actor);
    const now = this.nowS;
    const open = (
      from: number,
      to: number,
      clock: number | undefined,
      dx: number,
      flat = false,
    ) => {
      if (clock === undefined || clock < from || clock > to) return;
      const size = ease(clock, from, from + 0.08) * (1 - ease(clock, to - 0.12, to));
      this.crackAt(actor.x + dx * UNIT, size * (flat ? 1.6 : 1), flat);
    };
    open(0, SLAP.end, slapS, 112);
    open(0, GULP.gone, gulpS, -116);
    open(GULP.gone * 0.6, Infinity, gulpS, 0, true);
    open(-0.1, 0.4, spitS, 0, true);
    open(0, SNEEZE.at + 0.25, sneezeS, 118);
    open(0, EYE.end, eyeS, 120);
    open(0, SOCK.end, footS, -122);
    open(0, NOSE.end, noseS, 136 + FAIL_DX);
    open(0, BUTT.end, buttS, -10 + FAIL_DX, true);

    sheet.paint((c) => {
      if (footS !== undefined) foot(c, face, footS);
      within(c, () => {
        c.translate(FAIL_DX, 0);
        if (buttS !== undefined) butt(c, buttS, now);
        if (failS !== undefined) this.disaster(c, marks);
        if (noseS !== undefined) nose(c, noseS, now);
      });
      if (slapS !== undefined) slap(c, face, slapS, now);
      if (eyeS !== undefined && eyeS >= 0) stare(c, face, eyeS, now);
      if (sneezeS !== undefined) {
        if (sneezeS < SNEEZE.at + 0.2) tail(c, face, sneezeS, now);
        sneeze(c, face, sneezeS - SNEEZE.at, now);
      }
      if (gulpS !== undefined) {
        if (gulpS < GULP.gone) tongue(c, face, gulpS, now, actor.drop * SPRITE.height);
        mouth(c, ease(gulpS, GULP.gone, GULP.gone + 0.18), 0, now);
      }
      if (spitS !== undefined && spitS < GULP.spitS) {
        const out = 1 - ease(spitS, 0.12, GULP.spitS);
        mouth(c, out, 1 - ease(spitS, 0.05, 0.3), now);
      }
    });
  }

  /** El bollo quemado, hasta que se lo lleva la nariz, sale volando o se cae solo. */
  private disaster(c: Parameters<typeof burnt>[0], { failS = 0, noseS, buttS }: Marks): void {
    let { x, y } = DISASTER;
    let size = ease(failS, 0, 0.12);
    let turn = 0;
    if (buttS !== undefined) {
      if (buttS >= BUTT.hits) return;
    } else if (noseS !== undefined) {
      const sucked = ease(noseS, 0.68, 0.82);
      x = mix(x, 104, sucked);
      y = mix(y, -40, sucked);
      size *= 1 - sucked;
      turn = sucked * 4;
    } else if (failS > 0.9) size *= 1 - ease(failS, 0.9, DISASTER_S);
    if (size > 0.01) burnt(c, x, y, size, turn);
  }

  /** Lo que se le queda encima. Solo se repinta cuando cambia. */
  private drawStains(actor: FxActor, marks: Marks): void {
    const { print, drool: wet, sock: worn, footS, splatS, splatTotalS = 0 } = marks;
    const socked = worn === true && (footS === undefined || footS >= SOCK.on);
    const splatted = splatS !== undefined && splatS >= 0;
    let stain = this.stains.get(actor.id);
    if ((!print && !wet && !socked && !splatted) || this.hides(actor.id)) {
      stain?.sheet.image.setVisible(false);
      if (splatS !== undefined && splatS < 0) this.drawDrop(actor, splatS);
      return;
    }
    if (!stain) {
      stain = { sheet: this.sheet(this.depth.client), drawn: '' };
      this.stains.set(actor.id, stain);
    }
    const { sheet } = stain;
    sheet.image
      .setPosition(actor.x + actor.swayX, COUNTER_TOP.normal + actor.drop * SPRITE.height * UNIT)
      .setVisible(true);
    const drawn = [print, wet, socked, splatted ? Math.round(splatS * 24) : ''].join();
    if (drawn === stain.drawn) return;
    stain.drawn = drawn;
    const face = this.faceOf({ ...actor, drop: 0 });
    sheet.paint((c) => {
      if (socked) sock(c, face.x, face.y + face.radius * 0.92, face.radius);
      if (print) handprint(c, face);
      if (wet) drool(c, face);
      if (splatted) splat(c, face, splatS, splatTotalS, this.nowS);
    });
  }

  /** Una gota de la salpicadura, de la taza a su cara. */
  private drawDrop(actor: FxActor, splatS: number): void {
    const share = 1 + splatS / SPLASH_FLIGHT_S;
    if (share <= 0) return;
    const x = mix(BOWL.x, actor.x, share);
    const y = mix(BOWL.y - 30, 66, share) - Math.sin(share * Math.PI) * 40;
    this.drops.fillStyle(COLORS.ink).fillCircle(x, y, 12).fillStyle(BROWN).fillCircle(x, y, 9);
  }

  private tickPlumber(dt: number): void {
    const { plumber } = this;
    if (!plumber) return;
    const before = plumber.s;
    plumber.s += dt;
    if (before < FISH.grabs && plumber.s >= FISH.grabs) {
      this.hooks.fished();
      this.hooks.sound('intro.plof');
    }
    if (plumber.s > FISH.end) {
      plumber.sheet.destroy();
      this.plumber = undefined;
      return;
    }
    plumber.sheet.paint((c) => fish(c, plumber.s, this.nowS));
  }

  /** El bollo que sale de un culazo hacia la boca del más desesperado. */
  private tickThrown(dt: number): void {
    const flightS = INFINITE.cards.llevar.afterMs / 1_000 - BUTT.starts - BUTT.hits;
    for (const launch of [...this.launches]) {
      launch.s += dt;
      if (launch.s < 0) continue;
      this.launches.splice(this.launches.indexOf(launch), 1);
      const image = this.scene.add
        .image(0, 0, BURNT.key)
        .setScale(UNIT)
        .setDepth(this.depth.counter + 5);
      this.thrown.push({ ...launch, image });
      this.shout(launch.from, es.infinite.fx.butt);
      this.hooks.sound('intro.pedo');
    }
    for (const one of [...this.thrown]) {
      one.s += dt;
      const share = Math.min(1, one.s / flightS);
      const from = (this.xs.get(one.from) ?? 160) + (DISASTER.x + FAIL_DX) * UNIT;
      const to = this.xs.get(one.to);
      if (share >= 1 || to === undefined) {
        one.image.destroy();
        this.thrown.splice(this.thrown.indexOf(one), 1);
        this.shout(one.to, es.infinite.fx.yum);
        continue;
      }
      one.image
        .setPosition(mix(from, to, share), mix(110, 70, share) - Math.sin(share * Math.PI) * 45)
        .setRotation(share * 14);
    }
  }

  private crackAt(x: number, size: number, flat: boolean): void {
    let image = this.cracks[this.usedCracks];
    if (!image) {
      image = this.scene.add.image(0, 0, CRACK.key).setDepth(this.depth.counter + 1);
      this.cracks.push(image);
    }
    this.usedCracks++;
    image
      .setPosition(x, COUNTER_TOP.normal + 4)
      .setScale(size * UNIT, Math.min(1, size) * UNIT * (flat ? 0.6 : 1));
  }

  private sheet(depth: number): Sheet {
    return new Sheet(this.scene, `lienzo_carta_${this.sheets++}`, BOX, depth, UNIT);
  }
}
