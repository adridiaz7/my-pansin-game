import * as Phaser from 'phaser';
import { COLORS, COUNTER_TOP, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH } from '../../config';
import { es } from '../../i18n/es';
import { drawBox, inkText } from '../day/panelParts';
import { addText } from '../text';
import { MAYOR_X } from './BossView';
import type { CinematicFrame, IntroFrame } from './cinematic';

/** El alcalde de cuerpo entero (`tools/objetos/alcalde_grande*.mjs`). */
const TEXTURES = { calm: 'alcalde_grande', eating: 'alcalde_grande_comiendo' };
/** Los archivos van al doble de su tamaño en el juego. */
const SCALE = 0.5;
/** Dónde sale en grande (centro y coronilla) y desde dónde entra. */
const BIG = { x: 725, y: 44, fromX: 1180 };
/**
 * Dónde acaba al encogerse: encima justo de su dibujo de la tienda, que sale de la misma imagen. Lo que
 * quedaría por debajo del mostrador se va recortando por el camino.
 */
const SEAT = { x: MAYOR_X, y: 19, scale: SCALE * 0.362 };
const SHADE = 0.72;

const SPEECH = { x: 70, y: 150, width: 480, height: 150 };
const PLAQUE = { x: 130, y: 338, width: 360, height: 66 };
const RULES = { x: 220, y: 180, width: 520, height: 230 };
const BELL = { x: 480, y: 92 };

/** Dibuja la entrada y la despedida del jefe por encima de la tienda. No decide cuándo pasa nada. */
export class CinematicView {
  private readonly shade: Phaser.GameObjects.Graphics;
  private readonly mayor: Phaser.GameObjects.Image;
  private readonly speech: Phaser.GameObjects.Container;
  private readonly line: Phaser.GameObjects.Text;
  private readonly plaque: Phaser.GameObjects.Container;
  private readonly rules: Phaser.GameObjects.Container;
  private readonly bell: Phaser.GameObjects.Text;
  private readonly root: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, depth: number) {
    this.shade = scene.add
      .graphics()
      .fillStyle(COLORS.ink, SHADE)
      .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
    this.mayor = scene.add.image(BIG.x, BIG.y, TEXTURES.calm).setOrigin(0.5, 0);

    const bubble = scene.add.graphics();
    const tail = { x: SPEECH.x + SPEECH.width, y: SPEECH.y + 58 };
    // El rabito, hacia su boca: primero la tinta y, tras la caja, el relleno que tapa el borde.
    bubble
      .fillStyle(COLORS.ink)
      .fillTriangle(tail.x - 6, tail.y - 18, tail.x + 40, tail.y + 6, tail.x - 6, tail.y + 24);
    drawBox(bubble, SPEECH, COLORS.bubble, 24);
    bubble
      .fillStyle(COLORS.bubble)
      .fillTriangle(tail.x - 6, tail.y - 11, tail.x + 28, tail.y + 5, tail.x - 6, tail.y + 17);
    const [speechX, speechY] = [SPEECH.x + SPEECH.width / 2, SPEECH.y + SPEECH.height / 2];
    this.line = inkText(scene, speechX, speechY, '', 26, SPEECH.width - 50);
    this.speech = scene.add.container(0, 0, [bubble, this.line]);

    const sign = scene.add.graphics();
    drawBox(
      sign,
      { x: -PLAQUE.width / 2, y: -PLAQUE.height / 2, width: PLAQUE.width, height: PLAQUE.height },
      COLORS.timer,
      10,
    );
    this.plaque = scene.add
      .container(PLAQUE.x + PLAQUE.width / 2, PLAQUE.y + PLAQUE.height / 2, [
        sign,
        inkText(scene, 0, 0, es.boss.name, 38),
      ])
      .setRotation(-0.04);

    const board = scene.add.graphics();
    drawBox(board, RULES, COLORS.bubble);
    const centerX = RULES.x + RULES.width / 2;
    this.rules = scene.add.container(0, 0, [
      board,
      inkText(scene, centerX, RULES.y + 90, es.boss.rules, 22, RULES.width - 60),
      inkText(scene, centerX, RULES.y + 190, es.boss.start, 20),
    ]);

    this.bell = addText(scene, BELL.x, BELL.y, es.boss.bell, {
      fontFamily: 'monospace',
      fontStyle: 'bold',
      fontSize: '40px',
      color: '#e0c060',
      stroke: '#1e130f',
      strokeThickness: 9,
    }).setOrigin(0.5);

    this.root = scene.add
      .container(0, 0, [this.shade, this.mayor, this.plaque, this.speech, this.rules, this.bell])
      .setDepth(depth)
      .setVisible(false);
  }

  showIntro(frame: IntroFrame, timeMs: number): void {
    this.show(frame, es.boss.phrases.enter, false, timeMs);
    const { stage } = frame;
    this.bell
      .setVisible(stage === 'dark')
      .setRotation(Math.sin(timeMs / 45) * 0.07)
      .setScale(1 + Math.abs(Math.sin(timeMs / 90)) * 0.08);
    this.plaque.setVisible(stage === 'big').setX(this.fromLeft(PLAQUE, frame.enter));
    this.rules.setVisible(stage === 'rules');
  }

  /** `won`: la estatua está entera; si no, sale con la boca llena de ella. */
  showOutro(frame: CinematicFrame, won: boolean, timeMs: number): void {
    this.show(frame, won ? es.boss.phrases.won : es.boss.phrases.lost, !won, timeMs);
    for (const object of [this.bell, this.plaque, this.rules]) object.setVisible(false);
  }

  hide(): void {
    this.root.setVisible(false);
  }

  private show(frame: CinematicFrame, line: string, eating: boolean, timeMs: number): void {
    const { shade, enter, shrink, talking } = frame;
    this.root.setVisible(true);
    this.shade.setAlpha(shade);
    this.speech.setVisible(talking);
    if (this.line.text !== line) this.line.setText(line);

    const arrive = Phaser.Math.Easing.Back.Out(enter, 1.1);
    const seat = Phaser.Math.Easing.Cubic.InOut(shrink);
    const lerp = Phaser.Math.Linear;
    const scale = lerp(SCALE, SEAT.scale, seat);
    const y = lerp(BIG.y + Math.sin(timeMs / 420) * 3, SEAT.y, seat);
    this.mayor
      .setVisible(enter > 0 && shrink < 1)
      .setTexture(eating ? TEXTURES.eating : TEXTURES.calm)
      .setPosition(lerp(lerp(BIG.fromX, BIG.x, arrive), SEAT.x, seat), y)
      .setScale(scale);
    // De lo que asoma, al final solo queda lo que cabe por encima del mostrador.
    const { width, height } = this.mayor.frame;
    const bust = (COUNTER_TOP.normal - SEAT.y) / SEAT.scale;
    this.mayor.setCrop(0, 0, width, lerp(height, bust, seat));
  }

  private fromLeft({ x, width }: { x: number; width: number }, enter: number): number {
    return Phaser.Math.Linear(-width, x + width / 2, Phaser.Math.Easing.Cubic.Out(enter));
  }
}
