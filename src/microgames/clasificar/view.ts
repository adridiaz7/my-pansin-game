import * as Phaser from 'phaser';
import { COLORS } from '../../config';
import {
  BASKET,
  BUN,
  CREAM,
  GOLD,
  INK,
  MUCK,
  RED,
  SICK,
  SOOT,
  TRASH,
  WHITE,
  paintArrow,
  paintBasket,
  paintBun,
  paintBurst,
  paintChain,
  paintHeart,
  paintLid,
  paintSign,
  paintToilet,
  paintTrash,
  type BinFace,
  type Face,
} from './art';
import { type Bin, type Bun, type SortEvent, type Sorting } from './logic';

/**
 * Coloca y anima "¡Clasifica!". Lee el estado de la lógica y lo pinta: aquí no se decide nada. Las
 * reacciones van con tweens porque, al resolverse, la escena deja de llamar a `update`.
 */

type Graphics = Phaser.GameObjects.Graphics;
type Container = Phaser.GameObjects.Container;
type Thrown = Extract<SortEvent, { type: 'thrown' }>;

/** Medio ciclo del parpadeo: 2,5 destellos por segundo, por debajo del límite de 3. */
const BLINK_MS = 200;
const FLIGHT_MS = 200;
const ENTER_MS = 140;
const QUEUE_SCALE = 0.42;
const SIGN_SCALE = 0.34;
const SIDE_X = 112;
const FLOOR_GAP = 14;
const TOILET_Y = 96;
const BURST = 88;

interface Loaf {
  bun: Bun;
  box: Container;
  /** Halo y humo, detrás y encima del bollo. */
  halo: Graphics;
  body: Graphics;
  smoke: Graphics;
  state: 'hidden' | 'queued' | 'current' | 'gone';
}

interface Spot {
  x: number;
  y: number;
}

export class SortingView {
  /** Dónde espera el bollo, desde la esquina de la zona. */
  readonly bunSpot: Spot;
  private readonly width: number;
  private readonly height: number;
  private readonly root: Container;
  private readonly belt: Graphics;
  private readonly basket: Graphics;
  private readonly basketBox: Container;
  private readonly trash: Graphics;
  private readonly trashBox: Container;
  private readonly lid: Graphics;
  private readonly toilet: Graphics | undefined;
  private readonly toiletBox: Container | undefined;
  private readonly chain: Graphics | undefined;
  private readonly hints: Container;
  private readonly fx: Container;
  private readonly loaves: Loaf[];
  private readonly objects = new Set<Phaser.GameObjects.GameObject>();
  private stored = 0;
  private soot = false;
  private over = false;

  constructor(
    private readonly scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    private readonly sorting: Sorting,
    private readonly playSound: (name: string) => void,
  ) {
    const { width, height } = area;
    this.width = width;
    this.height = height;
    this.bunSpot = { x: width / 2, y: Math.round(height * 0.62) };
    const floor = height - FLOOR_GAP;

    this.root = this.track(scene.add.container(area.x, area.y));
    this.belt = this.graphics();

    this.basket = this.graphics();
    const basketSign = this.sign({ id: -1, kind: 'good', look: 'plain' }, 0, -38);
    this.basketBox = this.container(SIDE_X, floor);
    this.basketBox.add([this.basket, ...basketSign]);
    paintBasket(this.basket, 'calm');

    this.trash = this.graphics();
    const trashSign = this.sign({ id: -1, kind: 'burnt', look: 'plain' }, 0, -38);
    this.lid = this.graphics().setPosition(TRASH.width / 2, -TRASH.height);
    this.trashBox = this.container(width - SIDE_X, floor);
    this.trashBox.add([this.trash, ...trashSign, this.lid]);
    paintTrash(this.trash, 'calm');
    paintLid(this.lid);

    this.root.add([this.belt, this.basketBox, this.trashBox]);
    if (sorting.hasToilet) {
      this.toilet = this.graphics();
      this.chain = this.graphics().setPosition(76, -66);
      paintChain(this.chain);
      this.toiletBox = this.container(width / 2, TOILET_Y);
      this.toiletBox.add([this.toilet, this.chain]);
      this.root.add(this.toiletBox);
    }

    this.hints = this.createHints();
    this.loaves = sorting.buns.map((bun) => this.createLoaf(bun));
    this.fx = this.container(0, 0);
    this.root.add([this.hints, ...this.loaves.map(({ box }) => box).reverse(), this.fx]);
  }

