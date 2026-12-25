import * as Phaser from 'phaser';
import type { ProductId } from '../core/recipes';
import { allMicrogames } from '../microgames/registry';
import type { Difficulty } from '../microgames/types';
import { openMicrogame } from '../scenes/MicrogameScene';

/**
 * Página de prueba: `?microgame=<id>&difficulty=2` juega ese microjuego una y otra vez.
 * También admite `product`, `variant`, `speed`, `seed`, `rush=1` y `zona=jefe`.
 */
export function playFromUrl(game: Phaser.Game): void {
  const params = new URLSearchParams(location.search);
  const id = params.get('microgame');
  if (!id) return;
  const definition = allMicrogames.find((item) => item.id === id);
  if (!definition) {
    console.error(`No existe el microjuego "${id}"`);
    return;
  }
  let product: ProductId | undefined;
  if (definition.kind === 'step') {
    product = (params.get('product') ?? definition.products[0]) as ProductId;
    if (!definition.products.includes(product)) {
      console.error(`El microjuego "${id}" no sabe preparar "${product}"`);
      return;
    }
  }
  const difficulty = Phaser.Math.Clamp(Number(params.get('difficulty') ?? 1), 1, 3) as Difficulty;
  const variant = params.get('variant');
  let round = 0;
  const play = () =>
    openMicrogame(game, {
      definition,
      ...(product && { product }),
      difficulty,
      speed: Number(params.get('speed') ?? 1),
      zone: params.get('zona') === 'jefe' ? 'boss' : params.get('rush') === '1' ? 'rush' : 'normal',
      // Cada ronda cambia de semilla, siempre en el mismo orden.
      seed: `${params.get('seed') ?? 'prueba'}-${round++}`,
      ...(variant !== null && { variant: Number(variant) }),
      // En el siguiente fotograma: la escena todavía se está cerrando.
      onResult: () => game.events.once(Phaser.Core.Events.POST_STEP, play),
    });
  const waitForShop = () => {
    if (!game.scene.isActive('shop')) return;
    game.events.off(Phaser.Core.Events.POST_STEP, waitForShop);
    play();
  };
  game.events.on(Phaser.Core.Events.POST_STEP, waitForShop);
}
