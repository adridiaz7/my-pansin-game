import * as Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { es } from '../i18n/es';
import { ROLL_TEXTURE } from './day/reputationRoll';
import { SHOUT } from './fonts';
import { addText } from './text';

/** El cielo del menú, para que al llegar a él no cambie el color de golpe. */
export const NIGHT = 0x000f2c;

const STRIP = { width: 400, height: 34, sheet: 40 };
const LEFT = (GAME_WIDTH - STRIP.width) / 2;
/** Por dónde corre el papel, y el rollo encima de él. */
const FLOOR = GAME_HEIGHT / 2 + 44;
/** El rollo: su ancho al empezar y al acabar. `hub`: el centro del canuto en la imagen. */
const ROLL = { from: 92, to: 58, hub: { x: 0.475, y: 0.5 } };
const PAPER = 0xfffaf0;
const PERFORATION = 0xcdbfa8;
const INK_WIDTH = 4;
/** Cuánto tarda en alcanzar lo que ya se ha cargado: a saltos parecería atascado. */
const CATCH_UP_MS = 140;
const STARS = [
  [90, 70, 2],
  [205, 150, 1.5],
  [330, 60, 1.5],
  [520, 105, 2],
  [668, 48, 1.5],
  [790, 135, 2],
  [890, 78, 1.5],
  [130, 430, 1.5],
  [845, 415, 1.5],
] as const;

export function drawStars(g: Phaser.GameObjects.Graphics): void {
  for (const [x, y, r] of STARS) g.fillStyle(COLORS.flour, 0.6).fillCircle(x, y, r);
}

/** La barra de carga: un rollo de papel que rueda y va dejando la tira. */
export function showLoadingRoll(scene: Phaser.Scene): void {
  drawStars(scene.add.graphics());
  addText(scene, GAME_WIDTH / 2, FLOOR - 104, es.loading, {
    ...SHOUT,
    fontSize: '40px',
    color: COLORS.text,
    stroke: '#1e130f',
    strokeThickness: 9,
  }).setOrigin(0.5);
  const strip = scene.add.graphics();
  const roll = scene.add.image(LEFT, FLOOR, ROLL_TEXTURE).setOrigin(ROLL.hub.x, ROLL.hub.y);

  let loaded = 0;
  let shown = 0;
  scene.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => (loaded = progress));

  const draw = (_time: number, dtMs: number) => {
    shown += (loaded - shown) * Math.min(1, dtMs / CATCH_UP_MS);
    const length = STRIP.width * shown;
    const size = Phaser.Math.Linear(ROLL.from, ROLL.to, shown);
    const top = FLOOR - STRIP.height / 2;
    strip.clear();
    // Hasta dónde va a llegar.
    strip.fillStyle(COLORS.flour, 0.14);
    strip.fillRoundedRect(LEFT, top, STRIP.width, STRIP.height, 6);
    strip.fillStyle(PAPER).fillRect(LEFT, top, length, STRIP.height);
    strip.lineStyle(2, PERFORATION);
    for (let x = STRIP.sheet; x < length; x += STRIP.sheet) {
      for (let y = 5; y < STRIP.height - 4; y += 8) {
        strip.lineBetween(LEFT + x, top + y, LEFT + x, top + y + 4);
      }
    }
    strip.lineStyle(INK_WIDTH, COLORS.ink).strokeRect(LEFT, top, length, STRIP.height);
    roll
      .setPosition(LEFT + length, FLOOR - 6)
      .setScale(size / roll.width)
      .setRotation(length / (ROLL.to / 2));
  };
  draw(0, 0);
  scene.events.on(Phaser.Scenes.Events.UPDATE, draw);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
    scene.events.off(Phaser.Scenes.Events.UPDATE, draw),
  );
}
