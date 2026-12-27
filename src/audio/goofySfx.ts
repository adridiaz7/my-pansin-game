/**
 * Efectos de dibujos animados: muelles, silbatos de émbolo, bocinas y pedos con carácter. Se
 * escuchan en `/mesa-goofy.html`; el juego usa los que diga `seleccion.ts`.
 *
 * Todo son recetas de `layers.ts`. La gracia de un sonido de este tipo está en cómo se mueve el tono, así
 * que casi todo sale de unas pocas piezas (`boing`, `whistle`, `reed`, `fart`) con otra curva.
 */
import type { Curve, KnockLayer, Layer, LayeredSound, Mode } from './layers';

export interface GoofyVariant {
  readonly id: string;
  readonly nombre: string;
  readonly sound: LayeredSound;
}

export interface GoofyEffect {
  /** El mismo id que en `sfx.ts`: es a quien sustituiría. */
  readonly id: string;
  readonly nombre: string;
  readonly uso: string;
  readonly variantes: readonly GoofyVariant[];
}

// ---------------- Piezas ----------------

const curve = (durationS: number, value: (t: number) => number, points = 80): Curve =>
  Array.from({ length: points + 1 }, (_, i) => {
    const time = (i / points) * durationS;
    return [time, value(time)] as const;
  });
/** Entra de golpe y se apaga: `hold` es lo que aguanta entero, de 0 a 1. */
const fadeOut = (durationS: number, hold = 0): Curve => [
  [0, 0],
  [0.006, 1],
  [Math.max(0.007, durationS * hold), 1],
  [durationS, 0],
];

/** Muelle: el tono tiembla cada vez menos. Dos armónicos le dan el timbre metálico. */
function boing(at: number, durationS: number, hz: number, wobbleHz = 17, depth = 0.45): Layer[] {
  const frequency = (times: number) =>
    curve(
      durationS,
      (t) =>
        hz *
        times *
        (1 + 0.5 * (t / durationS)) *
        (1 + depth * Math.exp((-2.2 * t) / durationS) * Math.sin(2 * Math.PI * wobbleHz * t)),
      Math.ceil(durationS * 240),
    );
  return [1, 2.02, 3.05].map((times, i) => ({
    kind: 'tone' as const,
    at,
    durationS,
    gain: 0.9 / (i * 1.4 + 1),
    frequency: frequency(times),
    envelope: fadeOut(durationS),
  }));
}

/** Silbato de émbolo: resbala por los tonos que se le den, con vibrato y un poco de aire. */
function whistle(at: number, durationS: number, pitches: readonly number[], vibrato = 0.03) {
  const glide: Curve = pitches.map((hz, i) => [(i / (pitches.length - 1)) * durationS, hz]);
  const at_ = (t: number) => {
    const next = glide.findIndex(([time]) => time >= t);
    if (next <= 0) return glide[0]![1];
    const [[t0, a], [t1, b]] = [glide[next - 1]!, glide[next]!];
    return a * (b / a) ** ((t - t0) / (t1 - t0));
  };
  const frequency = curve(
    durationS,
    (t) => at_(t) * (1 + vibrato * Math.sin(2 * Math.PI * 7 * t)),
    Math.ceil(durationS * 160),
  );
  const envelope: Curve = [
    [0, 0],
    [0.03, 1],
    [durationS * 0.8, 1],
    [durationS, 0],
  ];
  return [
    { kind: 'tone', at, durationS, gain: 1, frequency, envelope },
    { kind: 'noise', at, durationS, gain: 0.12, cutoff: frequency, q: 6, envelope },
  ] satisfies Layer[];
}

const DUCK: readonly Mode[] = [
  [950, 0.0016, 1],
  [1500, 0.0014, 0.8],
  [2700, 0.001, 0.3],
];
const BRASS: readonly Mode[] = [
  [480, 0.003, 1],
  [980, 0.0022, 0.7],
  [1700, 0.0012, 0.35],
];
const HORN: readonly Mode[] = [
  [620, 0.0026, 1],
  [1250, 0.002, 0.8],
  [2100, 0.0014, 0.5],
];
const RUBBER: readonly Mode[] = [
  [1900, 0.0011, 1],
  [3100, 0.0009, 0.7],
];

