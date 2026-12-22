import * as Phaser from 'phaser';
import shopWallUrl from '../../assets/backgrounds/tienda_pared.webp';
import abuelaUpsetUrl from '../../assets/sprites/abuela_alterado.png';
import abuelaAngryUrl from '../../assets/sprites/abuela_enfadado.png';
import abuelaCalmUrl from '../../assets/sprites/abuela_tranquilo.png';
import type { PreviewClient } from '../dev/clientFromUrl';
import { COLORS, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { es } from '../i18n/es';
import { abuela } from '../ui/client/clients/abuela';
import { followSafeZone } from '../ui/safeZone';
import { addText } from '../ui/text';
import { SHOP_WALL } from './ShopScene';

const BAR = { width: 320, height: 16 };

/** Carga los assets comunes y muestra el progreso. */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('preload');
  }

  preload(): void {
    followSafeZone(this);
    const x = (GAME_WIDTH - BAR.width) / 2;
    const y = GAME_HEIGHT / 2;
    addText(this, GAME_WIDTH / 2, y - 24, es.loading, {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: COLORS.text,
    }).setOrigin(0.5);
    const bar = this.add.graphics();
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      bar
        .clear()
        .fillStyle(COLORS.counterEdge)
        .fillRect(x, y, BAR.width * progress, BAR.height);
    });
    this.load.image(SHOP_WALL, shopWallUrl);
    this.load.image(abuela.sprites.calm, abuelaCalmUrl);
    this.load.image(abuela.sprites.upset, abuelaUpsetUrl);
    this.load.image(abuela.sprites.angry, abuelaAngryUrl);
    const preview = this.registry.get('previewClient') as PreviewClient | undefined;
    for (const { key, url } of preview?.images ?? []) this.load.image(key, url);
  }

  create(): void {
    this.scene.start('shop');
  }
}
