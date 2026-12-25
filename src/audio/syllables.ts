/**
 * De una frase en español a un plan de sílabas: qué vocal tiene cada una, con qué consonante
 * empieza y acaba, cuál es la tónica, dónde se respira y cómo va la entonación. Puro: ni sonido
 * ni azar. No es un análisis de lingüista, solo lo que hace falta para que se note al oírlo.
 */
/** Cómo se lee lo escrito: `va` es el valenciano del presidente. */
export type Language = 'es' | 'va';

export type Vowel = 'a' | 'e' | 'i' | 'o' | 'u';

/** La consonante como suena, no como se escribe: `ce` es `s`, `que` es `k`, `v` es `b`. */
export type Consonant =
  | 'p'
  | 'b'
  | 'm'
  | 'f'
  | 't'
  | 'd'
  | 'n'
  | 's'
  | 'l'
  | 'r'
  | 'rr'
  | 'ch'
  | 'ñ'
  | 'y'
  | 'k'
  | 'g'
  | 'j'
  | 'w';

export type Pause = 'ninguna' | 'palabra' | 'coma' | 'punto' | 'suspensivos';

export interface TextSyllable {
  /** Dónde está escrita en la frase (para resaltarla). */
  readonly from: number;
  readonly to: number;
  readonly onset: Consonant | null;
  /** Una vocal, o varias si es un diptongo. Vacía nunca. */
  readonly vowels: readonly Vowel[];
  readonly coda: Consonant | null;
  /** No tiene vocal («Zzz», «Mmm»): se sostiene la consonante. */
  readonly hum: boolean;
  readonly stressed: boolean;
  /** 1 normal; más si hay letras repetidas. */
  readonly stretch: number;
  /** Exclamación o MAYÚSCULAS. */
  readonly emphasis: boolean;
  /** Por cuánto se multiplica el tono al empezarla. */
  readonly pitch: number;
  /** Cuánto cambia el tono dentro de ella (final / principio). */
  readonly slide: number;
  readonly pause: Pause;
}

type Draft = {
  -readonly [K in keyof TextSyllable]: TextSyllable[K];
};

/** Un trozo de la palabra: una vocal, o una consonante (que puede ser dos letras). */
interface Unit {
  readonly from: number;
  to: number;
  readonly vowel?: Vowel;
  readonly accent?: boolean;
  /** `null`: muda (la h). */
  readonly consonant?: Consonant | null;
  readonly written: string;
  stretch: number;
}