/** Una lengüeta que vibra: pato, trombón, bocina o juguete de goma según `modes`. */
const reed = (
  at: number,
  durationS: number,
  rate: Curve,
  modes: readonly Mode[],
  gain = 1,
  jitter = 0.03,
): Layer => ({
  kind: 'flap',
  at,
  durationS,
  gain,
  rate,
  jitter,
  modes,
  envelope: [
    [0, 0],
    [0.015, 1],
    [durationS * 0.75, 0.9],
    [durationS, 0],
  ],
});

const CHEEKS: readonly Mode[] = [
  [170, 0.012, 1],
  [390, 0.007, 0.8],
  [820, 0.003, 0.4],
];
/** Pedo: aleteos irregulares. Cuanto más `jitter`, más suelto. */
const fart = (at: number, durationS: number, rate: Curve, jitter = 0.3, gain = 1): Layer => ({
  kind: 'flap',
  at,
  durationS,
  gain,
  rate,
  jitter,
  modes: CHEEKS,
  envelope: [
    [0, 0],
    [0.02, 1],
    [durationS * 0.7, 0.85],
    [durationS, 0],
  ],
});

const COCONUT: readonly Mode[] = [
  [780, 0.028, 1],
  [1330, 0.016, 0.5],
];
const BONGO: readonly Mode[] = [
  [260, 0.05, 1],
  [430, 0.03, 0.5],
];
const SKULL: readonly Mode[] = [
  [540, 0.06, 1],
  [1130, 0.04, 0.6],
];
const BELL: readonly Mode[] = [
  [1320, 0.4, 1],
  [2650, 0.22, 0.6],
  [3980, 0.12, 0.35],
];
const COWBELL: readonly Mode[] = [
  [562, 0.09, 1],
  [845, 0.08, 0.9],
];
const PAN: readonly Mode[] = [
  [430, 0.25, 1],
  [1130, 0.2, 0.8],
  [2210, 0.12, 0.6],
  [3470, 0.07, 0.4],
];
const WOOD: readonly Mode[] = [
  [140, 0.05, 1],
  [310, 0.03, 0.6],
];

const knock = (
  at: number,
  modes: readonly Mode[],
  hits: Curve = [[0, 1]],
  gain = 1,
  durationS = (hits.at(-1)?.[0] ?? 0) + modes[0]![1] * 4.5,
): KnockLayer => ({ kind: 'knock', at, durationS, gain, hits, modes });

/** Tragos seguidos, todos iguales: `from` y `to` son los tonos de cada «glu». */
const gulps = (count: number, everyS: number, from: number, to: number): Layer[] => {
  const durationS = count * everyS;
  const phase = (t: number) => (t % everyS) / everyS;
  const pulse = (t: number) => Math.sin(Math.PI * phase(t)) ** 1.5;
  const points = count * 16;
  return [
    {
      kind: 'tone',
      durationS,
      gain: 1,
      frequency: curve(durationS, (t) => from * (to / from) ** phase(t), points),
      envelope: curve(durationS, pulse, points),
    },
    {
      kind: 'noise',
      durationS,
      gain: 0.28,
      cutoff: [[0, to * 3.2]],
      q: 1.2,
      envelope: curve(durationS, (t) => 0.5 + 0.5 * pulse(t), points),
    },
  ];
};

/** Tono que resbala de un punto a otro en muy poco: ¡pop!, ¡plop!, ¡pío! */
const chirp = (at: number, durationS: number, from: number, to: number, gain = 1): Layer => ({
  kind: 'tone',
  at,
  durationS,
  gain,
  frequency: [
    [0, from],
    [durationS, to],
  ],
  envelope: fadeOut(durationS, 0.3),
});

const splash = (at: number, durationS: number, from: number, to: number, gain = 0.8): Layer => ({
  kind: 'noise',
  at,
  durationS,
  gain,
  cutoff: [
    [0, from],
    [durationS, to],
  ],
  q: 0.8,
  envelope: fadeOut(durationS, 0.15),
});

const bubbles = (
  at: number,
  durationS: number,
  minHz: number,
  maxHz: number,
  perSecond = 22,
  gain = 0.8,
): Layer => ({ kind: 'bubbles', at, durationS, gain, perSecond, minHz, maxHz });

const slide = (durationS: number, ...values: number[]): Curve =>
  values.map((value, i) => [(i / Math.max(1, values.length - 1)) * durationS, value]);

/** Notas seguidas con la misma lengüeta. */
const tune = (notes: readonly (readonly [at: number, durationS: number, hz: number])[]) =>
  notes.map(([at, durationS, hz]) =>
    reed(at, durationS, slide(durationS, hz * 0.97, hz, hz), BRASS),
  );

