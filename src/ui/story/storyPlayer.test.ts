import { describe, expect, it } from 'vitest';
import { STORY } from '../../config';
import { createStoryPlayer, shouldPlayStory } from './storyPlayer';
import type { StoryStep } from './storySteps';

const STEPS: StoryStep[] = [
  {
    kind: 'show',
    id: 'ruidos',
    layers: [],
    sounds: [
      { text: 'uno', x: 0, y: 0 },
      { text: 'dos', x: 0, y: 0 },
      { text: 'tres', x: 0, y: 0 },
    ],
  },
  { kind: 'show', id: 'texto', layers: [], text: 'hola' },
  { kind: 'choice', id: 'oferta', layers: [], text: '¿?', options: ['a', 'b'] },
  {
    kind: 'guidedOrder',
    id: 'pedido',
    clients: ['abuela'],
    product: 'pan_rebanadas',
    hints: ['toca'],
  },
  { kind: 'show', id: 'fin', layers: [] },
];

/** Un reproductor colocado en un paso, ya pasada la guarda de toques. */
function playerAt(id: string) {
  const player = createStoryPlayer(STEPS);
  const next = () => {
    player.advance(STORY.tapGuardMs + STORY.soundStaggerMs * 3);
    if (player.step?.kind === 'guidedOrder') player.finishGuidedOrder();
    else player.tap(0);
  };
  while (player.step && player.step.id !== id) next();
  player.advance(STORY.tapGuardMs);
  return player;
}

describe('el reproductor de la historia', () => {
  it('un paso con `autoMs` avanza solo, y un toque lo salta a él y a nada más', () => {
    const steps: StoryStep[] = [
      { kind: 'show', id: 'calma', layers: [], autoMs: 2000 },
      { kind: 'show', id: 'voz', layers: [], text: 'hola' },
    ];
    const alone = createStoryPlayer(steps);
    alone.advance(1999);
    expect(alone.step?.id).toBe('calma');
    alone.advance(1);
    expect(alone.step?.id).toBe('voz');

    const tapped = createStoryPlayer(steps);
    tapped.advance(STORY.tapGuardMs);
    tapped.tap();
    tapped.tap();
    expect(tapped.step?.id).toBe('voz');
  });

  it('un paso puede pedir que se ignoren los toques más tiempo', () => {
    const player = createStoryPlayer([
      { kind: 'show', id: 'lento', layers: [], guardMs: 1200 },
      { kind: 'show', id: 'fin', layers: [] },
    ]);
    player.advance(1100);
    player.tap();
    expect(player.step?.id).toBe('lento');
    player.advance(100);
    player.tap();
    expect(player.step?.id).toBe('fin');
  });

  it('una escena no se pasa tocando: acaba cuando se lo dicen', () => {
    const player = createStoryPlayer([
      { kind: 'cutscene', id: 'escena' },
      { kind: 'show', id: 'fin', layers: [] },
    ]);
    player.advance(STORY.tapGuardMs);
    player.tap();
    expect(player.step?.id).toBe('escena');
    player.finishCutscene();
    expect(player.step?.id).toBe('fin');
    player.finishCutscene();
    expect(player.step?.id).toBe('fin');
  });

  it('las onomatopeyas salen de una en una', () => {
    const player = createStoryPlayer(STEPS);
    expect(player.visibleSounds).toBe(1);
    player.advance(STORY.soundStaggerMs);
    expect(player.visibleSounds).toBe(2);
    player.advance(STORY.soundStaggerMs * 10);
    expect(player.visibleSounds).toBe(3);
  });

  it('no avanza solo', () => {
    const player = createStoryPlayer(STEPS);
    player.advance(60_000);
    expect(player.step?.id).toBe('ruidos');
  });

  it('el primer toque enseña todos los ruidos y el siguiente avanza', () => {
    const player = createStoryPlayer(STEPS);
    player.advance(STORY.tapGuardMs);
    player.tap();
    expect(player.step?.id).toBe('ruidos');
    expect(player.visibleSounds).toBe(3);
    player.advance(STORY.tapGuardMs);
    player.tap();
    expect(player.step?.id).toBe('texto');
  });

  it('ignora los toques demasiado seguidos', () => {
    const player = playerAt('texto');
    player.tap();
    player.tap();
    expect(player.step?.id).toBe('oferta');
  });

  it('en la elección, tocar fuera de las respuestas no hace nada', () => {
    const player = playerAt('oferta');
    player.tap();
    expect(player.step?.id).toBe('oferta');
  });

  it.each([0, 1] as const)('la respuesta %i lleva al mismo sitio', (option) => {
    const player = playerAt('oferta');
    player.tap(option);
    expect(player.step?.id).toBe('pedido');
  });

  it('el pedido guiado no se pasa tocando: hay que servirlo', () => {
    const player = playerAt('pedido');
    player.tap();
    expect(player.step?.id).toBe('pedido');
    player.finishGuidedOrder();
    expect(player.step?.id).toBe('fin');
  });

  it('fuera del pedido guiado, darlo por servido no hace nada', () => {
    const player = playerAt('texto');
    player.finishGuidedOrder();
    expect(player.step?.id).toBe('texto');
  });

  it('tras el último paso se acaba, sin haberla saltado', () => {
    const player = playerAt('fin');
    player.tap();
    expect(player.step).toBeNull();
    expect(player.skipped).toBe(false);
  });

  it.each(['ruidos', 'oferta', 'pedido'])('se puede saltar en "%s", sin esperar', (id) => {
    const player = playerAt(id);
    player.skip();
    expect(player.step).toBeNull();
    expect(player.skipped).toBe(true);
  });
});

describe('cuándo sale la historia', () => {
  const start = { wanted: true, intro: true, day: 1, freePlay: false };

  it('al empezar el primer día', () => {
    expect(shouldPlayStory(start)).toBe(true);
  });

  it.each([{ wanted: false }, { intro: false }, { day: 2 }, { freePlay: true }])(
    'no sale con %o',
    (change) => {
      expect(shouldPlayStory({ ...start, ...change })).toBe(false);
    },
  );
});
