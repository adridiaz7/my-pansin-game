import type * as Phaser from 'phaser';
import { COLORS } from '../../config';
import { es } from '../../i18n/es';
import { SHOUT } from '../../ui/fonts';
import { addText } from '../../ui/text';
import { ARMS_CENTER, createRoom, GAS_ART, HUG_ART, loadHugArt, prepareHugArt, SLICE } from './art';
import { NEEDED, POINT, type Hug } from './logic';

/** Dibujo de «¡Estruja!». Lee el estado de la lógica y lo pinta: aquí no se decide nada. */

export const loadAssets = loadHugArt;

const PANSIN = { height: 232 };
const ELOISE = { height: 256, dx: 46, dy: -14 };
/** La barriga, en partes de su alto: dónde está y hasta dónde llega el apretón. */
const BELLY = { at: 0.55, spread: 0.2, crush: 0.34 };
const METER = { width: 34, height: 220, right: 62, top: 46 };
const PUFF_MS = 1100;
const SHOUT_MS = 1000;
const TINT = { calm: 0xffffff, sick: 0x9be36a };
/** Un azar fijo por número: las nubes salen siempre igual. */
const noise = (n: number) => Math.abs(Math.sin(n * 127.1 + 3.7) * 43758.5453) % 1;

/** Cambiar un texto lo vuelve a dibujar entero: solo cuando de verdad cambia. */
function write(text: Phaser.GameObjects.Text, content: string, color: string): void {
  if (text.text !== content) text.setColor(color).setText(content);
}

const mix = (from: number, to: number, amount: number) =>
  [16, 8, 0].reduce((color, shift) => {
    const [a, b] = [(from >> shift) & 255, (to >> shift) & 255];
    return color | (Math.round(a + (b - a) * amount) << shift);
  }, 0);

