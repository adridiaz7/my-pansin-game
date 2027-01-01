import * as Phaser from 'phaser';
import bowlUrl from '../../../assets/sprites/infinito_pecera.webp';
import { COUNTER_TOP } from '../../config';
import type { Customer } from '../../core/shop';
import type { Actor } from '../shop/queueModel';
import { CLIENT_SPRITE } from '../client/clientArt';
import { BOWL_ART, BOWLS } from './fishbowl';
import { drawOrderBubble } from './orderBubbles';

const TAG = { width: 66, height: 54, dx: -56, y: 5, icon: 0.66 };
const BOWL = 'infinito_pecera';
/** El vaho: cubre la bola por dentro y se nota más donde está la boca. */
const FOG = { key: 'infinito_vaho', size: 250, easeMs: 240 };

/**
 * Lo que acompaña a cada uno de la cola: la pecera de astronauta y, si pide un bocata o es un esbirro, la marca
 * que lo dice de un vistazo. El atendido ya tiene su bocadillo.
 */
export class QueueTags {
  private readonly bowls = new Map<
    number,
    { glass: Phaser.GameObjects.Image; fog: Phaser.GameObjects.Image }
  >();
  private readonly tags = new Map<number, Phaser.GameObjects.Container>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly bowlDepth: number,
    private readonly tagDepth: number,
  ) {
    if (scene.textures.exists(FOG.key)) return;
    const { key, size } = FOG;
    const texture = scene.textures.createCanvas(key, size, size)!;
    const c = texture.context;
    const middle = size / 2;
    c.arc(middle, middle, middle - 7, 0, Math.PI * 2);
    c.clip();
    const mist = c.createRadialGradient(middle, middle * 1.25, 8, middle, middle, middle);
    mist.addColorStop(0, 'rgba(228,241,248,1)');
    mist.addColorStop(0.7, 'rgba(214,232,244,.84)');
    mist.addColorStop(1, 'rgba(200,222,238,.4)');
    c.fillStyle = mist;
    c.fillRect(0, 0, size, size);
    texture.refresh();
  }

  static load(scene: Phaser.Scene): void {
    scene.load.image(BOWL, bowlUrl);
  }

  update(
    actors: readonly Actor[],
    customers: ReadonlyMap<number, Customer>,
    hidden: boolean,
    /** Lo empañada que está la pecera de quien esté en esa `x`. */
    fogAt: (x: number) => number,
    dtMs: number,
  ): void {
    this.drawBowls(actors, fogAt, dtMs);
    const [attended] = customers.values();
    const wanted = new Map(
      actors.flatMap((actor) => {
        const customer = customers.get(actor.id);
        const special = customer?.product === 'bocata' || customer?.product === 'disparos';
        if (hidden || !customer || !special || customer === attended) return [];
        return [[actor.id, { x: actor.x, product: customer.product }] as const];
      }),
    );
    for (const [id, tag] of this.tags) {
      if (wanted.has(id)) continue;
      tag.destroy();
      this.tags.delete(id);
    }
    for (const [id, { x, product }] of wanted) {
      let tag = this.tags.get(id);
      if (!tag) {
        const back = this.scene.add.graphics();
        const { width, height } = TAG;
        const rect = { x: -width / 2, y: 0, width, height };
        drawOrderBubble(back, rect, { x: width / 2 + 8, y: height + 6 }, product);
        const icon = this.scene.add.image(0, height / 2, `producto_${product}`);
        icon.setScale(TAG.icon * Math.min(width / icon.width, height / icon.height));
        tag = this.scene.add.container(0, TAG.y, [back, icon]).setDepth(this.tagDepth);
        this.tags.set(id, tag);
      }
      tag.setX(x + TAG.dx);
    }
  }

  /** Cada uno con la suya a la medida de su cabeza; se mueve y se hunde con él. */
  private drawBowls(actors: readonly Actor[], fogAt: (x: number) => number, dtMs: number): void {
    const present = new Set(actors.map(({ id }) => id));
    for (const [id, bowl] of this.bowls) {
      if (present.has(id)) continue;
      bowl.glass.destroy();
      bowl.fog.destroy();
      this.bowls.delete(id);
    }
    for (const { id, type, x, swayX, drop } of actors) {
      const head = BOWLS[type];
      if (!head) continue;
      let bowl = this.bowls.get(id);
      if (!bowl) {
        const fog = this.scene.add.image(0, 0, FOG.key).setDepth(this.bowlDepth).setAlpha(0);
        const glass = this.scene.add.image(0, 0, BOWL).setDepth(this.bowlDepth);
        glass.setOrigin(BOWL_ART.x / glass.width, BOWL_ART.y / glass.height);
        // Las medidas de la cabeza son del dibujo del cliente, que va al doble.
        for (const part of [fog, glass]) part.setScale(head.radius / 2 / BOWL_ART.radius);
        bowl = { glass, fog };
        this.bowls.set(id, bowl);
      }
      const left = x - CLIENT_SPRITE.width / 2 + swayX;
      const top = COUNTER_TOP.normal - CLIENT_SPRITE.height * (1 - drop);
      const { glass, fog } = bowl;
      for (const part of [fog, glass]) part.setPosition(left + head.x / 2, top + head.y / 2);
      fog.setAlpha(fog.alpha + (fogAt(x) - fog.alpha) * (1 - Math.exp(-dtMs / FOG.easeMs)));
    }
  }
}
