/**
 * El guía de la primera partida al infinito: un gas que sale de Pansin y explica cada cosa la primera vez que pasa.
 * Hasta que cuenta lo de los bocatas no hay botón del pedo: el botón es él. No sabe de pantallas ni de textos: dice
 * qué frase toca y qué se enseña.
 */

/** Las frases, por su nombre; el texto y quién la dice, en la presentación. */
export type GuideLine =
  | 'scold'
  | 'excuse'
  | 'squeeze'
  | 'whatsThat'
  | 'notMine'
  | 'halt'
  | 'comeFrom'
  | 'moreLeft'
  | 'toilet'
  | 'plunger'
  | 'plungerUse'
  | 'ready';

/** Lo que pasa en la partida y le puede interesar. */
export type GuideEvent =
  'hugged' | 'bocataAsked' | 'bocataServed' | 'customerLost' | 'fragment' | 'charged';

/** Nada, una nube sin cara, con cara, o ya metido en la columna. */
export type GuideForm = 'none' | 'puff' | 'face' | 'button';

export interface Guide {
  readonly form: GuideForm;
  /** Acabada la bronca, toca el microjuego del abrazo. */
  readonly wantsHug: boolean;
  /** El botón del pedo y la cuenta de los bocatas. */
  readonly showsFart: boolean;
  readonly showsFragments: boolean;
  /** Lo que se está diciendo; mientras, la partida espera. */
  readonly line: GuideLine | null;
  next(): void;
  notice(event: GuideEvent): void;
  /** Se deja lo que quede por decir: al irse con el pedo ya no viene a cuento. */
  hush(): void;
}

const LINES: Readonly<Record<GuideEvent, readonly GuideLine[]>> = {
  hugged: ['whatsThat', 'notMine'],
  bocataAsked: ['halt', 'comeFrom'],
  bocataServed: ['moreLeft'],
  customerLost: ['toilet'],
  fragment: ['plunger', 'plungerUse'],
  charged: ['ready'],
};

/** `active`: es la primera partida. Si no, todo está puesto desde el principio y nadie explica nada. */
export function createGuide(active: boolean): Guide {
  let form: GuideForm = active ? 'none' : 'button';
  let queue: GuideLine[] = active ? ['scold', 'excuse', 'squeeze'] : [];
  let hugged = !active;
  const told = new Set<GuideEvent>();

  return {
    get form() {
      return form;
    },
    get wantsHug() {
      return !hugged && queue.length === 0;
    },
    get showsFart() {
      return form === 'button';
    },
    get showsFragments() {
      return !active || told.has('fragment');
    },
    get line() {
      return queue[0] ?? null;
    },
    next() {
      const said = queue[0];
      queue = queue.slice(1);
      if (said === 'moreLeft') form = 'button';
    },
    notice(event) {
      if (!active || told.has(event)) return;
      // La nube no habla hasta que huele el chorizo.
      if (event === 'customerLost' && form === 'puff') return;
      told.add(event);
      if (event === 'hugged') {
        hugged = true;
        form = 'puff';
      } else if (form === 'puff') form = 'face';
      queue = [...queue, ...LINES[event]];
    },
    hush() {
      queue = [];
    },
  };
}
