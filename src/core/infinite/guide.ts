/**
 * El guía de la primera partida al infinito: un gas que sale de Pansin y explica cada cosa la primera vez que pasa.
 * Hasta que cuenta lo de los bocatas no hay botón del pedo: el botón es él. No sabe de pantallas ni de textos: dice
 * qué frase toca y qué se enseña.
 */

/** Las frases, por su nombre; el texto y quién la dice, en la presentación. */
export type GuideLine =
  | 'scold'
  | 'excuse'
  | 'where'
  | 'squeeze'
  | 'misfire'
  | 'tooPretty'
  /** El primer cliente, asomado a la puerta. */
  | 'isOpen'
  | 'halt'
  | 'chorizo'
  | 'goGet'
  | 'loaded'
  | 'trustMe'
  | 'name'
  | 'turned'
  | 'ifFive'
  | 'overflow'
  | 'plunger'
  | 'getThree'
  | 'useIt'
  | 'clean'
  | 'cards'
  | 'pickOne'
  | 'ready';

/** Lo que pasa en la partida y le puede interesar. */
export type GuideEvent =
  | 'hugged'
  | 'bocataAsked'
  | 'bocataServed'
  | 'customerLost'
  | 'fragment'
  /** El váter va por la mitad y hay con qué desatascarlo. */
  | 'clogged'
  | 'flushed'
  /** Ha servido a alguien más después del primer desatascador. */
  | 'cards'
  | 'charged';

/** Nada, una nube sin cara, con cara, o ya metido en la columna. */
export type GuideForm = 'none' | 'puff' | 'face' | 'button';

export interface Guide {
  readonly form: GuideForm;
  /** Acabada la bronca, toca el microjuego del abrazo. */
  readonly wantsHug: boolean;
  /** La cuenta de los bocatas. */
  readonly showsBocatas: boolean;
  /** El botón del pedo, que es él. */
  readonly showsFart: boolean;
  readonly showsFragments: boolean;
  /** Los huecos de las cartas. */
  readonly showsCards: boolean;
  /** Ya las ha explicado: toca darle la suya. */
  readonly givesCard: boolean;
  /** Lo que se está diciendo; mientras, la partida espera. */
  readonly line: GuideLine | null;
  next(): void;
  /** Si ahora mismo pasara eso, lo explicaría. */
  teaches(event: GuideEvent): boolean;
  notice(event: GuideEvent): void;
  /** Se deja lo que quede por decir: al irse con el pedo ya no viene a cuento. */
  hush(): void;
}

const LINES: Readonly<Record<GuideEvent, readonly GuideLine[]>> = {
  hugged: ['misfire', 'tooPretty', 'isOpen'],
  bocataAsked: ['halt', 'chorizo', 'goGet'],
  bocataServed: ['loaded', 'trustMe', 'name'],
  customerLost: ['turned', 'ifFive', 'overflow'],
  fragment: ['plunger', 'getThree'],
  cards: ['cards', 'pickOne'],
  clogged: ['useIt'],
  flushed: ['clean'],
  charged: ['ready'],
};

/** `active`: es la primera partida. Si no, todo está puesto desde el principio y nadie explica nada. */
export function createGuide(active: boolean): Guide {
  let form: GuideForm = active ? 'none' : 'button';
  let queue: GuideLine[] = active ? ['scold', 'excuse', 'where', 'squeeze'] : [];
  let hugged = !active;
  const told = new Set<GuideEvent>();
  /** Cada cosa a su tiempo: el váter, cuando ya se ha presentado; gastar un desatascador, cuando se sabe qué son. */
  const teaches = (event: GuideEvent): boolean => {
    if (!active || told.has(event)) return false;
    if (event === 'customerLost') return form === 'button';
    if (event === 'cards') return told.has('fragment');
    if (event === 'clogged') return told.has('customerLost') && told.has('fragment');
    return true;
  };

  return {
    get form() {
      return form;
    },
    get wantsHug() {
      return !hugged && queue.length === 0;
    },
    get showsBocatas() {
      return !active || told.has('bocataServed');
    },
    get showsFart() {
      return form === 'button';
    },
    get showsFragments() {
      return !active || told.has('fragment');
    },
    get showsCards() {
      return !active || told.has('cards');
    },
    get givesCard() {
      return active && told.has('cards') && queue.length === 0;
    },
    get line() {
      return queue[0] ?? null;
    },
    next() {
      const said = queue[0];
      queue = queue.slice(1);
      if (said === 'name') form = 'button';
    },
    teaches,
    notice(event) {
      if (!teaches(event)) return;
      told.add(event);
      // Quien ya lo ha hecho no necesita que se lo cuenten.
      if (event === 'flushed') told.add('clogged');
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
