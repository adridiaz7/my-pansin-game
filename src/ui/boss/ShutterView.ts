import * as Phaser from 'phaser';
import { BOSS_UI, COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { es } from '../../i18n/es';
import { addText } from '../text';
import type { ShutterFrame } from './cinematic';
import type { ShutterOpening } from './openings';

/** Sobra por todos lados, para que ni el rebote ni la sacudida enseñen la tienda. */
const MARGIN = 40;
const LEFT = -(MAX_GAME_WIDTH - GAME_WIDTH) / 2;
const RIGHT = LEFT + MAX_GAME_WIDTH;
const WIDE = { x: LEFT - MARGIN, width: MAX_GAME_WIDTH + MARGIN * 2 };
/** Lo que recorre hasta perderse por arriba, con la barra de abajo incluida. */
const TRAVEL = GAME_HEIGHT + 10;
const SLAT = 36;
const BAR = 34;
/** Donde la aporrean, en orden: cada golpe deja su bollo. */
const DENTS = [
  { x: 205, y: 330, radius: 82, word: { x: 250, y: 240, tilt: -0.2 } },
  { x: 730, y: 190, radius: 70, word: { x: 680, y: 110, tilt: 0.18 } },
  { x: 450, y: 200, radius: 104, word: { x: 470, y: 82, tilt: -0.08 } },
];
const DUST = 26;

const WORD_STYLE: Phaser.Types.GameObjects.Text.TextStyle = {
  fontFamily: 'monospace',
  fontStyle: 'bold',
  fontSize: '54px',
  color: '#e0c060',
  stroke: '#1e130f',
  strokeThickness: 12,
};

/** La persiana metálica de la tienda. No decide cuándo pasa nada. */
export class ShutterView {
  private readonly door: Phaser.GameObjects.Container;
  private readonly dents: Phaser.GameObjects.Graphics;
  private readonly dress: Phaser.GameObjects.Graphics;
  private readonly drum: Phaser.GameObjects.Graphics;
  private readonly dust: Phaser.GameObjects.Graphics;
  private readonly word: Phaser.GameObjects.Text;
  private readonly root: Phaser.GameObjects.Container;
  private drawnDents = 0;

  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly opening: ShutterOpening,
  ) {
    const body = scene.add.graphics();
    drawSlats(body);
    this.dents = scene.add.graphics();
    this.dress = scene.add.graphics();
    this.door = scene.add.container(0, 0, [body, this.dents, this.dress]);
    this.drum = scene.add.graphics();
    this.dust = scene.add.graphics();
    this.word = addText(scene, 0, 0, '', WORD_STYLE).setOrigin(0.5);
    this.root = scene.add
      .container(0, 0, [this.door, this.drum, this.dust, this.word])
      .setDepth(depth)
      .setVisible(false);
  }

  /** Cuánta pantalla tapa ahora mismo, de 0 a 1, según dónde está dibujada; para las pruebas. */
  get covering(): number {
    const { x, y } = this.door;
    if (!this.root.visible || !Number.isFinite(x + y)) return 0;
    return Math.min(1, Math.max(0, 1 + y / TRAVEL));
  }

  destroy(): void {
    this.root.destroy(true);
  }

  show(frame: ShutterFrame | null): void {
    this.root.setVisible(frame !== null);
    if (!frame) return;
    const { down, lift, sinceLandMs, sinceKnockMs, knocks, open } = frame;
    const { bounceMs, bouncePx, shakePx, shakeMs, burstMs } = BOSS_UI.curtain;

    const bouncing = sinceLandMs >= 0 && sinceLandMs < bounceMs;
    const bounce = bouncing ? Math.sin((sinceLandMs / bounceMs) * Math.PI) * bouncePx : 0;
    const hit = sinceKnockMs < shakeMs ? 1 - sinceKnockMs / shakeMs : 0;
    this.door.setPosition(
      hit > 0 ? Math.sin(sinceKnockMs / 13) * shakePx * hit : 0,
      -TRAVEL * (1 - down) - TRAVEL * lift - bounce,
    );

    // El último bollo salta un poco más de la cuenta al salir.
    const fresh = knocks > 0 && sinceKnockMs < 160 ? 1.35 - (sinceKnockMs / 160) * 0.35 : 1;
    if (knocks !== this.drawnDents || fresh !== 1 || sinceKnockMs < 240) {
      this.drawnDents = knocks;
      this.dents.clear();
      DENTS.slice(0, knocks).forEach((dent, i) =>
        drawDent(this.dents, dent, i === knocks - 1 ? fresh : 1),
      );
    }

    this.dress.clear();
    this.opening.dress?.(this.dress, open);
    this.drawDrum(lift);
    this.drawDust(sinceLandMs);
    this.showWord(knocks, sinceKnockMs < burstMs, open);
  }

  /** El rollo de arriba, que engorda con lo que sube y al final se mete en el techo. */
  private drawDrum(lift: number): void {
    const g = this.drum.clear();
    if (!this.opening.rolls || lift <= 0 || lift >= 1) return;
    const height = Math.min(112, 30 + lift * 230) - Math.max(0, lift - 0.86) * 800;
    if (height <= 0) return;
    const { x, width } = WIDE;
    // Su sombra sobre lo que queda colgando, para que se vea que sobresale.
    g.fillStyle(COLORS.ink, 0.35).fillRect(x, height, width, 22);
    g.fillStyle(COLORS.ink).fillRect(x, -MARGIN, width, height + MARGIN + 7);
    g.fillStyle(COLORS.sweat).fillRect(x, -MARGIN, width, height + MARGIN);
    g.fillStyle(COLORS.ink, 0.35).fillRect(x, -MARGIN, width, height * 0.16 + MARGIN);
    g.fillStyle(COLORS.sweatShine, 0.75).fillRect(x, height * 0.24, width, height * 0.2);
    g.fillStyle(COLORS.ink, 0.25).fillRect(x, height * 0.62, width, height * 0.38);
    g.fillStyle(COLORS.ink, 0.3).fillRect(x, height * 0.82, width, height * 0.18);
    // Las vueltas, que giran mientras sube.
    g.lineStyle(3, COLORS.ink, 0.7);
    for (let i = 0; i < 4; i++) {
      const y = ((i / 4 + lift * 6) % 1) * height;
      g.lineBetween(x, y, x + width, y);
    }
  }

  /** La polvareda del golpe contra el suelo. */
  private drawDust(sinceMs: number): void {
    const g = this.dust.clear();
    const { dustMs } = BOSS_UI.curtain;
    if (sinceMs < 0 || sinceMs >= dustMs) return;
    const t = sinceMs / dustMs;
    for (let i = 0; i < DUST; i++) {
      const spread = Math.abs(Math.sin(i * 12.9));
      const x = LEFT + (i + 0.5) * (MAX_GAME_WIDTH / DUST) + (spread - 0.5) * 60 * t;
      const y = GAME_HEIGHT - 8 - t * (20 + spread * 60);
      const radius = 14 + spread * 18 + t * 18;
      g.fillStyle(COLORS.flour, 0.9 * (1 - t)).fillCircle(x, y, radius);
      g.lineStyle(3, COLORS.ink, 0.7 * (1 - t)).strokeCircle(x, y, radius);
    }
  }

  private showWord(knocks: number, knocking: boolean, open: number): void {
    const { word } = this.opening;
    const knock = knocking ? DENTS[knocks - 1] : undefined;
    const said = word && open >= word.at && open < word.at + 0.16 ? word : undefined;
    this.word.setVisible(!!knock || !!said);
    if (knock) {
      const { x, y, tilt } = knock.word;
      this.word.setText(es.boss.shutter.knock).setPosition(x, y).setRotation(tilt);
    } else if (said) {
      this.word.setText(es.boss.shutter[said.key]).setPosition(said.x, said.y).setRotation(-0.1);
    }
  }
}