export class HugView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly eloise: Phaser.GameObjects.Image;
  private readonly arms: Phaser.GameObjects.Image;
  private readonly slices: Phaser.GameObjects.Image[] = [];
  private readonly puffs: Phaser.GameObjects.Image[];
  private readonly meter: Phaser.GameObjects.Graphics;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly shout: Phaser.GameObjects.Text;
  private readonly center: { x: number; floor: number };
  private heard = 0;
  /** Cuándo acabó el último apretón y con cuántos aciertos. */
  private since = -Infinity;
  private farts = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly area: Phaser.Geom.Rectangle,
    private readonly hug: Hug,
  ) {
    prepareHugArt(scene);
    const { x, y, width, height } = area;
    this.center = { x: x + width / 2, floor: y + height - 14 };
    this.root = scene.add.container();
    const image = (key: string, frame?: string) => scene.make.image({ key, frame }, false);

    this.eloise = image(HUG_ART.eloise).setOrigin(0.5, 1);
    this.arms = image(HUG_ART.arms);
    this.arms.setOrigin(ARMS_CENTER.x / this.arms.width, ARMS_CENTER.y / this.arms.height);
    const belly = scene.textures.get(HUG_ART.belly).getSourceImage();
    const scale = PANSIN.height / belly.height;
    for (let i = 0; i < Math.ceil(belly.height / SLICE); i++) {
      this.slices.push(image(HUG_ART.belly, `franja-${i}`).setOrigin(0.5, 0).setScale(scale));
    }
    const { green, greenCurl, brown, brownCurl } = GAS_ART;
    this.puffs = Array.from({ length: 16 }, (_, i) =>
      image([green, brown, greenCurl, brownCurl][i % 4]!).setVisible(false),
    );
    this.meter = scene.make.graphics({}, false);
    const text = (size: number) =>
      addText(scene, 0, 0, '', {
        ...SHOUT,
        fontSize: `${size}px`,
        color: COLORS.text,
        stroke: '#1e130f',
        strokeThickness: size / 5,
      }).setOrigin(0.5);
    this.hint = text(28).setPosition(this.center.x, this.center.floor - 14);
    this.shout = text(44);
    this.root.add([
      createRoom(scene, area),
      this.eloise,
      ...this.slices,
      this.arms,
      ...this.puffs,
      this.meter,
      this.hint,
      this.shout,
    ]);
  }

  draw(timeMs: number): void {
    const { hug, center } = this;
    const { squeeze, ready, held, last } = hug;
    if (last && last.count !== this.heard) {
      this.heard = last.count;
      this.since = timeMs;
      this.farts = hug.done;
    }
    const breath = Math.sin(timeMs / 380) * 0.006;
    const strain = squeeze > 0.55 ? Math.sin(timeMs / 14) * squeeze * 2.4 : 0;
    // Al soltar, el gas lo empuja.
    const kick = last?.kind === 'fart' ? 18 * Math.exp(-(timeMs - this.since) / 130) : 0;

    const eloise = ELOISE.height / this.eloise.height;
    this.eloise
      .setPosition(center.x + ELOISE.dx + strain, center.floor + ELOISE.dy)
      .setScale(eloise, eloise * (1 + breath))
      .setRotation(-0.05 - squeeze * 0.05);

    const tint = mix(TINT.calm, TINT.sick, Math.min(1, 0.1 + squeeze * 0.75));
    const left = center.x - 10 + strain + kick;
    const top = center.floor + 4 - PANSIN.height - squeeze * 16;
    this.slices.forEach((slice, i) => {
      const share = (i + 0.5) / this.slices.length;
      const near = Math.exp(-(((share - BELLY.at) / BELLY.spread) ** 2) * 1.6);
      const scale = slice.scaleY;
      slice
        .setPosition(left, top + i * SLICE * scale)
        .setScale(scale * (1 - BELLY.crush * squeeze * near), scale)
        .setTint(tint);
    });
    this.arms
      .setPosition(left + 5, center.floor - 113 - squeeze * 10)
      .setScale(eloise * (1.16 - squeeze * 0.27), eloise * 1.04)
      .setRotation(-0.03);

    this.drawMeter();
    write(
      this.hint,
      ready ? es.estrujar.release : held || hug.result ? '' : es.estrujar.hold,
      ready ? '#b8ff5a' : COLORS.text,
    );
    this.hint.setScale(ready ? 1.35 + 0.07 * Math.sin(timeMs / 32) : 1);
    this.drawPuffs(timeMs - this.since);
    this.drawShout(timeMs - this.since);
  }

  destroy(): void {
    this.root.destroy();
  }

  private drawMeter(): void {
    const { hug, area } = this;
    const x = area.right - METER.right;
    const y = area.y + METER.top;
    const { width, height } = METER;
    const inner = height - 10;
    const at = (share: number) => y + 5 + inner * (1 - share);
    const g = this.meter.clear();
    g.fillStyle(COLORS.ink).fillRoundedRect(x - 4, y - 4, width + 8, height + 8, 14);
    g.fillStyle(0x5a3428).fillRect(x + 4, y + 5, width - 8, inner);
    g.fillStyle(0x7fd62c).fillRect(x + 4, at(POINT.to), width - 8, inner * (POINT.to - POINT.from));
    const high = inner * hug.squeeze;
    g.fillStyle(0xffe9a0, 0.6).fillRect(x + 4, y + 5 + inner - high, width - 8, high);
    g.fillStyle(0xfff6d8).fillRect(x, at(hug.squeeze) - 3, width, 6);
    for (let i = 0; i < NEEDED; i++) {
      const dot = x + width / 2 + (i - 1) * 22;
      g.fillStyle(COLORS.ink).fillCircle(dot, y + height + 22, 9);
      g.fillStyle(i < hug.done ? 0x7fd62c : 0x5a3428).fillCircle(dot, y + height + 22, 6);
    }
  }

  /** Cada gas suelta más nubes que el anterior, y todas se quedan dentro de la zona. */
  private drawPuffs(ms: number): void {
    const count = this.hug.last?.kind === 'fart' ? 4 + this.farts * 4 : 0;
    this.puffs.forEach((puff, i) => {
      const life = (ms - i * 14) / (PUFF_MS * (0.7 + noise(i) * 0.3));
      const alive = i < count && life > 0 && life < 1;
      puff.setVisible(alive);
      if (!alive) return;
      const size = (26 + noise(i + 7) * 34) * (0.8 + this.farts * 0.2) * (0.6 + life * 0.7);
      const reach = (70 + noise(i + 3) * 160) * (0.7 + this.farts * 0.12);
      const half = size / 2 + 8;
      const x = this.center.x - 70 - reach * (1 - (1 - life) ** 2);
      const y = this.center.floor - 60 - (noise(i + 5) * 120 - 20) * life;
      puff
        .setDisplaySize((size * puff.width) / puff.height, size)
        .setPosition(Math.max(this.area.x + half, x), Math.max(this.area.y + half, y))
        .setRotation(noise(i) * 6 + life)
        .setAlpha(1 - life ** 2);
    });
  }

  private drawShout(ms: number): void {
    const { last } = this.hug;
    this.shout.setVisible(last !== undefined && ms < SHOUT_MS);
    if (!last || ms >= SHOUT_MS) return;
    const { farts, weak, burst } = es.estrujar;
    const fart = last.kind === 'fart';
    const text = fart ? farts[this.farts - 1]! : last.kind === 'weak' ? weak : burst;
    const pop = 1 - Math.exp(-ms / 70) * Math.cos(ms / 42);
    write(this.shout, text, fart ? '#a5e055' : last.kind === 'weak' ? '#cdd8ff' : '#ff9b7a');
    this.shout
      .setPosition(this.center.x - (fart ? 130 : 0), this.area.y + 62)
      .setRotation(fart ? -0.06 : 0)
      .setScale(pop * (fart ? 0.7 + this.farts * 0.14 : 0.72))
      .setAlpha(Math.min(1, (SHOUT_MS - ms) / 200));
  }
}
