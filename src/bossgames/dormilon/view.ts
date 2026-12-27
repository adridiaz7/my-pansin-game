/** Pinta «Adivina el sueño». No decide nada: enseña lo que dice `Sleeper`. */
import type * as Phaser from 'phaser';
import { COLORS, RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import { money } from '../../i18n/money';
import type { Point } from '../../ui/coords';
import { drawBox, INK_TEXT } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import {
  CLOUD_COLOR,
  addClock,
  addJar,
  CARD_ART_SCALE,
  cardTexture,
  addCloud,
  addCoin,
  addEye,
  addPuff,
  PUFF_SIZE,
  poseClock,
  type Clock,
  DREAM_COLOR,
  dreamBounds,
  dreamTexture,
} from './art';
import {
  cardRects,
  CLOUD,
  COIN,
  DREAM_AT,
  DREAM_SCALE,
  EYE,
  HINT_Y,
  JAR,
  METER,
  SLOTS,
} from './layout';
import { SLEEPER, type Dream, type Sleeper, type Thing } from './logic';
import { dreamShapes, raster } from './shapes';
import { SHOUT, TEXT } from '../../ui/fonts';

/** Los bloques del sueño, de gordos a finos, en unidades de la silueta. */
const LEVELS = [23, 18, 13, 9, 6];
/** Desde qué claridad asoma la silueta nítida. */
const SHARP_FROM = 0.86;
const POP_MS = 300;
const SHOUT_MS = 800;
const HOP_MS = 220;
const FADE_MS = 700;
const DIM = 0x8a7f78;
/** Un color por sueño del tarro, de abajo arriba. */
const PUFF_X = [-28, -9, 10, 29];
const PUFFS = [0xe89ab0, 0xf0b868, 0xe8dc70, 0x9ccc7a, 0x7cc4c8, 0x8aa0e8, 0xb890e0];
const MAX_CARDS = 5;
/** Lo de dentro del tarro dibujado, sin el cuello ni el corcho: ahí se apilan los sueños. */
const INSIDE = { top: JAR.y + 45, bottom: JAR.y + JAR.height - 4 };
/** Lo que se grita ocupa el sitio de la pista, para no tapar el sueño. */
const SAID_AT = { x: DREAM_AT.x, y: HINT_Y };

interface Card {
  readonly box: Phaser.GameObjects.Container;
  readonly back: Phaser.GameObjects.Graphics;
  readonly picture: Phaser.GameObjects.Image;
  readonly name: Phaser.GameObjects.Text;
}

const mix = (from: number, to: number, t: number) =>
  [16, 8, 0].reduce((color, shift) => {
    const [a, b] = [(from >> shift) & 255, (to >> shift) & 255];
    return color | (Math.round(a + (b - a) * t) << shift);
  }, 0);

export class SleeperView {
  private readonly root: Phaser.GameObjects.Container;
  private readonly dreamLayer: Phaser.GameObjects.Container;
  private readonly cloud: Phaser.GameObjects.Image;
  private readonly blobs: Phaser.GameObjects.Graphics;
  private readonly sharp: Phaser.GameObjects.Image;
  private readonly coinArt: Phaser.GameObjects.Image;
  private readonly coin: Phaser.GameObjects.Graphics;
  private readonly coinText: Phaser.GameObjects.Text;
  private readonly coinLabel: Phaser.GameObjects.Text;
  private readonly cards: Card[];
  private readonly dreams: Phaser.GameObjects.Graphics;
  private readonly count: Phaser.GameObjects.Text;
  private readonly puffs: Phaser.GameObjects.Image[];
  private readonly eye: Phaser.GameObjects.Image;
  private readonly finale: Phaser.GameObjects.Graphics;
  private readonly clocks: Clock[];
  private readonly noiseText: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly shoutText: Phaser.GameObjects.Text;
  private readonly rasters = new Map<string, ReturnType<typeof raster>>();
  private timeMs = 0;
  /** La tienda quiere que se vea. */
  private onStage = false;
  private dreamId = 0;
  private dealMs = 0;
  private shakeMs = 0;
  private shoutMs = 0;
  private popMs = 0;
  private fadeMs = 0;
  private shown = 0;
  private wrong: number | undefined;
  private twisted = false;
  private hop: { alarm: number; from: Point; ms: number } | undefined;

  constructor(
    private readonly scene: Phaser.Scene,
    depth: number,
    private readonly game: Sleeper,
  ) {
    const graphics = () => scene.add.graphics();
    const text = (size: number, color = INK_TEXT) =>
      addText(scene, 0, 0, '', {
        ...TEXT,
        fontSize: `${size}px`,
        color,
        align: 'center',
      }).setOrigin(0.5);
    const sticker = (size: number, color = '#f7dcc0') =>
      text(size, color)
        .setFontFamily(SHOUT.fontFamily)
        .setFontStyle(SHOUT.fontStyle)
        .setStroke(INK_TEXT, size > 30 ? 10 : 6);

    this.cloud = addCloud(scene, CLOUD);
    // Las burbujitas que van hacia él: es su sueño.
    const trail = graphics();
    for (const [x, y, r] of [
      [424, 322, 14],
      [394, 334, 10],
      [368, 342, 7],
    ] as const) {
      trail.fillStyle(COLORS.ink).fillCircle(x, y, r + 3);
      trail.fillStyle(CLOUD_COLOR).fillCircle(x, y, r);
    }
    this.blobs = graphics();
    this.sharp = scene.add.image(DREAM_AT.x, DREAM_AT.y, '__DEFAULT').setVisible(false);
    this.coinArt = addCoin(scene, COIN);
    this.coin = graphics();
    this.coinText = sticker(24).setPosition(COIN.x, COIN.y);
    this.coinLabel = sticker(15).setPosition(COIN.x, COIN.y + COIN.r + 16);
    this.cards = Array.from({ length: MAX_CARDS }, () => {
      const back = graphics();
      const picture = scene.add.image(0, -12, '__DEFAULT').setScale(CARD_ART_SCALE);
      const name = text(15).setY(52);
      return { box: scene.add.container(0, 0, [back, picture, name]), back, picture, name };
    });
    this.dreamLayer = scene.add.container(0, 0, [
      trail,
      this.cloud,
      this.blobs,
      this.sharp,
      this.coinArt,
      this.coin,
      this.coinText,
      this.coinLabel,
      ...this.cards.map(({ box }) => box),
    ]);

    const jar = addJar(scene, JAR);
    this.dreams = graphics();
    this.count = sticker(30).setPosition(JAR.x + JAR.width / 2, JAR.y + JAR.height + 20);
    this.puffs = Array.from({ length: game.total * PUFF_X.length }, () => addPuff(scene));
    this.eye = addEye(scene, EYE);
    this.finale = graphics();
    this.clocks = SLOTS.map(() => addClock(scene));
    this.noiseText = sticker(18).setPosition(METER.x - 46, METER.y + METER.height / 2);
    this.hint = sticker(19).setPosition(DREAM_AT.x, HINT_Y);
    this.shoutText = sticker(40, '#e0c060');

    this.root = scene.add
      .container(0, 0, [
        this.dreamLayer,
        jar,
        this.dreams,
        ...this.puffs,
        this.count,
        this.eye,
        this.finale,
        ...this.clocks.map(({ root }) => root),
        this.noiseText,
        this.hint,
        this.shoutText,
      ])
      .setDepth(depth);
    this.setVisible(false);
  }

  setVisible(visible: boolean): void {
    this.onStage = visible;
    this.root.setVisible(visible);
  }

  /** En el bis la mesa se despeja para las ovejas. */
  setHidden(hidden: boolean): void {
    this.root.setVisible(this.onStage && !hidden);
  }

  guessed(): void {
    this.popMs = POP_MS;
    this.shout(es.boss.dormilon.guessed, SAID_AT);
  }

  picked(): void {
    this.shout(es.boss.dormilon.picked, SAID_AT);
  }

  wrongCard(card: number): void {
    this.wrong = card;
    this.shakeMs = 420;
    this.shout(es.boss.dormilon.wrong, SAID_AT);
  }

  gone(): void {
    this.shout(es.boss.dormilon.gone, SAID_AT);
  }

  jumped(alarm: number, from: number): void {
    this.hop = { alarm, from: SLOTS[from]!, ms: 0 };
  }

  woke(): void {
    this.shakeMs = 600;
    this.shout(es.boss.dormilon.woke, { x: DREAM_AT.x, y: 320 });
  }

  completed(): void {
    this.shout(es.boss.dormilon.final, { x: DREAM_AT.x, y: 290 });
  }

  private shout(text: string, at: Point): void {
    this.shoutText.setText(text).setPosition(at.x, at.y);
    this.shoutMs = SHOUT_MS;
  }

  update(dtMs: number, playing: boolean): void {
    const { game } = this;
    const { phase } = game;
    this.timeMs += dtMs;
    this.shakeMs = Math.max(0, this.shakeMs - dtMs);
    this.popMs = Math.max(0, this.popMs - dtMs);
    this.shoutMs = Math.max(0, this.shoutMs - dtMs);
    this.dealMs += dtMs;
    this.root.setX(this.shakeMs > 0 ? Math.sin(this.timeMs / 14) * 6 : 0);
    if (phase === 'ended') this.fadeMs += dtMs;
    if (this.hop) this.hop.ms += dtMs;

    const { dream } = game;
    this.dreamLayer.setVisible(dream !== null);
    if (dream) this.drawDream(dream, playing);
    this.drawJarContent();
    this.drawFinale();

    this.hint
      // Un grito ocupa su sitio: mientras dura, se quita.
      .setVisible(playing && phase !== 'ended' && this.shoutMs === 0)
      .setText(es.boss.dormilon.hints[phase === 'ended' ? 'finale' : phase])
      .setY(phase === 'finale' ? 508 : HINT_Y);
    const shown = 1 - this.shoutMs / SHOUT_MS;
    this.shoutText
      .setVisible(this.shoutMs > 0)
      .setScale(shown < 0.15 ? 1.7 - shown * 4.6 : 1)
      .setAlpha(Math.min(1, (this.shoutMs / SHOUT_MS) * 4))
      .setRotation(-0.06);
  }

  private drawDream(dream: Dream, playing: boolean): void {
    const { game } = this;
    if (dream.id !== this.dreamId) {
      this.dreamId = dream.id;
      this.dealMs = 0;
      this.wrong = undefined;
      this.deal(dream.cards);
      const key = dreamTexture(this.scene, dream.answer);
      this.sharp.setTexture(key).setScale(1 / RENDER_SCALE);
      if (dream.answer.length > 1 && !this.twisted) {
        this.twisted = true;
        this.shout(es.boss.dormilon.twist, SAID_AT);
      }
    }
    // Antes de empezar, la nube está vacía: que no dé ventaja.
    this.drawSilhouette(dream, playing || game.outcome !== null);
    this.drawCoin();
    this.drawCards(dream);
  }

  private drawSilhouette(dream: Dream, visible: boolean): void {
    const { clarity, outcome } = this.game;
    const g = this.blobs.clear();
    const { left, right, top, bottom } = dreamBounds(dream.answer);
    const center = { x: (left + right) / 2, y: (top + bottom) / 2 };
    // Lo que se escapa sube y se apaga.
    const fled = outcome === 'gone' ? Math.min(1, this.dealMs / 500) : 0;
    const sharp = outcome === null ? Math.max(0, (clarity - SHARP_FROM) / (1 - SHARP_FROM)) : 1;
    const bounce = 1 + Math.sin((this.popMs / POP_MS) * Math.PI) * 0.15;
    this.sharp
      .setVisible(visible && sharp > 0)
      .setAlpha(sharp * (outcome === 'gone' ? 0.6 : 1))
      .setScale(bounce / RENDER_SCALE)
      .setY(DREAM_AT.y - fled * 6);
    if (!visible || sharp >= 1) return;

    const step = Math.min(LEVELS.length - 1, Math.floor((clarity / SHARP_FROM) * LEVELS.length));
    const cell = LEVELS[step]!;
    const key = `${dream.answer.join('-')}/${cell}`;
    let cells = this.rasters.get(key);
    if (!cells) this.rasters.set(key, (cells = raster(dreamShapes(dream.answer), cell)));
    const drift = (cell / LEVELS[0]!) * 4;
    for (const [i, block] of cells.entries()) {
      if (block.fill < 0.12) continue;
      const x =
        DREAM_AT.x +
        (block.x + cell / 2 - center.x) * DREAM_SCALE +
        Math.sin(this.timeMs / 320 + i) * drift;
      const y =
        DREAM_AT.y +
        (block.y + cell / 2 - center.y) * DREAM_SCALE +
        Math.cos(this.timeMs / 380 + i * 2) * drift;
      g.fillStyle(mix(CLOUD_COLOR, DREAM_COLOR, 0.25 + 0.75 * block.fill));
      g.fillCircle(x, y, cell * DREAM_SCALE * 0.66);
    }
  }

  /** La moneda se va apagando como una porción: lo que queda encendido es lo que aún paga. */
  private drawCoin(): void {
    const { value, outcome } = this.game;
    const g = this.coin.clear();
    const { x, y, r } = COIN;
    const off = 1 - value;
    if (off > 0.001) {
      g.fillStyle(DIM, 0.85).slice(
        x,
        y,
        r + 2,
        -Math.PI / 2,
        -Math.PI / 2 + off * Math.PI * 2,
        false,
      );
      g.fillPath();
    }
    const worth = Math.round((SLEEPER.reward * value) / SLEEPER.total);
    this.coin.setVisible(outcome === null);
    this.coinArt.setVisible(outcome === null);
    this.coinText.setVisible(outcome === null).setText(`+${money(worth)}`);
    this.coinLabel.setVisible(outcome === null).setText(es.boss.dormilon.worth);
  }

  private deal(things: readonly Thing[]): void {
    const rects = cardRects(things.length);
    for (const [i, card] of this.cards.entries()) {
      const thing = things[i];
      card.box.setVisible(thing !== undefined);
      if (thing === undefined) continue;
      const rect = rects[i]!;
      card.box.setPosition(rect.x + rect.width / 2, rect.y + rect.height / 2);
      card.picture.setTexture(cardTexture(this.scene, thing));
      card.name.setText(es.boss.dormilon.things[thing]);
    }
  }

  private drawCards(dream: Dream): void {
    const { outcome } = this.game;
    const rects = cardRects(dream.cards.length);
    for (const [i, thing] of dream.cards.entries()) {
      const { box, back } = this.cards[i]!;
      const rect = rects[i]!;
      const picked = dream.picked.includes(thing);
      const right = outcome !== null && dream.answer.includes(thing);
      const bad = i === this.wrong;
      // Se reparten de una en una.
      const dealt = Math.min(1, Math.max(0, (this.dealMs - i * 45) / 150));
      box.setScale(dealt, 1).setY(rect.y + rect.height / 2 - (picked ? 6 : 0));
      box.setAlpha(outcome !== null && !right && !bad ? 0.45 : 1);
      const local = {
        x: -rect.width / 2,
        y: -rect.height / 2,
        width: rect.width,
        height: rect.height,
      };
      back.clear();
      drawBox(back, local, COLORS.flour, 12);
      if (!picked && !right && !bad) continue;
      back.lineStyle(8, bad ? COLORS.button : COLORS.good);
      back.strokeRoundedRect(local.x + 6, local.y + 6, rect.width - 12, rect.height - 12, 8);
    }
  }

  private drawJarContent(): void {
    const { values, total } = this.game;
    if (values.length > this.shown) this.popMs = POP_MS;
    this.shown = values.length;
    const g = this.dreams.clear();
    const layer = (INSIDE.bottom - INSIDE.top) / total;
    for (let i = 0; i < total; i++) {
      const y = INSIDE.bottom - layer * (i + 0.5);
      const x = JAR.x + JAR.width / 2;
      const value = values[i];
      const row = this.puffs.slice(i * PUFF_X.length, (i + 1) * PUFF_X.length);
      for (const puff of row) puff.setVisible(value !== undefined);
      if (value === undefined) {
        // El hueco, para saber cuánto falta.
        g.lineStyle(2, 0x6a5c86).strokeRoundedRect(x - 36, y - layer / 2 + 3, 72, layer - 6, 5);
        continue;
      }
      const top = i === values.length - 1 ? Math.sin((this.popMs / POP_MS) * Math.PI) : 0;
      // Lo que se acertó tarde, más apagado.
      const color = mix(PUFFS[i]!, DIM, (1 - value) * 1.2);
      const half = layer / 2 + top * 3;
      for (const [j, puff] of row.entries()) {
        puff.setPosition(x + PUFF_X[j]!, y).setTint(color);
        puff.setScale(((half + 2) * 2) / PUFF_SIZE).setRotation(i + j);
      }
    }
    this.count.setText(`${values.length}/${total}`);
  }

  private drawFinale(): void {
    const { alarms, noise } = this.game;
    const g = this.finale.clear();
    const fade = Math.max(0, 1 - this.fadeMs / FADE_MS);
    const visible = alarms !== null && fade > 0;
    this.noiseText.setVisible(visible).setText(es.boss.dormilon.noise).setAlpha(fade);
    g.setAlpha(fade);
    for (const { root } of this.clocks) root.setVisible(false);
    // Con el silencio, apenas una rendija; con el ruido se abre.
    this.eye.setVisible(visible).setAlpha(fade);
    if (!visible) return;
    this.eye.scaleY = this.eye.scaleX * (0.28 + 0.72 * noise);

    const { x, y, width, height } = METER;
    g.fillStyle(COLORS.ink).fillRoundedRect(x - 4, y - 4, width + 8, height + 8, 10);
    g.fillStyle(COLORS.flour).fillRoundedRect(x, y, width, height, 7);
    const full = width * noise;
    const color = noise > 0.7 ? COLORS.timerLow : COLORS.timer;
    if (full > 2) g.fillStyle(color).fillRect(x + 2, y + 3, full - 4, height - 6);

    for (const [i, alarm] of alarms.entries()) {
      let at = SLOTS[alarm.slot]!;
      if (this.hop?.alarm === i && this.hop.ms < HOP_MS) {
        const t = this.hop.ms / HOP_MS;
        at = {
          x: this.hop.from.x + (at.x - this.hop.from.x) * t,
          y: this.hop.from.y + (at.y - this.hop.from.y) * t - Math.sin(t * Math.PI) * 50,
        };
      }
      const clock = this.clocks[i]!;
      clock.root.setVisible(true).setAlpha(fade);
      poseClock(clock, at, {
        ringing: alarm.ringing,
        runner: alarm.jumps > 0,
        timeMs: this.timeMs,
      });
    }
  }
}