/** Lamas, guías a los lados y la barra de abajo con sus dos asas. Cerrada ocupa la pantalla entera. */
function drawSlats(g: Phaser.GameObjects.Graphics): void {
  const { x, width } = WIDE;
  const top = -MARGIN;
  g.fillStyle(COLORS.sweat).fillRect(x, top, width, GAME_HEIGHT - top);
  for (let y = GAME_HEIGHT - BAR - SLAT; y > top - SLAT; y -= SLAT) {
    g.fillStyle(COLORS.sweatShine, 0.55).fillRect(x, y + 4, width, 7);
    g.fillStyle(COLORS.ink, 0.22).fillRect(x, y + SLAT - 12, width, 12);
    g.fillStyle(COLORS.ink).fillRect(x, y + SLAT - 3, width, 3);
  }

  for (const rail of [LEFT, RIGHT - 22]) {
    g.fillStyle(COLORS.ink).fillRect(rail - 3, top, 28, GAME_HEIGHT - top);
    g.fillStyle(COLORS.sweat).fillRect(rail, top, 22, GAME_HEIGHT - top);
    g.fillStyle(COLORS.ink, 0.4).fillRect(rail, top, 22, GAME_HEIGHT - top);
  }

  const barY = GAME_HEIGHT - BAR;
  g.fillStyle(COLORS.ink).fillRect(x, barY - 4, width, BAR + 8);
  g.fillStyle(COLORS.sweat).fillRect(x, barY, width, BAR);
  g.fillStyle(COLORS.ink, 0.45).fillRect(x, barY, width, BAR);
  g.fillStyle(COLORS.sweatShine, 0.4).fillRect(x, barY + 3, width, 4);
  for (const handle of [230, 660]) {
    g.fillStyle(COLORS.ink).fillRoundedRect(handle, barY + 8, 70, 18, 7);
    g.fillStyle(COLORS.counterEdge).fillRoundedRect(handle + 4, barY + 12, 62, 10, 4);
  }
}

