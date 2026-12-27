import type * as Phaser from 'phaser';
import type { Mouth } from '../../audio/talk';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, MAX_GAME_WIDTH, RENDER_SCALE } from '../../config';
import { es } from '../../i18n/es';
import { SHOUT } from '../fonts';
import { ART } from '../story/anocheLayout';
import { TEACHER, TEACHER_TAIL } from '../story/storyLayout';
import { PANSIN_POSES } from '../story/storySteps';
import { addText } from '../text';
import { RESTART_BUTTON, RESTART_CONFIRM } from './panelLayout';
import { button, signText } from './panelParts';
import { drawFact, drawPansin, drawRansom, drawSpeech } from './paperArt';

/** De medio cuerpo: el que se asoma al mostrador. */
export const PANSIN_TEXTURE = 'pansin_tranquilo';

const SIGN = { y: 48, width: 460, height: 90 };
/** De dónde cuelga: dos cuerdas hasta el techo. */
const ROPE = { inset: 90, width: 6, color: 0xa8794a };
const FACTS = { y: 152, height: 74, gap: 18, widths: { coin: 232, plain: 150 } };
const RANSOM = { y: 234, width: 400, height: 66 };
const SPEECH = { width: 460, height: 106, y: 306 };

/** Un dato de los que hay que saber hoy. */
export interface Fact {
  value: string;
  label: string;
  /** Son monedas. */
  coin?: boolean;
}

/** Pansin presenta el día bajo un cartel, o se despide al acabar la semana. Devuelve cómo quitarlo. */
export function showPansinPanel(
  scene: Phaser.Scene,
  depth: number,
  content: {
    title: string;
    facts: readonly Fact[];
    /** Lo que hay en el bote y lo que piden. */
    ransom?: { pot: number; price: number };
    /** Lo que dice Pansin; sin frase, no está y todo va centrado. */
    speech?: string;
    action: 'open' | 'restart' | 'confirm';
    /** Su boca mientras lo dice. */
    mouth: () => Mouth | null;
  },
): () => void {
  const { title, facts, ransom, speech, action, mouth } = content;
  // Con él a la derecha, lo demás se corre a la izquierda.
  const middle = speech === undefined ? GAME_WIDTH / 2 : 430;
  const back = scene.add
    .graphics()
    .fillStyle(COLORS.outline, 0.6)
    .fillRect(-(MAX_GAME_WIDTH - GAME_WIDTH) / 2, 0, MAX_GAME_WIDTH, GAME_HEIGHT);
  const signMiddle = SIGN.y + SIGN.height / 2;
  for (const side of [-1, 1]) {
    const x = middle + side * (SIGN.width / 2 - ROPE.inset) - ROPE.width / 2;
    back.fillStyle(COLORS.ink).fillRect(x - 2, 0, ROPE.width + 4, signMiddle);
    back.fillStyle(ROPE.color).fillRect(x, 0, ROPE.width, signMiddle);
  }
  const objects: Phaser.GameObjects.GameObject[] = [
    back,
    scene.add.image(middle, signMiddle, ART.planks.pansin).setScale(1 / RENDER_SCALE),
    addText(scene, middle, signMiddle, title, {
      ...SHOUT,
      fontSize: `${title.length > 10 ? 44 : 62}px`,
      color: COLORS.text,
      stroke: '#1e130f',
      strokeThickness: 11,
      padding: { x: 8, y: 4 },
    }).setOrigin(0.5),
  ];

  const { y, height, gap, widths } = FACTS;
  const widthOf = ({ coin }: Fact) => (coin ? widths.coin : widths.plain);
  const total = facts.reduce((sum, fact) => sum + widthOf(fact) + gap, -gap);
  let x = middle - total / 2;
  for (const fact of facts) {
    const width = widthOf(fact);
    const { value, label, coin = false } = fact;
    objects.push(...drawFact(scene, { x, y, width, height }, value, label, coin));
    x += width + gap;
  }
  if (ransom) {
    const { width } = RANSOM;
    // Sin nada encima, sube a su sitio.
    const at = { ...RANSOM, x: middle - width / 2, y: facts.length ? RANSOM.y : 194 };
    objects.push(...drawRansom(scene, at, ransom.pot, ransom.price));
  }

  if (speech !== undefined) {
    objects.push(
      drawPansin(scene, TEACHER, PANSIN_POSES.calm, mouth),
      ...drawSpeech(scene, { ...SPEECH, x: middle - SPEECH.width / 2 }, TEACHER_TAIL, speech, 25),
    );
  }

  const buttons = {
    open: [],
    restart: [[RESTART_BUTTON, es.day.restart, true]],
    confirm: [
      [RESTART_CONFIRM.erase, es.save.erase, false],
      [RESTART_CONFIRM.cancel, es.save.cancel, true],
    ],
  } as const;
  if (action === 'open') {
    objects.push(
      signText(scene, middle, speech === undefined ? 340 : 470, es.day.open, 32).setColor(
        '#e0c060',
      ),
    );
  }
  for (const [rect, label, main] of buttons[action]) {
    const { back: box, text } = button(scene, rect, label, main);
    objects.push(box, text);
  }
  for (const object of objects) (object as Phaser.GameObjects.Image).setDepth(depth);
  return () => {
    for (const object of objects) object.destroy();
  };
}