  draw(): void {
    const time = this.sorting.elapsedMs;
    const lit = Math.floor(time / BLINK_MS) % 2 === 0;
    this.drawBelt(time);
    const next = this.sorting.thrown;
    this.loaves.forEach((loaf, i) => {
      if (loaf.state === 'gone' || this.over) return;
      if (i === next && loaf.state !== 'current') this.bringIn(loaf);
      else if (i === next + 1 && loaf.state === 'hidden') {
        loaf.state = 'queued';
        loaf.box.setPosition(this.bunSpot.x, this.height - 30).setScale(QUEUE_SCALE);
        loaf.box.setVisible(true);
      }
      if (loaf.state !== 'hidden') this.animate(loaf, time, lit);
    });
    this.hints.setAlpha(next === 0 ? 0.65 + 0.35 * Math.sin(time / 120) : 0);
    if (this.toilet) {
      // La sirena del váter parpadea a la vez que el bollo que le toca.
      const calling = this.sorting.buns[next]?.kind === 'odd';
      paintToilet(this.toilet, calling && lit, this.soot);
    }
  }

  /** Se apoya el dedo: el bollo se encoge un poco, para que se note que está cogido. */
  grab(): void {
    const loaf = this.loaves[this.sorting.thrown];
    if (!loaf || loaf.state !== 'current') return;
    this.playSound('coger');
    this.tween({ targets: loaf.body, scaleX: 1.1, scaleY: 0.88, duration: 70, yoyo: true });
  }

  /** Un toque sin arrastrar: saltito y flechas. */
  hop(): void {
    const loaf = this.loaves[this.sorting.thrown];
    if (!loaf || loaf.state !== 'current') return;
    this.tween({ targets: loaf.body, y: -22, duration: 110, yoyo: true });
    // Las flechas vuelven un momento aunque ya se haya lanzado alguno.
    this.tween({ targets: this.hints, alpha: { from: 1, to: 0 }, delay: 350, duration: 150 });
  }

  throwBun({ bun, bin, correct }: Thrown): void {
    const loaf = this.loaves[bun.id]!;
    loaf.state = 'gone';
    this.hints.setAlpha(0);
    this.scene.tweens.killTweensOf([loaf.box, loaf.body]);
    loaf.halo.clear();
    loaf.smoke.clear();
    paintBun(loaf.body, bun.kind, bun.look, 'scream', true);
    loaf.body.setPosition(0, 0).setScale(1.12, 0.92);
    loaf.box.setPosition(this.bunSpot.x, this.bunSpot.y).setScale(1);
    this.fx.add(loaf.box);
    this.playSound('aire');
    if (!correct) {
      this.over = true;
      this.playSound('error');
    }

    const mouth = this.mouth(bin);
    this.tween({ targets: loaf.box, x: mouth.x, duration: FLIGHT_MS, ease: 'Sine.easeOut' });
    this.tween({
      targets: loaf.box,
      y: mouth.y,
      scale: 0.62,
      angle: bin === 'left' ? -360 : 360,
      duration: FLIGHT_MS,
      ease: 'Sine.easeIn',
      onComplete: () => this.land(loaf, bin, correct),
    });
    if (bin === 'right') this.openLid(FLIGHT_MS + 120);
  }

  /** Se acaba: o todos en su sitio, o se ha agotado el tiempo. */
  finish(success: boolean): void {
    this.hints.setAlpha(0);
    // Un lanzamiento equivocado ya tiene su propia reacción.
    if (this.over) return;
    this.over = true;
    if (success) {
      this.playSound('suspiro');
      paintBasket(this.basket, 'happy');
      paintTrash(this.trash, 'happy');
      for (const box of [this.basketBox, this.trashBox])
        this.tween({ targets: box, y: box.y - 18, duration: 130, yoyo: true, repeat: 2 });
      this.hearts(SIDE_X, this.height - BASKET.height - 40);
      this.hearts(this.width - SIDE_X, this.height - TRASH.height - 40);
      return;
    }
    // Sin tiempo: el bollo que quedaba se harta y revienta.
    const loaf = this.loaves[this.sorting.thrown];
    if (!loaf) return;
    this.playSound('error');
    loaf.halo.clear();
    paintBun(loaf.body, 'burnt', 'plain', 'scream');
    loaf.box.setPosition(this.bunSpot.x, this.bunSpot.y).setScale(1).setVisible(true);
    this.burst(this.bunSpot.x, this.bunSpot.y);
    this.fx.add(loaf.box);
    this.tween({
      targets: loaf.box,
      angle: { from: -9, to: 9 },
      duration: 60,
      yoyo: true,
      repeat: 4,
    });
  }

