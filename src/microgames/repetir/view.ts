import type * as Phaser from 'phaser';
import cloudUrl from '../aguantar/assets/aguantar_nube.webp';
import { COLORS } from '../../config';
import { dots, PAINT, Stage, type G } from '../stage';
import blueUrl from './assets/repetir_azul.webp';
import goldUrl from './assets/repetir_mostaza.webp';
import redUrl from './assets/repetir_rojo.webp';
import greenUrl from './assets/repetir_verde.webp';
import { SINGERS, type Choir } from './logic';

const ART = {
  'repetir-nube': cloudUrl,
  'repetir-0': redUrl,
  'repetir-1': blueUrl,
  'repetir-2': goldUrl,
  'repetir-3': greenUrl,
};
/** El calzoncillo y la altura distinguen a cada uno, que el sitio puede cambiar. */
const HEIGHTS = [236, 222, 230, 216];
const FEEDBACK_MS = 260;

export const preloadChoir = (scene: Phaser.Scene) => Stage.load(scene, ART, 'paper');

export class ChoirView extends Stage {
  private readonly singers: {
    body: Phaser.GameObjects.Container;
    cloud: Phaser.GameObjects.Image;
    ring: G;
    size: () => number;
  }[];
  private readonly score: G;

  constructor(
    scene: Phaser.Scene,
    area: Phaser.Geom.Rectangle,
    private readonly game: Choir,
  ) {
    super(scene, area, ART);
    this.room('paper', 0xa06a7c, area.height - 58);
    this.singers = HEIGHTS.map((tall, i) => {
      const body = this.group(0, area.height - 40);
      const singer = this.image(`repetir-${i}`, 0, 0, 1, body).setOrigin(0.5, 1);
      singer.setScale(tall / singer.height);
      const ring = this.graphics(body);
      const cloud = this.image('repetir-nube', 0, -84, 92, body);
      const note = this.graphics(body);
      drawNote(note, i);
      return { body, cloud, ring, size: this.entrance(i * 2, true) };
    });
    this.score = this.graphics();
  }

  draw(timeMs: number): void {
    const { game, area } = this;
    const { touched } = game;
    for (const [i, { body, cloud, ring, size }] of this.singers.entries()) {
      const pressed = touched?.butt === i && touched.agoMs < FEEDBACK_MS;
      const active = game.singing === i || (pressed && touched.right);
      const place = game.placeOf(i);
      const hop = Math.abs(place - Math.round(place)) * 60;
      body.setPosition(((place + 0.5) * area.width) / SINGERS, area.height - 40 - hop);
      // Cantando tiembla; esperando, respira cada uno a su aire.
      const beat = active ? Math.sin(timeMs / 22) * 0.05 : Math.sin(timeMs / 380 + i * 1.7) * 0.012;
      body.setScale((1 + beat) * size(), (1 - beat) * size());
      cloud.setVisible(active);
      body.getAt<Phaser.GameObjects.Graphics>(3).setVisible(active);
      ring.clear();
      if (pressed && !touched.right) {
        ring
          .lineStyle(14, COLORS.ink)
          .lineBetween(-50, -140, 50, -40)
          .lineBetween(50, -140, -50, -40);
        ring
          .lineStyle(8, PAINT.red)
          .lineBetween(-50, -140, 50, -40)
          .lineBetween(50, -140, -50, -40);
      }
    }
    // Al cantar se cuentan las notas; al repetir, las acertadas.
    const answering = game.phase === 'answer';
    const g = this.score.clear();
    dots(
      g,
      area.width / 2,
      30,
      game.song.length,
      answering ? game.sung : game.heard,
      answering ? PAINT.green : PAINT.gold,
    );
  }
}

/** Una nota, más alta cuanto más agudo canta. */
function drawNote(g: G, pitch: number): void {
  const y = -250 - pitch * 5;
  g.fillStyle(COLORS.ink).fillEllipse(-6, y, 20, 15);
  g.lineStyle(5, COLORS.ink)
    .lineBetween(3, y, 3, y - 28)
    .lineBetween(3, y - 28, 15, y - 20);
}
