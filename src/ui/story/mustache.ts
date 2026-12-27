/**
 * Pansin habla moviendo el bigote. No hay un dibujo por gesto: del suyo se saca el bigote, se pinta piel debajo
 * y, al hablar, sube y baja con cada sílaba y deja ver la boca. Callado, se ve igual que siempre.
 */
import * as Phaser from 'phaser';
import type { Mouth } from '../../audio/talk';
import { COLORS } from '../../config';
import type { Rect } from '../coords';
import { mustacheMask, shave } from './mustacheMask';

type Face = Rect & { line: number; cheek?: readonly (readonly [number, number])[] };

/** Con el libro, la punta del bigote tapa el borde de la cara: por dónde sigue la mejilla, de arriba abajo. */
const READING: Face = {
  x: 90,
  y: 150,
  width: 160,
  height: 66,
  line: 2.2,
  cheek: [
    [106, 167],
    [104.5, 179],
    [106, 190],
    [112, 203],
  ],
};
/** Por dónde buscar el bigote en cada dibujo, en píxeles de la imagen, y lo gordo de su contorno. */
const FACES: Readonly<Record<string, Face>> = {
  pansin_tranquilo: { x: 66, y: 84, width: 100, height: 46, line: 1.5 },
  pansin_historia: { x: 50, y: 130, width: 150, height: 70, line: 2.2 },
  historia_pansin_drama: { x: 100, y: 130, width: 150, height: 70, line: 2.2 },
  historia_pansin_barriga: { x: 60, y: 130, width: 150, height: 70, line: 2.2 },
  historia_pansin_libro: READING,
  historia_pansin_libro_mira: READING,
  historia_pansin_bano: { x: 100, y: 190, width: 230, height: 100, line: 3 },
};
const MOUTH = 0x5a1a16;
/** Cuánto sube, se encoge y se ladea con la boca abierta del todo; lo primero, en altos de bigote. */
const MOVE = { lift: 0.34, squash: 0.18, tilt: 7, tiltMs: 85 };

interface Cut {
  shaved: string;
  mustache: string;
  /** El centro y el tamaño del bigote en la imagen entera. */
  box: Rect;
}

/** Quita lo que quede por fuera de la mejilla y le devuelve su contorno. */
function drawCheek(
  g: CanvasRenderingContext2D,
  left: number,
  cheek: readonly (readonly [number, number])[],
): void {
  const outline = new Path2D();
  for (const [x, y] of cheek) outline.lineTo(x, y);
  const outside = new Path2D(outline);
  outside.lineTo(left, cheek.at(-1)![1]);
  outside.lineTo(left, cheek[0]![1]);
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.fill(outside);
  g.restore();
  g.strokeStyle = '#1e130f';
  g.lineWidth = 5;
  g.lineCap = g.lineJoin = 'round';
  g.stroke(outline);
}

function cut(scene: Phaser.Scene, texture: string): Cut {
  const { x, y, width, height, line, cheek } = FACES[texture]!;
  const [shaved, mustache] = [`${texture}-afeitado`, `${texture}-bigote`];
  if (!scene.textures.exists(shaved)) {
    const image = scene.textures.get(texture).getSourceImage() as HTMLImageElement;
    const face = scene.textures.createCanvas(shaved, image.width, image.height)!;
    face.context.drawImage(image, 0, 0);
    const pixels = face.context.getImageData(x, y, width, height);
    const mask = mustacheMask(pixels.data, width, height, line);

    const only = new ImageData(new Uint8ClampedArray(pixels.data), width, height);
    let [left, top, right, bottom] = [width, height, 0, 0];
    mask.forEach((value, i) => {
      if (!value) {
        only.data[i * 4 + 3] = 0;
        return;
      }
      const [px, py] = [i % width, Math.floor(i / width)];
      left = Math.min(left, px);
      right = Math.max(right, px + 1);
      top = Math.min(top, py);
      bottom = Math.max(bottom, py + 1);
    });
    const piece = scene.textures.createCanvas(mustache, right - left, bottom - top)!;
    piece.context.putImageData(only, -left, -top);
    piece.refresh();
    piece.customData = { x: x + left, y: y + top, width: right - left, height: bottom - top };

    shave(pixels.data, width, height, mask);
    face.context.putImageData(pixels, x, y);
    if (cheek) drawCheek(face.context, x, cheek);
    face.refresh();
  }
  return { shaved, mustache, box: scene.textures.get(mustache).customData as Rect };
}

/**
 * Le pone a `image` un bigote que se mueve. Hay que llamarla nada más crearla, para que quede justo encima; la
 * sigue a donde vaya y desaparece con ella. Si el dibujo no tiene bigote conocido, no hace nada.
 */
export function moveMustache(
  scene: Phaser.Scene,
  image: Phaser.GameObjects.Image,
  mouth: () => Mouth | null,
): void {
  const texture = image.texture.key;
  if (!(texture in FACES)) return;
  const { shaved, mustache, box } = cut(scene, texture);
  image.setTexture(shaved);
  const lips = scene.add.ellipse(0, 0, box.width * 0.3, box.height, MOUTH);
  lips.setStrokeStyle(Math.max(2, box.width * 0.03), COLORS.ink);
  const piece = scene.add.image(0, 0, mustache);

  const follow = () => {
    const { open, ms } = mouth() ?? { open: 0, ms: 0 };
    const { scaleX, scaleY } = image;
    const x = image.x + (box.x + box.width / 2 - image.displayOriginX) * scaleX;
    const at = (py: number) => image.y + (py - image.displayOriginY) * scaleY;
    for (const part of [lips, piece]) {
      part.setDepth(image.depth).setAlpha(image.alpha).setVisible(image.visible);
    }
    lips
      .setVisible(image.visible && open > 0.08)
      .setPosition(x, at(box.y + box.height * 0.88))
      .setScale(scaleX * (0.8 + 0.2 * open), scaleY * open * 0.62);
    piece
      .setPosition(x, at(box.y + box.height * (0.5 - MOVE.lift * open)))
      .setScale(scaleX * (1 + 0.05 * open), scaleY * (1 - MOVE.squash * open))
      .setAngle(Math.sin(ms / MOVE.tiltMs) * MOVE.tilt * open);
  };
  follow();
  const { UPDATE } = Phaser.Scenes.Events;
  scene.events.on(UPDATE, follow);
  image.once(Phaser.GameObjects.Events.DESTROY, () => {
    scene.events.off(UPDATE, follow);
    lips.destroy();
    piece.destroy();
  });
}
