import * as Phaser from 'phaser';

/** Configuración mínima antes de la pantalla de carga. Aún no necesita ningún asset. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    this.scene.start('preload');
  }
}
