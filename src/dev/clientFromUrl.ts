import { CLIENT_TYPE_IDS, type ClientTypeId } from '../core/clients';
import type { MoodState } from '../core/patience';
import type { ClientArt } from '../ui/client/clientArt';

/** Todos los dibujos de assets/sprites: un personaje nuevo aparece aquí sin tocar código. */
const FILES = import.meta.glob<string>(
  '../../assets/sprites/*_{tranquilo,alterado,enfadado,contento}.webp',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
);
const URLS = new Map(
  Object.entries(FILES).map(([path, url]) => [path.split('/').pop()!.replace('.webp', ''), url]),
);

const SUFFIX: Record<MoodState, string> = {
  calm: 'tranquilo',
  upset: 'alterado',
  angry: 'enfadado',
};

export interface PreviewClient {
  /** Todos los clientes de la tienda son de este tipo. */
  clientType: ClientTypeId;
  /** Dibujo que sustituye al suyo, si el personaje pedido no es un cliente del juego. */
  art?: ClientArt;
  /** Imágenes que hay que cargar: clave de la textura y dirección. */
  images: { key: string; url: string }[];
}

/**
 * Página de prueba: `?client=monja` hace que todos los clientes sean monjas. Con un personaje que aún no
 * es un cliente (`?client=alcalde`), ocupa el sitio de la abuela: el estado sin dibujo usa el tranquilo y,
 * sin ficha, no salen el sudor ni el humo.
 */
export function clientFromUrl(): PreviewClient | undefined {
  const name = new URLSearchParams(location.search).get('client');
  if (!name) return undefined;
  const clientType = CLIENT_TYPE_IDS.find((id) => id === name);
  if (clientType) return { clientType, images: [] };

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
    clientType: 'abuela',
    art: { sprites },
    images: [...new Set(Object.values(sprites))].map((key) => ({ key, url: URLS.get(key)! })),
  };
}