/** Un bollo hacia fuera: brillo arriba a la izquierda, sombra al otro lado y las lamas arrugadas. */
function drawDent(
  g: Phaser.GameObjects.Graphics,
  { x, y, radius }: { x: number; y: number; radius: number },
  scale: number,
): void {
  const r = radius * scale;
  const blob = (dx: number, dy: number, size: number) =>
    Array.from({ length: 14 }, (_, i) => {
      const angle = (i / 14) * Math.PI * 2;
      const reach = size * (0.9 + 0.14 * Math.sin(i * 7.3 + radius));
      return new Phaser.Math.Vector2(
        x + dx + Math.cos(angle) * reach,
        y + dy + Math.sin(angle) * reach * 0.82,
      );
    });
  g.fillStyle(COLORS.ink, 0.55).fillPoints(blob(r * 0.12, r * 0.14, r), true);
  g.fillStyle(COLORS.sweat).fillPoints(blob(0, 0, r * 0.9), true);
  g.fillStyle(COLORS.sweatShine, 0.75).fillPoints(blob(-r * 0.2, -r * 0.2, r * 0.5), true);
  g.lineStyle(4, COLORS.ink).strokePoints(blob(0, 0, r * 0.9), true);

  // Las lamas se abomban sobre él.
  g.lineStyle(3, COLORS.ink, 0.8);
  for (const row of [-0.36, 0.06, 0.46]) {
    const half = r * 0.78 * Math.sqrt(1 - row * row);
    g.beginPath();
    for (let i = 0; i <= 10; i++) {
      const t = i / 5 - 1;
      const at = y + row * r + (1 - t * t) * r * 0.2 * (row < 0 ? -1 : 1);
      if (i === 0) g.moveTo(x + t * half, at);
      else g.lineTo(x + t * half, at);
    }
    g.strokePath();
  }
  // Grietas.
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2 + radius;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle) * 0.82];
    g.lineBetween(x + cos * r, y + sin * r, x + cos * r * 1.32, y + sin * r * 1.32);
  }
}
