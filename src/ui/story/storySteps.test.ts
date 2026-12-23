import { describe, expect, it } from 'vitest';
import { es } from '../../i18n/es';
import { isInside } from '../coords';
import { SKIP_BUTTON, TEXT_BOX } from './storyLayout';
import {
  PANSIN_STORY_TEXTURE,
  SHOP_COUNTER_TEXTURE,
  STORY_PANEL_TEXTURES,
  STORY_STEPS,
  STORY_WALL_TEXTURE,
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
      'Pues ya sabes. ¡ME CAGO!',
    ]);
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
      expect(textures).toEqual([STORY_WALL_TEXTURE, PANSIN_STORY_TEXTURE, SHOP_COUNTER_TEXTURE]);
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

  it('ningún ruido queda debajo del botón de saltar', () => {
    for (const step of STORY_STEPS) {
      if (step.kind !== 'show') continue;
      for (const sound of step.sounds ?? []) expect(isInside(sound, SKIP_BUTTON)).toBe(false);
    }
  });
});