  destroy(): void {
    for (const object of this.objects) {
      this.scene.tweens.killTweensOf(object);
      object.destroy();
    }
    this.objects.clear();
  }

  private mouth(bin: Bin): Spot {
    if (bin === 'left') return { x: SIDE_X, y: this.height - FLOOR_GAP - BASKET.height };
    if (bin === 'right')
      return { x: this.width - SIDE_X, y: this.height - FLOOR_GAP - TRASH.height };
    return { x: this.width / 2, y: TOILET_Y - 8 };
  }

  private land(loaf: Loaf, bin: Bin, correct: boolean): void {
    if (correct) {
      if (bin === 'left') this.store(loaf);
      else if (bin === 'right') this.burp(loaf);
      else this.flush(loaf);
      return;
    }
    // El que parpadea revienta donde caiga.
    if (loaf.bun.kind === 'odd') this.blowUp(loaf, bin);
    else if (bin === 'up') this.overflow(loaf);
    else this.spitBack(loaf, bin);
  }

  /** El bueno se queda asomado en el cesto, feliz. */
  private store(loaf: Loaf): void {
    this.playSound('encajar');
    const slot = this.stored++;
    const { body, box } = loaf;
    paintBun(body, 'good', loaf.bun.look);
    body.setScale(1);
    this.basketBox.addAt(box, 0);
    box.setPosition(((slot % 3) - 1) * 46, -BASKET.height - 4 - Math.floor(slot / 3) * 12);
    box.setScale(0.5).setAngle(((slot % 3) - 1) * 12);
    this.squash(this.basketBox);
    this.hearts(SIDE_X, this.height - BASKET.height - 50);
  }

  /** La basura se lo zampa y eructa. */
  private burp(loaf: Loaf): void {
    this.playSound('chof');
    loaf.box.setVisible(false);
    paintTrash(this.trash, 'burp');
    this.squash(this.trashBox);
    const x = this.width - SIDE_X;
    const y = this.height - FLOOR_GAP - TRASH.height;
    for (let i = 0; i < 3; i++) {
      const cloud = this.graphics().setPosition(x, y + 30);
      const puffs = [
        [0, 0, 26],
        [22, -10, 19],
        [-22, -8, 17],
      ] as const;
      // Primero el contorno de todas y luego el relleno: queda una sola silueta.
      cloud.lineStyle(8, COLORS.ink);
      for (const [dx, dy, radius] of puffs) cloud.strokeCircle(dx, dy, radius);
      cloud.fillStyle(SICK);
      for (const [dx, dy, radius] of puffs) cloud.fillCircle(dx, dy, radius);
      cloud.setScale(0.3);
      this.fx.add(cloud);
      this.tween({
        targets: cloud,
        x: x - 24 - i * 44,
        y: y - 50 - i * 14,
        scale: 1.3 - i * 0.25,
        delay: i * 90,
        duration: 260,
        ease: 'Back.easeOut',
        onComplete: () => this.tween({ targets: cloud, alpha: 0, delay: 260, duration: 260 }),
      });
    }
  }

  /** Al váter: se hunde, explota y alguien tira de la cadena. */
  private flush(loaf: Loaf): void {
    this.playSound('plaf');
    this.tween({
      targets: loaf.box,
      scale: 0.1,
      y: TOILET_Y + 4,
      duration: 90,
      onComplete: () => {
        loaf.box.setVisible(false);
        this.soot = true;
        if (this.toilet) paintToilet(this.toilet, false, true);
        this.burst(this.width / 2, TOILET_Y);
        this.drops(this.width / 2, TOILET_Y, 0x7c9cb0);
        this.tween({ targets: this.chain, y: -44, duration: 130, delay: 120, yoyo: true });
        this.tween({
          targets: this.toiletBox,
          angle: { from: -6, to: 6 },
          duration: 55,
          yoyo: true,
          repeat: 4,
          onComplete: () => this.toiletBox?.setAngle(0),
        });
      },
    });
  }

