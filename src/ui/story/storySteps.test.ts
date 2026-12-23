import { describe, expect, it } from 'vitest';
import { DAY } from '../../config';
import { es } from '../../i18n/es';
import { isInside } from '../coords';
import { SKIP_BUTTON, TEXT_BOX } from './storyLayout';
import {
  LETTER_TEXTURE,
  PANSIN_POSES,
  SHOP_COUNTER_TEXTURE,
  STORY_PANEL_TEXTURES,
  STORY_STEPS,
  STORY_WALL_TEXTURE,
  type Layer,
} from './storySteps';

const ids = STORY_STEPS.map(({ id }) => id);

describe('el guion de la historia', () => {
  it('sigue el orden del plan, del negro al último portazo', () => {
    expect(ids).toEqual([
      'toca',
      'negro',
      'tienda',
      'bano-carta',
      'bano-mira',
      'portazo',
      'mostrador',
      'vineta-1',
      'vineta-2',
      'vineta-3',
      'vuelta',
      'oferta',
      'a-currar',
      'pedido',
      'reputacion',
      'objetivo',
      'racha',
      'huida',
      'portazo-final',
    ]);
  });

  it('dice los textos del guion al pie de la letra', () => {
    const texts = STORY_STEPS.flatMap((step) =>
      step.kind !== 'guidedOrder' && step.text ? [step.text] : [],
    );
    expect(texts).toEqual([
      '…Ocupado.',
      '¡Han secuestrado a mi amada!',
      'Fue anoche. Vinieron tres enanos cabezones.',
      'Lo oí todo, pero me estaba cagando vivo.',
      'Quieren una pasta. En siete días.',
      'Joder, siete días… y yo sin poder salir del váter.',
      '¡Eh, tú! ¿Te gustaría trabajar aquí?',
      'Me la suda, a currar.',
      'Ese rollo es tu reputación. Si la cagas, se gasta. Y sin papel, cerramos.',
      'Doscientas monedas al día. Y a los tres minutos, cierro.',
      '¿Ya las tienes? Pues no pares: cada pedido sin cagarla paga más. Si fallas, a tomar por culo la racha.',
      'Pues ya sabes. ¡ME CAGO!',
    ]);
  });

  it('Pansín cambia de pose en los momentos dramáticos y con los retortijones', () => {
    const pose = (id: string) => {
      const step = STORY_STEPS.find((candidate) => candidate.id === id)!;
      const layers = step.kind === 'guidedOrder' ? [] : step.layers;
      return layers.flatMap((layer) =>
        layer.kind === 'sprite' && Object.values(PANSIN_POSES).includes(layer.texture)
          ? [layer.texture]
          : [],
      );
    };
    expect(pose('bano-carta')).toEqual([PANSIN_POSES.toilet]);
    expect(pose('mostrador')).toEqual([PANSIN_POSES.drama]);
    expect(pose('vuelta')).toEqual([PANSIN_POSES.belly]);
    expect(pose('oferta')).toEqual([PANSIN_POSES.calm]);
    expect(pose('huida')).toEqual([PANSIN_POSES.belly]);
  });

  it('la carta baja de donde estaba al mirarte', () => {
    const letter = (id: string) => {
      const step = STORY_STEPS.find((candidate) => candidate.id === id)!;
      const layers = step.kind === 'guidedOrder' ? [] : step.layers;
      return layers.find((layer) => layer.kind === 'sprite' && layer.texture === LETTER_TEXTURE)!;
    };
    const reading = letter('bano-carta') as Extract<Layer, { kind: 'sprite' }>;
    const lowered = letter('bano-mira') as Extract<Layer, { kind: 'sprite' }>;
    expect(lowered.fromY).toBe(reading.y);
    expect(lowered.y).toBeGreaterThan(reading.y);
  });

  it('ofrece las dos respuestas', () => {
    const offer = STORY_STEPS.find((step) => step.kind === 'choice');
    expect(offer).toMatchObject({ options: ['No, la verdad', 'Para nada'] });
  });

  it('el pedido guiado es la abuela pidiendo pan en rebanadas', () => {
    expect(STORY_STEPS.filter((step) => step.kind === 'guidedOrder')).toEqual([
      {
        kind: 'guidedOrder',
        id: 'pedido',
        client: 'abuela',
        product: 'pan_rebanadas',
        hint: es.story.hint,
      },
    ]);
  });

  it('tras el mostrador, Pansín habla en la tienda de verdad y el mostrador le tapa las piernas', () => {
    for (const id of ['mostrador', 'vuelta', 'oferta', 'a-currar', 'huida']) {
      const step = STORY_STEPS.find((candidate) => candidate.id === id)!;
      const textures = (step.kind === 'guidedOrder' ? [] : step.layers).flatMap((layer) =>
        'texture' in layer ? [layer.texture] : [],
      );
      expect(textures.slice(0, 3)).toEqual([
        STORY_WALL_TEXTURE,
        expect.toSatisfy((texture) => Object.values(PANSIN_POSES).includes(texture)),
        SHOP_COUNTER_TEXTURE,
      ]);
    }
  });

  it('el secuestro se cuenta con tres viñetas dibujadas, sin tapar el texto ni el botón de saltar', () => {
    const panels = STORY_STEPS.flatMap((step) =>
      step.kind === 'guidedOrder' ? [] : step.layers.filter((layer) => layer.kind === 'panel'),
    );
    expect(panels.map(({ texture }) => texture)).toEqual(STORY_PANEL_TEXTURES);
    for (const { rect } of panels) {
      expect(rect.y + rect.height).toBeLessThan(TEXT_BOX.y);
      expect(rect.x + rect.width).toBeLessThan(SKIP_BUTTON.x);
    }
  });

  it('Pansín explica la reputación con el rollo a la vista', () => {
    const step = STORY_STEPS.find(({ id }) => id === 'reputacion')!;
    const kinds = step.kind === 'guidedOrder' ? [] : step.layers.map(({ kind }) => kind);
    expect(kinds).toContain('reputationRoll');
  });

  it('lo que dice Pansín del objetivo y del cierre es verdad', () => {
    // Si esto falla, se ha cambiado el día en `config.ts`: hay que cambiar también la frase.
    expect([DAY.goal, DAY.durationMs]).toEqual([200, 3 * 60_000]);
  });

  it('explica el objetivo y la racha con el marcador a la vista, y la racha después', () => {
    const board = (id: string) => {
      const step = STORY_STEPS.find((candidate) => candidate.id === id)!;
      const layers = step.kind === 'guidedOrder' ? [] : step.layers;
      return layers.find((layer) => layer.kind === 'board');
    };
    expect(board('objetivo')).toMatchObject({ earned: 0, streak: null });
    expect(board('racha')).toMatchObject({ earned: DAY.goal });
    expect((board('racha') as Extract<Layer, { kind: 'board' }>).streak).toBeGreaterThan(1);
  });

  it('ningún ruido queda debajo del botón de saltar', () => {
    for (const step of STORY_STEPS) {
      if (step.kind !== 'show') continue;
      for (const sound of step.sounds ?? []) expect(isInside(sound, SKIP_BUTTON)).toBe(false);
    }
  });
});