/** Carrera de dibujos: golpes cada vez más seguidos. */
const scramble = (count: number, from: number, to: number): Curve => {
  let time = 0;
  return Array.from({ length: count }, (_, i) => {
    const hit = [time, i % 2 ? 0.75 : 1] as const;
    time += from + ((to - from) * i) / count;
    return hit;
  });
};

// ---------------- Catálogo ----------------

const effect = (
  id: string,
  nombre: string,
  uso: string,
  variantes: readonly (readonly [nombre: string, volume: number, layers: readonly Layer[]])[],
): GoofyEffect => ({
  id,
  nombre,
  uso,
  variantes: variantes.map(([label, volume, layers], i) => ({
    id: `${id}-goofy-${i + 1}`,
    nombre: label,
    sound: { seed: `${id}-goofy-${i + 1}`, volume, layers },
  })),
});

export const GOOFY_EFFECTS: readonly GoofyEffect[] = [
  effect('acierto', 'Acierto', 'Al superar un microjuego', [
    [
      'Silbato que sube y ¡pop!',
      0.55,
      [...whistle(0, 0.32, [500, 1700]), chirp(0.33, 0.07, 500, 1500)],
    ],
    [
      'Trompetilla «ta-chán»',
      0.6,
      tune([
        [0, 0.12, 262],
        [0.15, 0.4, 392],
      ]),
    ],
    [
      'Patito de goma, dos apretones',
      0.55,
      [
        reed(0, 0.13, slide(0.13, 520, 780, 640), RUBBER),
        reed(0.17, 0.2, slide(0.2, 600, 960, 700), RUBBER),
      ],
    ],
  ]),
  effect('fallo', 'Fallo', 'Al perder un microjuego', [
    [
      'Trombón triste: ua, ua, uaaa',
      0.6,
      [
        reed(0, 0.24, slide(0.24, 233, 220), BRASS),
        reed(0.27, 0.24, slide(0.24, 220, 207), BRASS),
        reed(
          0.54,
          0.75,
          curve(0.75, (t) => 200 - 45 * t + 7 * Math.sin(2 * Math.PI * 6 * t)),
          BRASS,
        ),
      ],
    ],
    [
      'Silbato que cae y ¡plof!',
      0.6,
      [...whistle(0, 0.6, [1500, 260]), splash(0.62, 0.22, 900, 200), knock(0.62, WOOD)],
    ],
    ['Pedo que se desinfla', 0.65, [fart(0, 0.9, slide(0.9, 150, 95, 40, 22), 0.35)]],
  ]),
  effect('error', 'Error', 'Cada tropiezo dentro de un microjuego', [
    ['Cuac', 0.55, [reed(0, 0.18, slide(0.18, 330, 230), DUCK)]],
    [
      'Bocina de payaso',
      0.6,
      [reed(0, 0.12, slide(0.12, 300, 290), HORN), reed(0.15, 0.2, slide(0.2, 220, 205), HORN)],
    ],
    ['Muelle roto', 0.55, boing(0, 0.4, 150, 22, 0.6)],
  ]),
  effect('racha', 'Racha', 'Cuando la racha sube', [
    ['Silbato con rizo', 0.5, whistle(0, 0.55, [700, 1400, 1000, 2100], 0.05)],
    ['Muelle con campanita', 0.55, [...boing(0, 0.45, 260), knock(0.3, BELL, [[0, 1]], 0.5)]],
    [
      'Fanfarria de trompetilla',
      0.6,
      tune([
        [0, 0.09, 262],
        [0.11, 0.09, 330],
        [0.22, 0.09, 392],
        [0.33, 0.35, 523],
      ]),
    ],
  ]),
  effect('moneda', 'Moneda', 'Al cobrar', [
    ['Cencerro y pío', 0.5, [knock(0, COWBELL), chirp(0.08, 0.1, 1200, 2400, 0.6)]],
    ['Moneda con muelle', 0.5, [knock(0, BELL, [[0, 1]], 0.8), ...boing(0.06, 0.3, 420, 24)]],
    [
      'Monedas que rebotan',
      0.5,
      [
        knock(0, BELL, [
          [0, 1],
          [0.13, 0.7],
          [0.21, 0.5],
          [0.26, 0.35],
          [0.29, 0.25],
        ]),
      ],
    ],
  ]),
  effect('caja', 'Caja', 'La caja registradora', [
    [
      'Clin, clon y bocinazo',
      0.55,
      [knock(0, BELL), knock(0.12, COWBELL), reed(0.24, 0.16, slide(0.16, 262, 250), HORN, 0.7)],
    ],
    [
      'Cajón con muelle',
      0.6,
      [knock(0, WOOD), ...boing(0.05, 0.5, 130, 14), knock(0.1, BELL, [[0, 1]], 0.6)],
    ],
    [
      'Tragaperras tonta',
      0.5,
      [0, 0.07, 0.14, 0.21, 0.28].map((at, i) => chirp(at, 0.06, 600 + i * 180, 900 + i * 260)),
    ],
  ]),
  effect('clienteContento', 'Cliente contento', 'Se va servido', [
    [
      'Silbidito de «¡olé!»',
      0.5,
      [...whistle(0, 0.14, [900, 1500]), ...whistle(0.2, 0.3, [1100, 1900, 950])],
    ],
    [
      'Saltitos de muelle',
      0.55,
      [...boing(0, 0.2, 240, 26), ...boing(0.19, 0.2, 290, 26), ...boing(0.38, 0.28, 350, 26)],
    ],
    [
      'Juguete que ríe',
      0.5,
      [0, 0.11, 0.22, 0.33].map((at, i) =>
        reed(at, 0.09, slide(0.09, 560 + i * 60, 820 + i * 60), RUBBER),
      ),
    ],
  ]),
  effect('clienteEnfadado', 'Cliente enfadado', 'Pierde la paciencia', [
    [
      'Tetera que revienta',
      0.5,
      [...whistle(0, 0.7, [500, 900, 2300], 0.06), splash(0.55, 0.35, 5000, 2500, 0.7)],
    ],
    [
      'Pato indignado',
      0.6,
      [0, 0.13, 0.24, 0.34].map((at, i) =>
        reed(at, i === 3 ? 0.28 : 0.1, slide(0.1, 360 + i * 25, 270 + i * 15), DUCK),
      ),
    ],
    [
      'Gruñido de trombón',
      0.6,
      [
        reed(
          0,
          0.6,
          curve(0.6, (t) => 95 + 25 * Math.sin(2 * Math.PI * 9 * t)),
          BRASS,
          1,
          0.15,
        ),
      ],
    ],
  ]),
  effect('campanilla', 'Campanilla', 'Entra alguien', [
    [
      'Campanilla con muelle',
      0.45,
      [
        knock(0, BELL, [
          [0, 1],
          [0.16, 0.7],
        ]),
        ...boing(0.1, 0.3, 330, 20, 0.3),
      ],
    ],
    ['Cuco', 0.5, [...whistle(0, 0.16, [830, 830], 0), ...whistle(0.24, 0.26, [660, 660], 0)]],
    [
      'Bocina de triciclo',
      0.5,
      [reed(0, 0.1, slide(0.1, 392, 370), HORN), reed(0.15, 0.17, slide(0.17, 392, 360), HORN)],
    ],
  ]),
  effect('puertaBano', 'Puerta del baño', 'Se abre', [
    ['Chirrido con preguntas', 0.5, [reed(0, 0.65, slide(0.65, 60, 210, 120, 330), DUCK, 1, 0.2)]],
    [
      'Silbato y golpe',
      0.55,
      [...whistle(0, 0.25, [400, 1100]), knock(0.27, WOOD), knock(0.27, COCONUT, [[0, 1]], 0.4)],
    ],
    [
      'Descorche',
      0.6,
      [reed(0, 0.18, slide(0.18, 120, 260), RUBBER, 0.5), chirp(0.2, 0.06, 260, 1100)],
    ],
  ]),
  effect('portazo', 'Portazo', 'Se cierra de golpe', [
    [
      'Portazo y muelle vibrando',
      0.7,
      [knock(0, WOOD), splash(0, 0.09, 900, 300), ...boing(0.05, 0.75, 95, 13, 0.35)],
    ],
    ['Portazo y sartén', 0.65, [knock(0, WOOD), knock(0.02, PAN, [[0, 1]], 0.7)]],
    [
      'Portazo y cacharros',
      0.65,
      [
        knock(0, WOOD),
        knock(
          0.25,
          COWBELL,
          [
            [0, 0.8],
            [0.12, 0.6],
            [0.3, 0.5],
          ],
          0.6,
        ),
        knock(
          0.3,
          COCONUT,
          [
            [0, 1],
            [0.17, 0.6],
            [0.3, 0.4],
            [0.38, 0.3],
          ],
          0.5,
        ),
      ],
    ],
  ]),
  effect('pasos', 'Pasos', 'Pansin corre al baño', [
    ['Bongos de correr en el sitio', 0.6, [knock(0, BONGO, scramble(16, 0.085, 0.045))]],
    [
      'Cocos al galope',
      0.55,
      [
        knock(
          0,
          COCONUT,
          [0, 0.12, 0.19, 0.38, 0.5, 0.57, 0.76, 0.88, 0.95].map(
            (t, i) => [t, i % 3 ? 0.6 : 1] as const,
          ),
        ),
      ],
    ],
    [
      'Zapatos de payaso',
      0.5,
      [0, 0.18, 0.36, 0.54].map((at, i) =>
        reed(at, 0.09, slide(0.09, i % 2 ? 460 : 540, i % 2 ? 700 : 820), RUBBER),
      ),
    ],
  ]),
  effect('banoPansin', 'Pansin en el baño', 'Lo que se oye tras la puerta', [
    [
      'Pedo, silencio y plop',
      0.7,
      [
        fart(0, 0.45, slide(0.45, 95, 130, 60)),
        chirp(0.85, 0.09, 260, 700, 0.8),
        bubbles(0.93, 0.35, 300, 900, 16, 0.5),
      ],
    ],
    [
      'Solo de tuba con final',
      0.7,
      [
        reed(0, 0.18, slide(0.18, 78, 74), BRASS),
        reed(0.22, 0.18, slide(0.18, 98, 92), BRASS),
        fart(0.45, 0.7, slide(0.7, 110, 60, 85, 30), 0.35),
      ],
    ],
    [
      'Metralleta y chapuzón',
      0.7,
      [
        ...[0, 0.1, 0.19, 0.27, 0.34].map((at) => fart(at, 0.07, slide(0.07, 140, 95), 0.2)),
        splash(0.55, 0.3, 1400, 400),
        bubbles(0.6, 0.5, 200, 800),
      ],
    ],
  ]),
  effect('tripas', 'Tripas', 'Le rugen las tripas', [
    [
      'Tubería que gorgotea',
      0.6,
      [
        bubbles(0, 1, 90, 320, 30, 1),
        reed(
          0.1,
          0.8,
          curve(0.8, (t) => 48 + 22 * Math.sin(2 * Math.PI * 2.6 * t)),
          CHEEKS,
          0.7,
          0.25,
        ),
      ],
    ],
    ['Ballena con hambre', 0.55, whistle(0, 1, [140, 330, 170, 260, 110], 0.08)],
    ['Muelle blando', 0.6, [...boing(0, 0.8, 75, 6, 0.6), bubbles(0.2, 0.6, 120, 400, 14, 0.5)]],
  ]),
  effect('pedoSismico', 'Pedo sísmico', 'El suceso que sacude la tienda', [
    [
      'El Interminable',
      0.85,
      [fart(0, 1.9, slide(1.9, 60, 85, 48, 110, 40, 150, 24), 0.35), knock(0, WOOD, [[0, 1]], 0.6)],
    ],
    [
      'Terremoto con trompeta',
      0.85,
      [
        fart(0, 1.4, slide(1.4, 34, 28), 0.4),
        reed(0.5, 1, slide(1, 180, 260, 120), BRASS, 0.7, 0.12),
      ],
    ],
    [
      'Globo que se escapa',
      0.75,
      [
        reed(
          0,
          1.5,
          curve(1.5, (t) => 420 - 170 * t + 120 * Math.sin(2 * Math.PI * (3 + 5 * t) * t)),
          RUBBER,
          0.8,
          0.12,
        ),
        fart(1.45, 0.4, slide(0.4, 110, 40)),
      ],
    ],
  ]),
  effect('estornudo', 'Estornudo', 'Al estornudar sobre algo', [
    [
      'Silbato y ¡chof!',
      0.65,
      [
        ...whistle(0, 0.5, [500, 640, 1300], 0.1),
        splash(0.55, 0.3, 4500, 900, 1),
        bubbles(0.62, 0.3, 500, 1600, 20, 0.4),
      ],
    ],
    [
      'Bocinazo de nariz',
      0.65,
      [splash(0, 0.3, 700, 2400, 0.4), reed(0.36, 0.34, slide(0.34, 210, 330, 150), HORN)],
    ],
    [
      'Aspiradora al revés',
      0.6,
      [
        splash(0, 0.45, 300, 3800, 0.7),
        chirp(0.45, 0.06, 1400, 300),
        splash(0.48, 0.22, 3000, 500, 1),
      ],
    ],
  ]),
  effect('derrumbe', 'Derrumbe', 'Se cae la torre', [
    [
      'Silbato de caída y estruendo',
      0.7,
      [
        ...whistle(0, 0.6, [1900, 380]),
        knock(0.62, PAN, [
          [0, 1],
          [0.13, 0.6],
          [0.3, 0.4],
        ]),
        knock(0.62, WOOD, [
          [0, 1],
          [0.1, 0.8],
          [0.24, 0.6],
        ]),
      ],
    ],
    [
      'Bolos',
      0.65,
      [
        knock(
          0,
          COCONUT,
          [0, 0.03, 0.05, 0.1, 0.13, 0.19, 0.28, 0.41].map((t, i) => [t, 1 - i * 0.1] as const),
        ),
        knock(0, WOOD),
      ],
    ],
    [
      'Tapacubos que no para',
      0.55,
      [
        knock(0, WOOD),
        knock(
          0.05,
          COWBELL,
          scramble(18, 0.15, 0.02).map(([t, f], i) => [t, f * (1 - i / 26)] as const),
        ),
      ],
    ],
  ]),
  effect('encajar', 'Encajar', 'Una pieza entra en su sitio', [
    ['Lengua: ¡cloc!', 0.55, [chirp(0, 0.045, 1500, 520), knock(0.03, COCONUT, [[0, 1]], 0.6)]],
    ['Ventosa', 0.55, [chirp(0, 0.09, 220, 760), chirp(0.08, 0.03, 1300, 700, 0.5)]],
    ['Muellecito', 0.5, boing(0, 0.22, 380, 30, 0.35)],
  ]),
  effect('pestillo', 'Pestillo', 'Se corre un cerrojo', [
    [
      'Trinquete y cencerro',
      0.5,
      [
        knock(0, COCONUT, [
          [0, 0.5],
          [0.04, 0.5],
          [0.08, 0.5],
          [0.12, 0.6],
        ]),
        knock(0.18, COWBELL),
      ],
    ],
    [
      'Clac con ñiec',
      0.5,
      [reed(0, 0.16, slide(0.16, 150, 300), DUCK, 0.6, 0.15), knock(0.17, COCONUT)],
    ],
    ['Clac con golpe en la cabeza', 0.55, [knock(0, SKULL), chirp(0.06, 0.25, 2100, 1700, 0.25)]],
  ]),
  effect('plop', 'Plop', 'Algo cae dentro', [
    ['Gota gorda', 0.55, [chirp(0, 0.11, 250, 1050)]],
    ['Plop y burbujas', 0.55, [chirp(0, 0.09, 300, 820), bubbles(0.1, 0.35, 400, 1300, 18, 0.5)]],
    ['Dedo en la mejilla', 0.6, [chirp(0, 0.035, 420, 1350), knock(0, BONGO, [[0, 1]], 0.4)]],
  ]),
  effect('saltar', 'Saltar', 'La baguette salta', [
    ['Muelle de colchón', 0.6, boing(0, 0.5, 190, 15)],
    ['Silbato corto hacia arriba', 0.5, whistle(0, 0.22, [420, 1500])],
    [
      'Muelle y ¡yupi!',
      0.55,
      [...boing(0, 0.25, 230, 22), ...whistle(0.12, 0.25, [700, 1700, 1300], 0.06)],
    ],
  ]),
  effect('tocarBoton', 'Botón', 'Al tocar un botón', [
    ['Naricita: ¡moc!', 0.45, [reed(0, 0.1, slide(0.1, 350, 310), HORN)]],
    ['Pop de burbuja', 0.45, [chirp(0, 0.05, 420, 1250)]],
    ['Patito corto', 0.42, [reed(0, 0.08, slide(0.08, 520, 850), RUBBER)]],
  ]),
  effect('finDiaSuperado', 'Día superado', 'La evaluación, con el objetivo cumplido', [
    [
      'Charanga',
      0.6,
      [
        ...tune([
          [0, 0.12, 262],
          [0.14, 0.12, 262],
          [0.28, 0.12, 330],
          [0.42, 0.2, 392],
          [0.66, 0.1, 330],
          [0.78, 0.5, 523],
        ]),
        knock(
          0,
          BONGO,
          [0, 0.14, 0.28, 0.42, 0.66, 0.78].map((t) => [t, 1] as const),
          0.6,
        ),
        knock(0.78, PAN, [[0, 1]], 0.4),
      ],
    ],
    [
      'Silbato, muelle y campana',
      0.55,
      [...whistle(0, 0.4, [500, 1900]), ...boing(0.4, 0.5, 220), knock(0.75, BELL, [[0, 1]], 0.7)],
    ],
    [
      'Pedo triunfal afinado',
      0.7,
      [
        [0, 0.13, 98],
        [0.16, 0.13, 123],
        [0.32, 0.13, 147],
        [0.48, 0.55, 196],
      ].map(([at, d, hz]) => fart(at!, d!, slide(d!, hz!, hz!), 0.05)),
    ],
  ]),
  effect('finDiaNoSuperado', 'Día suspendido', 'La evaluación, sin llegar al objetivo', [
    [
      'Trombón triste largo',
      0.6,
      [
        reed(0, 0.32, slide(0.32, 196, 190), BRASS),
        reed(0.36, 0.32, slide(0.32, 185, 179), BRASS),
        reed(0.72, 0.32, slide(0.32, 175, 169), BRASS),
        reed(
          1.08,
          1,
          curve(1, (t) => 164 - 30 * t + 7 * Math.sin(2 * Math.PI * 5.5 * t)),
          BRASS,
        ),
      ],
    ],
    [
      'Pinchazo de globo',
      0.6,
      [
        chirp(0, 0.04, 1600, 500),
        reed(
          0.05,
          1.3,
          curve(1.3, (t) => 330 - 200 * t + 40 * Math.sin(2 * Math.PI * 8 * t)),
          RUBBER,
          0.8,
          0.15,
        ),
        chirp(1.45, 0.09, 420, 170, 0.6),
      ],
    ],
    [
      'Grillos y un pedete',
      0.55,
      [
        reed(0, 0.13, slide(0.13, 46, 46), [[4300, 0.004, 1]], 0.5, 0),
        reed(0.32, 0.13, slide(0.13, 46, 46), [[4300, 0.004, 1]], 0.5, 0),
        reed(0.64, 0.13, slide(0.13, 46, 46), [[4300, 0.004, 1]], 0.5, 0),
        fart(1.1, 0.3, slide(0.3, 120, 70), 0.2),
      ],
    ],
  ]),
  effect('corte', 'Corte', 'Cortar: cada rebanada', [
    ['¡Zas! y tabla', 0.6, [splash(0, 0.09, 6000, 1800), knock(0.07, WOOD)]],
    ['Espada de juguete', 0.5, [chirp(0, 0.1, 2600, 900), knock(0.06, BELL, [[0, 1]], 0.4)]],
    ['Serrucho rápido', 0.55, [reed(0, 0.16, slide(0.16, 120, 210, 90), RUBBER)]],
  ]),
  effect('masa', 'Golpe de masa', 'Amasar: cada golpe', [
    ['Bofetón blando', 0.6, [splash(0, 0.07, 1400, 300), knock(0, BONGO, [[0, 1]], 0.8)]],
    ['Barriga', 0.6, [knock(0, WOOD), ...boing(0.01, 0.13, 110, 20, 0.3)]],
    ['Goma apretada', 0.5, [reed(0, 0.09, slide(0.09, 420, 620), RUBBER)]],
  ]),
  effect('crema', 'Crema', 'Decorar: mientras sale la crema', [
    ['Pedorreta de manga', 0.4, [fart(0, 0.16, slide(0.16, 95, 130), 0.2)]],
    ['Burbujas de nata', 0.4, [bubbles(0, 0.18, 300, 900, 40)]],
    ['Chorrito', 0.35, [splash(0, 0.15, 1500, 700), chirp(0, 0.12, 260, 420, 0.5)]],
  ]),
  effect('sacar', 'Sacar del horno', 'Hornear: cada pieza en su punto', [
    ['¡Pop! y bandeja', 0.5, [chirp(0, 0.06, 450, 1300), knock(0.05, PAN, [[0, 1]], 0.4)]],
    ['Tostadora', 0.55, [knock(0, COWBELL), ...boing(0.02, 0.25, 300, 24)]],
    ['Silbidito', 0.45, whistle(0, 0.18, [700, 1700])],
  ]),
  effect('paso', 'Un paso', 'Cada pisada de Pansin', [
    ['Bongo', 0.55, [knock(0, BONGO)]],
    ['Zapato de payaso', 0.45, [reed(0, 0.07, slide(0.07, 380, 560), RUBBER)]],
    ['Chancla', 0.5, [splash(0, 0.05, 2600, 900), knock(0.03, COCONUT, [[0, 1]], 0.6)]],
  ]),
  // Se repite en bucle: dura justo ocho tragos, y empieza y acaba en silencio para que no se note.
  effect('llenar', 'La taza se llena', 'Servir: sin parar mientras cae el café', [
    ['Glu-glú de garrafa', 0.42, gulps(8, 0.115, 210, 360)],
    ['Pajita en el batido', 0.4, gulps(12, 0.075, 320, 420)],
    ['Garganta de camello', 0.45, gulps(5, 0.18, 130, 300)],
  ]),
  effect('rebosar', 'Rebosar', 'Algo se sale: el café, el váter, una tubería', [
    [
      'Resbalón, ¡chof! y goteo',
      0.6,
      [
        ...whistle(0, 0.28, [1300, 420]),
        splash(0.26, 0.4, 2400, 300, 1),
        bubbles(0.32, 0.6, 250, 1100, 26, 0.7),
        fart(0.7, 0.3, slide(0.3, 90, 60), 0.35, 0.6),
      ],
    ],
    [
      'Pato mojado',
      0.55,
      [splash(0, 0.35, 2000, 400), reed(0.1, 0.25, slide(0.25, 380, 210), DUCK)],
    ],
    [
      'Cubo volcado',
      0.6,
      [knock(0, PAN), splash(0.04, 0.5, 1800, 250), bubbles(0.2, 0.5, 200, 800)],
    ],
  ]),
];

