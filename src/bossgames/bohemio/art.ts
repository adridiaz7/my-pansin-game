/**
 * Los dibujos de «Pollo a la fuga»: el muslo, el pollo, el cubo, el hornillo y la mata de pelo (imágenes de
 * `tools/objetos/jefe_bohemio_*`). Los pelos sueltos, el aceite y el resto de efectos se pintan en la vista.
 */
import type * as Phaser from 'phaser';
import drumstickUrl from '../../../assets/sprites/jefe_bohemio_muslo.webp';
import hairUrl from '../../../assets/sprites/jefe_bohemio_pelo.webp';
import chickenUrl from '../../../assets/sprites/jefe_bohemio_pollo.webp';
import bucketUrl from '../../../assets/sprites/jefe_bohemio_cubo.webp';
import stoveUrl from '../../../assets/sprites/jefe_bohemio_hornillo.webp';
import { addFrontTexture, addHollowTexture } from '../../ui/cutTexture';
import { PAN } from './layout';

const DRUMSTICK = 'bohemio-muslo';
const CHICKEN = 'bohemio-pollo';
const HAIR = 'bohemio-pelo';
const BUCKET_ART = 'bohemio-cubo';
const BUCKET_HOLLOW = 'bohemio-cubo-boca-abajo';
const BUCKET_FRONT = 'bohemio-cubo-delante';
const STOVE = 'bohemio-hornillo';

/** En píxeles del archivo del cubo (248×238): la boca por dentro. */
const MOUTH = { cx: 124, cy: 40, rx: 103, ry: 27 };
const BUCKET_HEIGHT = 238;
/** Dónde queda el aceite respecto al centro de la imagen del hornillo, ya en espejo. */
const OIL = { x: 12, y: -27 };
/** El pollo apoya los pies aquí, bajo su centro. */
const FEET = 50;

export function preloadChicken(scene: Phaser.Scene): void {
  scene.load.image(DRUMSTICK, drumstickUrl);
  scene.load.image(CHICKEN, chickenUrl);
  scene.load.image(BUCKET_ART, bucketUrl);
  scene.load.image(STOVE, stoveUrl);
  scene.load.image(HAIR, hairUrl);
}

/** La mata de pelo que cae en el cubo, centrada en el origen. */
export const addHair = (scene: Phaser.Scene) => scene.add.image(0, 0, HAIR);

/** Un muslo frito, centrado en (x, y). Se guarda al doble: a tamaño 1 va a media escala. */
export const addDrumstick = (scene: Phaser.Scene, x = 0, y = 0, size = 1) =>
  scene.add.image(x, y, DRUMSTICK).setScale(size / 2);

/** El hornillo con la sartén, con el mango hacia la izquierda y el aceite en `PAN`. */
export const addStove = (scene: Phaser.Scene) =>
  scene.add
    .image(PAN.x - OIL.x, PAN.y - 3 - OIL.y, STOVE)
    .setScale(0.5)
    .setFlipX(true);

/**
 * Las tres caras del cubo: entero (va detrás de lo que lleva), solo lo que tapa lo de dentro, y con el
 * hueco en sombra para ponerlo boca abajo.
 */
export const bucketTextures = (scene: Phaser.Scene) => ({
  whole: BUCKET_ART,
  front: addFrontTexture(scene, BUCKET_ART, BUCKET_FRONT, MOUTH),
  hollow: addHollowTexture(scene, BUCKET_ART, BUCKET_HOLLOW, MOUTH),
});

/** El cubo, con el centro de la boca en (0, 0). */
export function addBucket(scene: Phaser.Scene, key: string): Phaser.GameObjects.Image {
  return scene.add
    .image(0, 0, key)
    .setOrigin(0.5, MOUTH.cy / BUCKET_HEIGHT)
    .setScale(0.5);
}

export type Mood = 'run' | 'squirm' | 'pinned';

/** El pollo entero. Va en una caja: moverla y girarla no le quita la pose. */
export const addRunner = (scene: Phaser.Scene) =>
  scene.add.container(0, 0, [scene.add.image(0, FEET, CHICKEN).setOrigin(0.5, 1).setScale(0.5)]);

/**
 * Solo hay un dibujo: la vida la ponen el balanceo y los achuchones desde los pies, siempre encogiendo.
 * `step`: por dónde va la zancada.
 */
export function poseRunner(runner: Phaser.GameObjects.Container, step: number, mood: Mood): void {
  const art = runner.first as Phaser.GameObjects.Image;
  const beat = Math.abs(Math.cos(step));
  const [lean, squash, pinch] = {
    run: [Math.sin(step) * 0.12, 0.08 * beat, 0.04 * (1 - beat)],
    squirm: [Math.sin(step * 2) * 0.16, 0.1 * (1 - beat), 0.08 * beat],
    pinned: [0, 0.03 * beat, 0],
  }[mood] as [number, number, number];
  art.setRotation(lean).setScale(0.5 * (1 - pinch), 0.5 * (1 - squash));
}
