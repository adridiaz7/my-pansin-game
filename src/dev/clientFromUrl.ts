import type { MoodState } from '../core/patience';
import type { ClientArt } from '../ui/client/clientArt';

/** Todos los dibujos de assets/sprites: un personaje nuevo aparece aquí sin tocar código. */
const FILES = import.meta.glob<string>('../../assets/sprites/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});
const URLS = new Map(
  Object.entries(FILES).map(([path, url]) => [path.split('/').pop()!.replace('.png', ''), url]),
);

const SUFFIX: Record<MoodState, string> = {
  calm: 'tranquilo',
  upset: 'alterado',
  angry: 'enfadado',
};

export interface PreviewClient {
  art: ClientArt;
  /** Imágenes que hay que cargar: clave de la textura y dirección. */
  images: { key: string; url: string }[];
}

/**
 * Página de prueba: `?client=monja` pone a ese personaje en la tienda en lugar de la abuela. El estado
 * que aún no tenga dibujo usa el tranquilo. Sin ficha no se sabe dónde van el sudor ni el humo, y no salen.
 */
export function clientFromUrl(): PreviewClient | undefined {
  const name = new URLSearchParams(location.search).get('client');
  // La abuela ya es la de siempre, con su ficha completa.
  if (!name || name === 'abuela') return undefined;

  const calm = `${name}_${SUFFIX.calm}`;
  if (!URLS.has(calm)) {
    const names = [...URLS.keys()]
      .filter((key) => key.endsWith(`_${SUFFIX.calm}`))
      .map((key) => key.replace(`_${SUFFIX.calm}`, ''));
    console.error(`No existe el cliente "${name}". Hay: ${names.join(', ')}`);
    return undefined;
  }
  const spriteFor = (mood: MoodState) => {
    const key = `${name}_${SUFFIX[mood]}`;
    return URLS.has(key) ? key : calm;
  };
  const sprites = { calm, upset: spriteFor('upset'), angry: spriteFor('angry') };
  return {
    art: { sprites },
    images: [...new Set(Object.values(sprites))].map((key) => ({ key, url: URLS.get(key)! })),
  };
}
