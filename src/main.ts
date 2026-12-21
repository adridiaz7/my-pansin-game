import * as Phaser from 'phaser';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH } from './config';
import { es } from './i18n/es';
import { attachScreen } from './platform/screen';
import { BootScene } from './scenes/BootScene';
import { PreloadScene } from './scenes/PreloadScene';
import { ShopScene } from './scenes/ShopScene';
import { InputManager } from './ui/InputManager';

const container = document.getElementById('game');
const rotateNotice = document.getElementById('rotate-notice');
if (!container || !rotateNotice) throw new Error('Faltan elementos en index.html');

// Las franjas que deja el lienzo llevan el color del fondo.
document.body.style.background = BACKGROUND_COLOR;
rotateNotice.textContent = es.rotateDevice;

const input = new InputManager();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: container,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: BACKGROUND_COLOR,
  pixelArt: true,
  roundPixels: true,
  // El escalado lo calcula platform/screen.ts sobre píxeles físicos.
  scale: { mode: Phaser.Scale.NONE },
  // La entrada la gestiona ui/InputManager, no Phaser.
  input: { keyboard: false, mouse: false, touch: false, gamepad: false },
  scene: [BootScene, PreloadScene, ShopScene],
});
game.registry.set('input', input);

game.events.once(Phaser.Core.Events.READY, () => {
  input.attach(game.canvas);
  attachScreen(game, {
    container,
    rotateNotice,
    onBlockedChange: (blocked) => input.setBlocked(blocked),
  });
});

// Gancho para los tests en navegador; Vite lo elimina del build final.
if (import.meta.env.DEV) {
  Object.assign(window, { __pansin: { game, input } });
}