const FIGHT_S = 2.8;
/**
 * La refriega de «Anoche»: la amada contra los tres cabezones, a oscuras. Una nube de pelea de dibujos, sin
 * un hueco: debajo, el revuelo; encima, trompazos, muelles, sartenazos, bocinas y cuacs.
 */
export const FIGHT: LayeredSound = {
  seed: 'pelea-anoche',
  volume: 0.55,
  layers: [
    // El revuelo: ropa y aire que van y vienen.
    {
      kind: 'noise',
      durationS: FIGHT_S,
      gain: 0.4,
      cutoff: curve(FIGHT_S, (t) => 900 + 600 * Math.sin(2 * Math.PI * 5.5 * t), 160),
      q: 1.4,
      envelope: [
        [0, 0],
        [0.05, 1],
        [FIGHT_S - 0.25, 0.9],
        [FIGHT_S, 0],
      ],
    },
    // Pisotones y puñetazos, atropellados.
    knock(0.02, BONGO, scramble(23, 0.13, 0.095), 0.75),
    knock(0.16, COCONUT, [
      [0, 1],
      [0.52, 0.8],
      [0.6, 1],
      [1.35, 1],
      [1.43, 0.7],
      [2.15, 1],
    ]),
    ...boing(0.24, 0.35, 190, 19, 0.5),
    reed(0.5, 0.16, slide(0.16, 330, 230), DUCK, 0.7),
    knock(0.82, PAN, [[0, 1]], 0.8),
    ...whistle(0.9, 0.32, [600, 1900]),
    reed(1.2, 0.14, slide(0.14, 300, 290), HORN, 0.7),
    ...boing(1.42, 0.4, 260, 23, 0.55),
    reed(1.72, 0.12, slide(0.12, 520, 820), RUBBER, 0.6),
    ...whistle(1.85, 0.3, [1700, 420]),
    knock(2.14, PAN, [[0, 1]], 0.9, 0.65),
    fart(2.24, 0.28, slide(0.28, 130, 80), 0.3, 0.7),
    reed(2.5, 0.2, slide(0.2, 380, 250), DUCK, 0.6),
  ],
};

/** La receta de una variante de ese efecto. */
export const findGoofy = (effectId: string, variantId: string): LayeredSound | undefined =>
  GOOFY_EFFECTS.find(({ id }) => id === effectId)?.variantes.find(({ id }) => id === variantId)
    ?.sound;
