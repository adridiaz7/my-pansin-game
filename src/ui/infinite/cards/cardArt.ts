import type * as Phaser from 'phaser';
import type { CardId } from '../../../core/infinite/cards';
import type { DrawnClientId } from '../../../core/clients';
import type { MoodState } from '../../../core/patience';
import { CLIENT_ART } from '../../client/clients';
import { bake, INK, type C } from '../art';
import { toiletKey } from '../toiletArt';
import { blob, scatter, within } from './brush';
import { FACES, type Face } from './faces';
import {
  burnt,
  butt,
  crack,
  DISASTER,
  fish,
  foot,
  handprint,
  nose,
  slap,
  sneeze,
  sock,
  splat,
  stare,
  tongue,
} from './limbs';

/** La ilustración de cada carta: el mejor momento de su animación, con un cliente de modelo. Provisionales. */
export const CARD_ART = { width: 166, height: 88 };
export const cardArtKey = (id: CardId) => `carta_${id}`;

interface Scene {
  client?: DrawnClientId;
  mood?: MoodState;
  /** Centro, en píxeles de juego dentro del dibujo. */
  x: number;
  scale?: number;
  cracks?: readonly number[];
  draw(c: C, face: Face): void;
}

const SCENES: Readonly<Record<CardId, Scene>> = {
  mano: {
    client: 'abuela',
    x: 74,
    cracks: [112],
    draw: (c, face) => {
      handprint(c, face);
      slap(c, { ...face, x: face.x + 14 }, 0.45, 0);
    },
  },
  buche: {
    client: 'caballero',
    mood: 'angry',
    x: 88,
    cracks: [-116],
    draw: (c, face) => tongue(c, face, 0.24, 0, -14),
  },
  salpicadura: {
    client: 'monja',
    x: 88,
    draw: (c, face) => {
      splat(c, face, 1.6, 5, 0);
      blob(c, 120, -170, 13, 11, '#7b4a1f', 5);
      blob(c, 150, -120, 8, 7, '#7b4a1f', 4);
    },
  },
  estornudo: {
    client: 'luchador',
    mood: 'angry',
    x: 104,
    draw: (c, face) => sneeze(c, face, 0.24, 0.4),
  },
  ojo: {
    client: 'monja',
    mood: 'upset',
    x: 62,
    cracks: [120],
    draw: (c, face) => stare(c, face, 0.6, 0),
  },
  fontanero: {
    x: 92,
    scale: 0.36,
    draw: (c) => within(c, () => (c.translate(0, -74), fish(c, 0.98, 0))),
  },
  calcetin: {
    client: 'abuela',
    x: 92,
    cracks: [-122],
    draw: (c, face) => {
      sock(c, face.x, face.y + face.radius * 0.92, face.radius);
      foot(c, face, 0.6);
    },
  },
  arte: {
    client: 'alien',
    mood: 'upset',
    x: 58,
    cracks: [136],
    draw: (c) => {
      burnt(c, DISASTER.x + 12, DISASTER.y);
      nose(c, 0.7, 0);
    },
  },
  llevar: {
    client: 'gallina',
    x: 62,
    cracks: [-10],
    draw: (c) => {
      butt(c, 0.44, 0);
      burnt(c, 118, -110, 1, 0.6);
    },
  },
};

const COUNTER_Y = 74;

/** Con los clientes y el váter ya cargados; se hace una sola vez. */
export function bakeCardArt(scene: Phaser.Scene): void {
  const source = (key: string) => scene.textures.get(key).getSourceImage() as HTMLImageElement;
  for (const [id, { client, mood = 'calm', x, scale = 0.37, cracks = [], draw }] of Object.entries(
    SCENES,
  ) as [CardId, Scene][]) {
    bake(scene, cardArtKey(id), CARD_ART, 2, (c) => {
      const { width, height } = CARD_ART;
      c.beginPath();
      c.roundRect(0, 0, width, height, 8);
      c.clip();
      c.fillStyle = '#232453';
      c.fillRect(0, 0, width, height);
      for (let i = 0; i < 16; i++) {
        blob(c, scatter(i) * width, scatter(i + 40) * COUNTER_Y, 0.9, 0.9, '#f7dcc0');
      }
      const inScene = (paint: () => void) =>
        within(c, () => {
          c.translate(x, COUNTER_Y);
          c.scale(scale, scale);
          paint();
        });
      const counter = () => {
        c.fillStyle = '#5a5f97';
        c.fillRect(0, COUNTER_Y, width, height);
        c.fillStyle = INK;
        c.fillRect(0, COUNTER_Y, width, 1.5);
      };
      if (!client) {
        counter();
        const toilet = source(toiletKey(3));
        c.drawImage(toilet, x - 30, 16, 60, (60 * toilet.height) / toilet.width);
        inScene(() => draw(c, { x: 0, y: 0, eyes: 0, radius: 40 }));
        return;
      }
      const { sprites } = CLIENT_ART[client];
      const model = FACES[client];
      inScene(() => {
        c.drawImage(source(sprites[mood]), -132, -216);
        draw(c, {
          x: model.x - 132,
          y: model.y - 216,
          eyes: model.eyes - 216,
          radius: model.radius,
        });
      });
      counter();
      inScene(() => {
        for (const at of cracks) crack(c, at, 6, 1);
      });
    });
  }
}
