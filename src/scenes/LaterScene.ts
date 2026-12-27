import * as Phaser from 'phaser';
import { LATER_READY } from './laterReady';
import { loadLater } from './PreloadScene';

/**
 * Va trayendo los jefes y los finales mientras se juega, para no hacer esperar al abrir. No dibuja nada. Quien los
 * necesite mira `LATER_READY` y, si aún no están, espera.
 */
export class LaterScene extends Phaser.Scene {
  static readonly KEY = 'later';

  constructor() {
    super(LaterScene.KEY);
  }

  preload(): void {
    // De pocos en pocos: lo que se está jugando va primero.
    this.load.maxParallelDownloads = 3;
    loadLater(this);
  }

  create(): void {
    this.registry.set(LATER_READY, true);
    this.scene.stop();
  }
}
