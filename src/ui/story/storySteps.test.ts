import { describe, expect, it } from 'vitest';
import { DAY, STORY } from '../../config';
import { es } from '../../i18n/es';
import { isInside } from '../coords';
import {
  BOOK,
  OPTION_BUBBLES,
  OPTION_BUTTONS,
  POINTERS,
  SKIP_BUTTON,
  STORY_CONTROLS,
  TEXT_BOX,
} from './storyLayout';
import { REPUTATION_ROLL } from '../day/reputationRoll';
import { CHIP } from '../day/chip';
import {
  EMPTY_SHOP_COUNTER_Y,
  EMPTY_SHOP_TEXTURE,
  LETTER_TEXTURE,
  PANSIN_POSES,
  READING_LAYERS,
  STORY_PANEL_TEXTURES,
  STORY_STEPS,
  type Layer,
  type StoryStep,
} from './storySteps';

const ids = STORY_STEPS.map(({ id }) => id);

describe('el guion de la historia', () => {
  it('sigue el orden del plan, de la entrada al último portazo', () => {
    expect(ids).toEqual([
      'toca',
      'anoche',
      'entrada',
      'bano-mira',
      'portazo',
      'mostrador',
      'vineta-1',
      'vineta-2',
      'vineta-3',
      'vuelta',
      'fin-libro',
      'oferta',
      'a-currar',
      'pedido',
      'reputacion',
      'objetivo',
      'racha',
      'paciencia',
      'huida',
      'carrera',
      'calma',
      'tras-la-puerta-1',
      'tras-la-puerta-2',
      'tras-la-puerta-3',
      'campanilla',
    ]);
  });

  it('dice los textos del guion al pie de la letra', () => {
    const texts = STORY_STEPS.flatMap((step) => ('text' in step && step.text ? [step.text] : []));
    expect(texts).toEqual([
      '…Ocupado.',
      '¡Putos críos cabezones! ¡Se la han llevado!',
      'Llegaron de noche, antes de que pudiera rellenarle el croissant. Treparon como putas arañas, joder.',
      'Quise salvar a mi amorcito, pero el lado oscuro ganó esa batalla.',
      '¡Y ahora me piden un pastón! Veintiséis millones de peñipuntos…',
      'Joder, siete días… y yo sin poder salir del váter.',
      'Y ya está. Vaya mierda de final.',
      'Oye, chaval… ¿Te importaría ayudarme?',
      'Me la suda, a currar.',
      '¿Ves esto? Es la reputación de la tienda. Si la cagas, se pierde. Y sin papel, nos vamos a la mierda.',
      'Dos millones de peñipuntos al día… Sí, la inflación está fatal. Tienes tres minutos, después cerramos. No estoy para tanto trote.',
      '¿Ya las tienes? Pues no pares: cada pedido sin cagarla paga más. Si fallas, a tomar por culo la racha.',
      'Al que espera se le va poniendo roja la cara. Si se cabrea, se pira.',
      'Ale, pues ya sabes. ¡ME CAGO!',
      'Mi pobre Eloise, qué pena más grande.',
      'Ella me hacía el café por las mañanas. Negro como su bigote.',
      'Ayúdame a traerla de vuelta. …Y también papel. Sobre todo papel.',
    ]);
  });

  it('Pansin cambia de pose en los momentos dramáticos y con los retortijones', () => {
    const pose = (id: string) => {
      const step = STORY_STEPS.find((candidate) => candidate.id === id)!;
      const layers = 'layers' in step ? step.layers : [];
      return layers.flatMap((layer) =>
        layer.kind === 'sprite' && Object.values(PANSIN_POSES).includes(layer.texture)
          ? [layer.texture]
          : [],
      );
    };
    expect(pose('bano-mira')).toEqual([PANSIN_POSES.toilet]);
    expect(pose('mostrador')).toEqual([PANSIN_POSES.drama]);
    expect(pose('vuelta')).toEqual([PANSIN_POSES.reading]);
    expect(pose('oferta')).toEqual([PANSIN_POSES.looking, PANSIN_POSES.reading]);
    expect(pose('a-currar')).toEqual([PANSIN_POSES.looking]);
    expect(pose('huida')).toEqual([PANSIN_POSES.belly]);
  });

  it('la carta baja de donde estaba al mirarte', () => {
    const letter = (id: string) => {
      const step = STORY_STEPS.find((candidate) => candidate.id === id)!;
      const layers = 'layers' in step ? step.layers : [];
      return layers.find((layer) => layer.kind === 'sprite' && layer.texture === LETTER_TEXTURE)!;
    };
    const reading = READING_LAYERS.find(({ texture }) => texture === LETTER_TEXTURE)!;
    const lowered = letter('bano-mira') as Extract<Layer, { kind: 'sprite' }>;
    expect(lowered.fromY).toBe(reading.y);
    expect(lowered.y).toBeGreaterThan(reading.y);
  });

  it('tras las viñetas sigue en el mostrador, con el libro en sus manos', () => {
    const layersOf = (id: string) =>
      (STORY_STEPS.find((candidate) => candidate.id === id) as { layers: Layer[] }).layers;
    for (const id of ['vuelta', 'fin-libro', 'oferta', 'a-currar']) {
      const layers = layersOf(id);
      expect(layers[0]).toMatchObject({ kind: 'backdrop', texture: EMPTY_SHOP_TEXTURE });
      // Siempre en el mismo sitio y con el libro: solo cambian los ojos.
      const pansin = layers.filter((layer) => layer.kind === 'sprite');
      const [first] = layersOf('vuelta').filter((layer) => layer.kind === 'sprite');
      for (const { texture, x, y } of pansin) {
        expect({ x, y }, id).toEqual({ x: first!.x, y: first!.y });
        expect([PANSIN_POSES.reading, PANSIN_POSES.looking]).toContain(texture);
      }
      // El dibujo está cortado por la cintura: el mostrador tiene que taparlo.
      const [{ y }] = pansin as [Extract<Layer, { kind: 'sprite' }>];
      expect(y).toBeGreaterThan(EMPTY_SHOP_COUNTER_Y);
    }
    expect(layersOf('fin-libro').some(({ kind }) => kind === 'turningPage')).toBe(true);
    // El plano se aleja desde la última viñeta, y mientras tanto un toque no se salta el texto.
    const back = STORY_STEPS.find(({ id }) => id === 'vuelta') as { guardMs: number };
    expect(back).toMatchObject({ zoomOut: STORY_PANEL_TEXTURES[2] });
    expect(back.guardMs).toBeGreaterThan(STORY.zoomOutMs);
  });

  it('ni el texto ni las respuestas tapan el libro, y la pregunta no le tapa la cara', () => {
    expect(BOOK.y + BOOK.height).toBeLessThan(TEXT_BOX.y);
    expect(BOOK.y + BOOK.height).toBeLessThan(OPTION_BUTTONS[0].y);
    const offer = STORY_STEPS.find((step) => step.kind === 'choice')!;
    // Su silueta no llega a x = 620.
    expect(offer.bubble!.rect.x).toBeGreaterThan(620);
    expect(offer.bubble!.rect.x + offer.bubble!.rect.width).toBeLessThanOrEqual(960);
    expect(offer.bubble!.rect.y).toBeGreaterThanOrEqual(SKIP_BUTTON.y + SKIP_BUTTON.height);
  });

  it('tras el portazo hay calma: en silencio, sin verle y con un solo ruido al final', () => {
    const calm = STORY_STEPS.slice(ids.indexOf('calma')) as Extract<StoryStep, { kind: 'show' }>[];
    for (const step of calm) {
      expect(step.layers, step.id).toEqual([
        { kind: 'backdrop', texture: EMPTY_SHOP_TEXTURE, y: 0 },
      ]);
    }
    const [silence, ...rest] = calm;
    expect(silence).toMatchObject({ autoMs: STORY.calm.silenceMs, fadeInMs: STORY.calm.fadeMs });
    expect([silence!.text, silence!.sounds]).toEqual([undefined, undefined]);
    // Un toque de más tras el portazo no puede saltársela.
    expect(silence!.guardMs).toBeGreaterThan(STORY.tapGuardMs);
    const bell = rest.pop()!;
    expect(bell.sounds!.map(({ text }) => text)).toEqual([es.story.sounds.bell]);
    expect(bell.fadeOutMs).toBeLessThan(bell.autoMs!);
    for (const step of rest) {
      const { rect } = step.bubble!;
      expect(isInside({ x: rect.x + rect.width, y: rect.y }, SKIP_BUTTON)).toBe(false);
      expect(step.sounds).toBeUndefined();
    }
  });

  it('cada respuesta es un bocadillo pequeño dentro de una zona cómoda para el dedo', () => {
    OPTION_BUBBLES.forEach((bubble, i) => {
      const zone = OPTION_BUTTONS[i]!;
      expect(zone.height).toBeGreaterThanOrEqual(80);
      expect(isInside(bubble, zone)).toBe(true);
      expect(isInside({ x: bubble.x + bubble.width, y: bubble.y + bubble.height }, zone)).toBe(
        true,
      );
    });
    const [no, bread] = OPTION_BUTTONS;
    expect(no.x + no.width).toBeLessThanOrEqual(bread.x);
  });

  it('ofrece las dos respuestas', () => {
    const offer = STORY_STEPS.find((step) => step.kind === 'choice');
    expect(offer).toMatchObject({ options: ['No, la verdad', 'Solo quiero comprar una baguette'] });
  });

  it('se aprende sirviendo un solo pedido, el de la abuela', () => {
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

  it('tras el mostrador, Pansin habla en la tienda de verdad y el mostrador le tapa las piernas', () => {
    for (const [id, wall, counter] of [
      ['mostrador', EMPTY_SHOP_TEXTURE, EMPTY_SHOP_TEXTURE],
      ['huida', EMPTY_SHOP_TEXTURE, EMPTY_SHOP_TEXTURE],
    ]) {
      const step = STORY_STEPS.find((candidate) => candidate.id === id)!;
      const textures = ('layers' in step ? step.layers : []).flatMap((layer) =>
        'texture' in layer ? [layer.texture] : [],
      );
      expect(textures.slice(0, 3)).toEqual([
        wall,
        expect.toSatisfy((texture) => Object.values(PANSIN_POSES).includes(texture)),
        counter,
      ]);
    }
  });

  it('el secuestro se cuenta con tres viñetas dibujadas, sin tapar el texto ni el botón de saltar', () => {
    const panels = STORY_STEPS.flatMap((step) =>
      ('layers' in step ? step.layers : []).filter((layer) => layer.kind === 'panel'),
    );
    expect(panels.map(({ texture }) => texture)).toEqual(STORY_PANEL_TEXTURES);
    for (const { rect } of panels) {
      expect(rect.y + rect.height).toBeLessThan(TEXT_BOX.y);
      expect(rect.x + rect.width).toBeLessThan(SKIP_BUTTON.x);
    }
  });

  it('lo que dice Pansin del objetivo y del cierre es verdad', () => {
    // Si esto falla, se ha cambiado el día en `config.ts`: hay que cambiar también la frase.
    expect([DAY.goal, DAY.durationMs]).toEqual([200, 3 * 60_000]);
  });

  it('explica el marcador señalándolo en su sitio de verdad, y la racha con el objetivo cumplido', () => {
    const lessons = STORY_STEPS.flatMap((step) =>
      step.kind === 'show' && step.lesson ? [step.lesson] : [],
    );
    expect(lessons.map(({ points }) => points)).toEqual(['reputation', 'goal', 'streak']);
    expect(lessons[1]).toMatchObject({ earned: 0, streak: null });
    expect(lessons[2]!.earned).toBe(DAY.goal);
    expect(lessons[2]!.streak).toBeGreaterThan(1);
    const { reputation, goal, streak } = POINTERS;
    const { x, y } = REPUTATION_ROLL;
    expect(isInside({ x, y }, reputation.light)).toBe(true);
    for (const { light } of [goal, streak]) {
      expect(light.x).toBeLessThanOrEqual(CHIP.x);
      expect(light.y + light.height).toBeGreaterThan(CHIP.y + CHIP.height);
    }
    // Ni la mano ni los botones de esa pantalla pisan lo que se señala.
    for (const { light, hand } of Object.values(POINTERS)) {
      expect(isInside(hand, light)).toBe(false);
      for (const { icon } of Object.values(STORY_CONTROLS.low)) {
        expect(isInside(icon, light)).toBe(false);
      }
    }
  });

  it('ningún ruido queda debajo del botón de saltar', () => {
    for (const step of STORY_STEPS) {
      if (step.kind !== 'show') continue;
      for (const sound of step.sounds ?? []) expect(isInside(sound, SKIP_BUTTON)).toBe(false);
    }
  });
});