  /** Asco: lo escupe de vuelta, chafado. */
  private spitBack(loaf: Loaf, bin: Bin): void {
    const basket = bin === 'left';
    const face: BinFace = 'sick';
    if (basket) paintBasket(this.basket, face);
    else paintTrash(this.trash, face);
    const binBox = basket ? this.basketBox : this.trashBox;
    this.tween({
      targets: binBox,
      angle: { from: -8, to: 8 },
      duration: 60,
      yoyo: true,
      repeat: 3,
      onComplete: () => binBox.setAngle(0),
    });
    const crying: Face = loaf.bun.kind === 'good' ? 'cry' : 'scream';
    paintBun(loaf.body, loaf.bun.kind, loaf.bun.look, crying);
    loaf.body.setScale(1);
    this.drops(loaf.box.x, loaf.box.y, SICK);
    this.tween({
      targets: loaf.box,
      x: this.bunSpot.x,
      y: this.bunSpot.y + 10,
      scaleX: 1.2,
      scaleY: 0.85,
      angle: 0,
      delay: 120,
      duration: 260,
      ease: 'Back.easeIn',
    });
  }

  /** Lo que no era para el váter lo atasca. */
  private overflow(loaf: Loaf): void {
    // Asomado por delante de la taza: más arriba lo taparía el rótulo del resultado.
    loaf.box.setPosition(this.width / 2, TOILET_Y + 18).setScale(0.7);
    paintBun(loaf.body, loaf.bun.kind, loaf.bun.look, loaf.bun.kind === 'good' ? 'cry' : 'scream');
    const flood = this.graphics().setPosition(this.width / 2, TOILET_Y);
    flood.fillStyle(MUCK).fillEllipse(0, 0, 150, 34);
    for (const [x, length] of [
      [-64, 74],
      [-30, 104],
      [34, 90],
      [66, 60],
    ] as const)
      flood.fillRoundedRect(x - 10, 0, 20, length, 10);
    flood.lineStyle(INK, COLORS.ink).strokeEllipse(0, 0, 150, 34);
    flood.setScale(1, 0.15);
    this.fx.addAt(flood, 0);
    this.tween({ targets: flood, scaleY: 1, duration: 380, ease: 'Quad.easeIn' });
    this.tween({ targets: loaf.box, y: TOILET_Y + 6, duration: 140, yoyo: true, repeat: 1 });
  }

  private blowUp(loaf: Loaf, bin: Bin): void {
    loaf.box.setVisible(false);
    const { x, y } = this.mouth(bin);
    if (bin === 'left') paintBasket(this.basket, 'sick');
    if (bin === 'right') paintTrash(this.trash, 'sick');
    const box = bin === 'left' ? this.basketBox : this.trashBox;
    // Tiznado: unas manchas por encima del cubo que se lo ha tragado.
    const stain = this.graphics();
    stain.fillStyle(SOOT, 0.85).fillCircle(-40, -80, 22).fillCircle(34, -50, 28);
    stain.fillCircle(-18, -26, 16).fillCircle(44, -96, 14);
    box.add(stain);
    this.playSound('plaf');
    this.burst(x, y);
    this.drops(x, y, SOOT);
  }

  private burst(x: number, y: number): void {
    // El rebote de `Back.easeOut` la agranda un 10 %, y hay que sumar el trazo.
    const reach = BURST * 1.22;
    const g = this.graphics().setPosition(
      Phaser.Math.Clamp(x, reach, this.width - reach),
      Phaser.Math.Clamp(y, reach, this.height - reach),
    );
    paintBurst(g, BURST);
    g.setScale(0.2);
    this.fx.add(g);
    this.tween({
      targets: g,
      scale: 1,
      angle: 14,
      duration: 180,
      ease: 'Back.easeOut',
      onComplete: () => this.tween({ targets: g, alpha: 0, delay: 260, duration: 240 }),
    });
  }

  private drops(x: number, y: number, color: number): void {
    for (let i = 0; i < 6; i++) {
      const drop = this.graphics().setPosition(x, y);
      drop.fillStyle(color).fillCircle(0, 0, 9);
      drop.lineStyle(3, COLORS.ink).strokeCircle(0, 0, 9);
      this.fx.add(drop);
      const side = i - 2.5;
      this.tween({
        targets: drop,
        x: Phaser.Math.Clamp(x + side * 36, 14, this.width - 14),
        y: Math.max(14, y - 76 + Math.abs(side) * 18),
        alpha: 0,
        duration: 420,
        ease: 'Quad.easeOut',
      });
    }
  }

  private hearts(x: number, y: number): void {
    for (const [dx, delay] of [
      [-28, 0],
      [26, 80],
    ] as const) {
      const heart = this.graphics().setPosition(x + dx, y);
      paintHeart(heart);
      this.fx.add(heart);
      this.tween({ targets: heart, y: y - 44, alpha: 0, delay, duration: 520 });
    }
  }