const PLAIN: Readonly<Record<string, Vowel>> = {
  a: 'a',
  e: 'e',
  i: 'i',
  o: 'o',
  u: 'u',
  á: 'a',
  é: 'e',
  í: 'i',
  ó: 'o',
  ú: 'u',
  ü: 'u',
  à: 'a',
  è: 'e',
  ï: 'i',
  ò: 'o',
};
/** La ï cuenta como tilde: «veïns» son dos sílabas, con la fuerza en la segunda. */
const ACCENTED = 'áéíóúàèòï';
const SIMPLE: Readonly<Record<string, Consonant>> = {
  b: 'b',
  v: 'b',
  d: 'd',
  f: 'f',
  j: 'j',
  k: 'k',
  l: 'l',
  m: 'm',
  n: 'n',
  ñ: 'ñ',
  p: 'p',
  r: 'r',
  s: 's',
  t: 't',
  w: 'w',
  x: 's',
  z: 's',
  ç: 's',
};
const DIGITS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
/** Palabras de una sílaba que se dicen sin fuerza. */
const UNSTRESSED = new Set(
  'el la los las de del al a en y o que me te se lo le mi tu su con por un'.split(' '),
);
const UNSTRESSED_VA = new Set(
  'el la els les de del a en i o que em et es li mi un per amb'.split(' '),
);
/** El apóstrofo va dentro de la palabra: «l'aniversari» se dice de un tirón. */
const WORD = /[a-záéíóúüñàèòïç]+(?:['’][a-záéíóúüñàèòïç]+)*|\d/gi;

/** Las vocales y consonantes de una palabra escrita en minúsculas. */
function units(word: string, offset: number, language: Language): Unit[] {
  const out: Unit[] = [];
  let i = 0;
  while (i < word.length) {
    const letter = word[i]!;
    let run = 1;
    while (word[i + run] === letter) run++;
    const next = word[i + 1] ?? '';
    const from = offset + i;
    let length = 1;
    let stretch = 1;
    // Tres letras iguales o más son una sola, alargada.
    if (run >= 3) {
      length = run;
      stretch = Math.min(2.5, 1 + 0.3 * (run - 1));
    }
    const push = (unit: Omit<Unit, 'from' | 'to' | 'written' | 'stretch'>, size = length) => {
      out.push({ ...unit, from, to: from + size, written: letter, stretch });
      i += size;
    };
    const afterNext = word[i + 2] ?? '';
    const soft = next !== '' && 'eiéí'.includes(next);
    if (PLAIN[letter]) {
      push({ vowel: PLAIN[letter], accent: ACCENTED.includes(letter) });
    } else if (letter === "'" || letter === '’') push({ consonant: null });
    else if (language === 'va' && letter === 'n' && next === 'y') push({ consonant: 'ñ' }, 2);
    else if (language === 'va' && letter === 't' && next === 'x') push({ consonant: 'ch' }, 2);
    else if (language === 'va' && letter === 'x') push({ consonant: 'ch' });
    else if (language === 'va' && letter === 'h') push({ consonant: null });
    else if (language === 'va' && (letter === 'j' || (letter === 'g' && soft))) {
      push({ consonant: 'y' });
    } else if (letter === 'y') {
      // Delante de vocal es consonante («yo»); si no, suena «i» («hoy», «y»).
      if (PLAIN[next]) push({ consonant: 'y' });
      else push({ vowel: 'i' });
    } else if (letter === 'c' && next === 'h') push({ consonant: 'ch' }, 2);
    else if (letter === 'l' && next === 'l' && run < 3) push({ consonant: 'y' }, 2);
    else if (letter === 'r' && next === 'r' && run < 3) push({ consonant: 'rr' }, 2);
    else if (letter === 'q') push({ consonant: 'k' }, next === 'u' ? 2 : 1);
    else if (letter === 'g' && next === 'u' && 'eiéí'.includes(afterNext) && afterNext !== '') {
      push({ consonant: 'g' }, 2);
    } else if (letter === 'g') push({ consonant: soft ? 'j' : 'g' });
    else if (letter === 'c') push({ consonant: soft ? 's' : 'k' });
    else if (letter === 'h') {
      // «hue», «hie»: la h arrastra a la vocal débil que sigue.
      if (next === 'u' && PLAIN[afterNext]) push({ consonant: 'w' }, 2);
      else push({ consonant: null });
    } else if (letter === 'r' && (i === 0 || 'lns'.includes(word[i - 1]!))) {
      push({ consonant: 'rr' });
    } else push({ consonant: SIMPLE[letter] ?? 'k' });
  }
  return out;
}

const isWeak = (unit: Unit) => (unit.vowel === 'i' || unit.vowel === 'u') && !unit.accent;

/** Los grupos de vocales que van juntas: dos fuertes seguidas se separan. */
function nuclei(list: readonly Unit[]): [number, number][] {
  const out: [number, number][] = [];
  list.forEach((unit, i) => {
    if (!unit.vowel) return;
    const last = out.at(-1);
    const previous = list[i - 1];
    if (last && last[1] === i && previous && (isWeak(previous) || isWeak(unit))) last[1] = i + 1;
    else out.push([i, i + 1]);
  });
  return out;
}

/** Cuántas de las consonantes entre dos vocales empiezan la sílaba siguiente. */
function onsetSize(between: readonly Unit[]): number {
  const sounding = between.filter((unit) => unit.consonant !== null);
  if (sounding.length === 0) return between.length;
  const [a, b] = sounding.slice(-2);
  const cluster =
    b !== undefined &&
    (b.consonant === 'l' || b.consonant === 'r') &&
    ['p', 'b', 'k', 'g', 'f', 't', 'd'].includes(a!.consonant!);
  const first = cluster ? a! : sounding.at(-1)!;
  return between.length - between.indexOf(first);
}

function syllable(
  group: readonly Unit[],
  onset: Consonant | null,
  vowels: Vowel[],
  coda: Consonant | null,
  hum: boolean,
): Draft {
  return {
    from: group[0]!.from,
    to: group.at(-1)!.to,
    onset,
    vowels,
    coda,
    hum,
    stressed: false,
    stretch: Math.max(...group.map((unit) => unit.stretch)),
    emphasis: false,
    pitch: 1,
    slide: 1,
    pause: 'ninguna',
  };
}

/** Las sílabas de una palabra, con su tónica. */
function wordSyllables(word: string, offset: number, language: Language = 'es'): Draft[] {
  const list = units(word, offset, language);
  const cores = nuclei(list);
  if (cores.length === 0) {
    // Solo consonantes: «Zzz», «Pfff», «Grrr». Manda la que se puede sostener.
    const heard = list.filter((unit) => unit.consonant);
    if (heard.length === 0) return [];
    const main = heard.reduce((best, unit) => (unit.stretch > best.stretch ? unit : best));
    const sound = syllable(list, main.consonant!, ['u'], null, true);
    return [{ ...sound, stressed: true }];
  }
  const starts = cores.map(([start], n) => {
    if (n === 0) return 0;
    const previousEnd = cores[n - 1]![1];
    return start - onsetSize(list.slice(previousEnd, start));
  });
  const out = cores.map(([start, end], n) => {
    const group = list.slice(starts[n], starts[n + 1] ?? list.length);
    const before = list.slice(starts[n], start).filter((unit) => unit.consonant);
    const after = list.slice(end, starts[n + 1] ?? list.length).filter((unit) => unit.consonant);
    return syllable(
      group,
      before[0]?.consonant ?? null,
      list.slice(start, end).map((unit) => unit.vowel!),
      after[0]?.consonant ?? null,
      false,
    );
  });
  const accented = cores.findIndex(([start, end]) =>
    list.slice(start, end).some((unit) => unit.accent),
  );
  const penultimate = language === 'va' ? /[aeiou]s?$|[ei]n$/ : /[aeiouns]$/;
  const fromEnd = penultimate.test(word) ? 2 : 1;
  const stress = accented >= 0 ? accented : Math.max(0, out.length - fromEnd);
  const unstressed = language === 'va' ? UNSTRESSED_VA : UNSTRESSED;
  if (out.length > 1 || !unstressed.has(word)) out[stress]!.stressed = true;
  return out;
}

/** La pausa que piden los signos que hay detrás de una palabra. */
function pauseOf(between: string): Pause {
  if (/…|\.\.\./.test(between)) return 'suspensivos';
  if (/[.!?]/.test(between)) return 'punto';
  if (/[,;:—–()]|\n/.test(between)) return 'coma';
  return 'palabra';
}

/** Entonación de una oración: cae poco a poco; una pregunta remonta al final. */
function intonate(sentence: readonly Draft[], marks: string): void {
  const question = marks.includes('?');
  const shout = marks.includes('!');
  sentence.forEach((part, i) => {
    part.pitch = 1.08 - 0.14 * (sentence.length > 1 ? i / (sentence.length - 1) : 0.5);
    if (part.stressed) part.pitch *= 1.08;
    if (shout) part.emphasis = true;
    if (part.emphasis) part.pitch *= 1.08;
  });
  const last = sentence.at(-1)!;
  if (question) {
    last.pitch *= 1.08;
    last.slide = 1.35;
    const previous = sentence.at(-2);
    if (previous) previous.slide = 1.08;
  } else {
    last.slide = marks.includes('…') || marks.includes('...') ? 0.92 : 0.85;
  }
}

export function planPhrase(text: string, language: Language = 'es'): TextSyllable[] {
  const matches = [...text.matchAll(WORD)];
  const out: Draft[] = [];
  let sentence: Draft[] = [];
  matches.forEach((match, n) => {
    const written = match[0];
    const at = match.index;
    let parts: Draft[];
    if (/\d/.test(written)) {
      // Cada cifra se dice entera y se resalta donde está escrita.
      parts = wordSyllables(DIGITS[Number(written)]!, 0).map((part) => ({
        ...part,
        from: at,
        to: at + 1,
      }));
    } else {
      parts = wordSyllables(written.toLowerCase(), at, language);
    }
    const capitals = written.length > 1 && written === written.toUpperCase() && /\D/.test(written);
    // «Zzz» o «PFFF» escritos así ya se alargan; las mayúsculas son gritar la palabra.
    if (capitals) for (const part of parts) part.emphasis = true;
    const between = text.slice(at + written.length, matches[n + 1]?.index ?? text.length);
    const pause = /\d/.test(written) && between === '' ? 'palabra' : pauseOf(between);
    const last = parts.at(-1);
    if (last) last.pause = n === matches.length - 1 && pause === 'palabra' ? 'punto' : pause;
    sentence.push(...parts);
    out.push(...parts);
    const ends = /[.!?…]/.test(between) || n === matches.length - 1;
    if (ends && sentence.length > 0) {
      intonate(sentence, between);
      sentence = [];
    }
  });
  if (sentence.length > 0) intonate(sentence, '');
  return out;
}
