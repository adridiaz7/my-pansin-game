import * as Phaser from 'phaser';
import rollUrl from '../../assets/sprites/rollo.webp';
import { ROLL_TEXTURE } from '../ui/day/reputationRoll';
import { FONT_FILES } from '../ui/fonts';
import { NIGHT } from '../ui/LoadingRoll';

/** Lo mínimo para dibujar la pantalla de carga: el rollo y las letras. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    this.cameras.main.setBackgroundColor(NIGHT);
    this.load.image(ROLL_TEXTURE, rollUrl);
    for (const { family, url, weight } of FONT_FILES) {
      this.load.font(family, url, 'woff2', { weight });
    }
  }

  create(): void {
    this.scene.start('preload');
  }
}