  private openLid(forMs: number): void {
    this.tween({
      targets: this.lid,
      angle: 62,
      duration: 90,
      hold: forMs,
      yoyo: true,
      ease: 'Back.easeOut',
    });
  }

  private squash(box: Container): void {
    this.tween({ targets: box, scaleX: 1.08, scaleY: 0.9, duration: 80, yoyo: true });
  }

  /** El bollo sube por la cinta al centro. */
  private bringIn(loaf: Loaf): void {
    const queued = loaf.state === 'queued';
    loaf.state = 'current';
    loaf.box.setVisible(true);
    // El primero ya está en su sitio al empezar.
    if (!queued) {
      loaf.box.setPosition(this.bunSpot.x, this.bunSpot.y).setScale(1);
      return;
    }
    this.tween({
      targets: loaf.box,
      y: this.bunSpot.y,
      scale: 1,
      duration: ENTER_MS,
      ease: 'Back.easeOut',
    });
  }

  private animate(loaf: Loaf, time: number, lit: boolean): void {
    const { bun, body, halo, smoke, state } = loaf;
    halo.clear();
    smoke.clear();
    if (bun.kind === 'odd') {
      paintBun(body, 'odd', 'plain', 'calm', lit);
      if (state === 'current') {
        const pulse = (Math.sin((time / BLINK_MS) * Math.PI) + 1) / 2;
        halo.lineStyle(8, lit ? GOLD : RED, 0.9).strokeCircle(0, -6, 78 + pulse * 10);
      }
    }
    if (bun.kind === 'burnt') {
      for (let i = 0; i < 3; i++) {
        const rise = (time / 700 + i / 3) % 1;
        smoke.fillStyle(SOOT, 0.8 * (1 - rise));
        smoke.fillCircle((i - 1) * 34 + Math.sin(rise * 6) * 6, -BUN.ry - rise * 36, 7 + rise * 9);
      }
    }
  }

  private createLoaf(bun: Bun): Loaf {
    const halo = this.graphics();
    const body = paintBun(this.graphics(), bun.kind, bun.look);
    const smoke = this.graphics();
    const box = this.container(0, 0).setVisible(false);
    box.add([halo, body, smoke]);
    return { bun, box, halo, body, smoke, state: 'hidden' };
  }

  /** La etiqueta de un cubo: su bollo en pequeño sobre un cartel. */
  private sign(bun: Bun, x: number, y: number): Graphics[] {
    const plate = this.graphics().setPosition(x, y);
    paintSign(plate, 76);
    const icon = paintBun(this.graphics(), bun.kind, bun.look).setPosition(x, y);
    return [plate, icon.setScale(SIGN_SCALE)];
  }

  private createHints(): Container {
    const hints = this.container(0, 0);
    const { x, y } = this.bunSpot;
    const arrows: [number, number, number][] = [
      [x - 150, y, 180],
      [x + 150, y, 0],
    ];
    if (this.sorting.hasToilet) arrows.push([x + 118, y - 88, -122]);
    for (const [ax, ay, angle] of arrows) {
      const arrow = this.graphics().setPosition(ax, ay).setAngle(angle);
      paintArrow(arrow);
      hints.add(arrow);
    }
    return hints;
  }

  private drawBelt(time: number): void {
    const { x, y } = this.bunSpot;
    const top = y + 20;
    const bottom = this.height - 8;
    const g = this.belt.clear();
    g.fillStyle(SOOT).fillRoundedRect(x - 92, top, 184, bottom - top, 16);
    g.lineStyle(4, COLORS.ink);
    for (let line = bottom - 16 - ((time / 25) % 28); line > top + 10; line -= 28)
      g.lineBetween(x - 80, line, x + 80, line);
    g.lineStyle(INK, COLORS.ink).strokeRoundedRect(x - 92, top, 184, bottom - top, 16);
    g.fillStyle(CREAM, 0.35).fillEllipse(x, y + BUN.ry - 2, 130, 20);
    g.fillStyle(WHITE, 0.2).fillRect(x - 86, top + 8, 6, bottom - top - 16);
  }

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): void {
    this.scene.tweens.add(config);
  }

  private track<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.objects.add(object);
    return object;
  }

  private graphics(): Graphics {
    return this.track(this.scene.add.graphics());
  }

  private container(x: number, y: number): Container {
    return this.track(this.scene.add.container(x, y));
  }
}
