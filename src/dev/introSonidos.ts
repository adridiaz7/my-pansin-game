/**
 * Sonidos sintéticos nuevos para la intro, por capas (`audio/layers.ts`): candidatos para la mesa.
 * Los que elija el autor pasarán al catálogo del juego. Puro: solo datos.
 */
import type { Curve, LayeredSound, Layer, Mode } from '../audio/layers';

export interface SonidoCapas {
  readonly id: string;
  readonly descripcion: string;
  readonly sonido: LayeredSound;
}

/** Se apaga desde el golpe. */
const cae = (hasta: number, desde = 0): Curve => [
  [desde, 1],
  [desde + (hasta - desde) * 0.3, 0.35],
  [hasta, 0],
];
/** Pulsos cortos en esos momentos: chirridos, pitidos. */
const pulsos = (momentos: readonly number[], dura: number): Curve => [
  [0, 0],
  ...momentos.flatMap((en): [number, number][] => [
    [en, 0],
    [en + dura * 0.25, 1],
    [en + dura * 0.7, 0.8],
    [en + dura, 0],
  ]),
];
const serie = (cuantos: number, cada: number, desde = 0) =>
  Array.from({ length: cuantos }, (_, i) => desde + i * cada);

const TABLON: readonly Mode[] = [
  [85, 0.13, 1],
  [172, 0.09, 0.7],
  [390, 0.05, 0.4],
  [830, 0.02, 0.25],
];
const TABLA: readonly Mode[] = [
  [240, 0.05, 1],
  [560, 0.03, 0.6],
  [1240, 0.015, 0.3],
];
const ESLABON: readonly Mode[] = [
  [2350, 0.05, 1],
  [3720, 0.04, 0.8],
  [5480, 0.03, 0.5],
];
const SARTEN: readonly Mode[] = [
  [520, 0.35, 1],
  [1130, 0.28, 0.7],
  [2240, 0.2, 0.5],
];
const TACON: readonly Mode[] = [
  [900, 0.02, 1],
  [2100, 0.012, 0.6],
];
const BLANDO: readonly Mode[] = [
  [130, 0.03, 1],
  [260, 0.02, 0.5],
];

const s = (
  id: string,
  descripcion: string,
  volume: number,
  layers: readonly Layer[],
  echo?: LayeredSound['echo'],
): SonidoCapas => ({
  id,
  descripcion,
  sonido: { seed: id, volume, layers, ...(echo ? { echo } : {}) },
});

const chirrido = (cada: number, hz: number, desde: number[]): Layer => ({
  kind: 'tone',
  durationS: 2.4,
  gain: 0.6,
  frequency: [[0, hz]],
  envelope: pulsos(
    desde.flatMap((en) => serie(4, cada, en)),
    cada * 0.7,
  ),
});
const golpeGrave = (hz: number, dura: number, gain: number): Layer => ({
  kind: 'tone',
  durationS: dura,
  gain,
  frequency: [
    [0, hz],
    [dura, hz * 0.45],
  ],
  envelope: cae(dura),
});
const astillas = (gain: number, dura = 0.18): Layer => ({
  kind: 'noise',
  durationS: dura,
  gain,
  cutoff: [
    [0, 2600],
    [dura, 500],
  ],
  q: 0.8,
  envelope: cae(dura),
});
const pasitos = (cuantos: number, cada: number, modes: readonly Mode[]): Layer => ({
  kind: 'knock',
  durationS: cuantos * cada + 0.15,
  gain: 0.9,
  hits: serie(cuantos, cada).map((en, i) => [en, i % 2 ? 0.7 : 1] as const),
  modes,
});
const pedo = (dura: number, rate: Curve, gain = 0.9, at = 0): Layer => ({
  kind: 'flap',
  at,
  durationS: dura,
  gain,
  rate,
  jitter: 0.35,
  modes: [
    [190, 0.012, 1],
    [430, 0.008, 0.6],
    [900, 0.004, 0.3],
  ],
  envelope: [
    [0, 0],
    [0.03, 1],
    [dura * 0.8, 0.8],
    [dura, 0],
  ],
});
const papel = (dura: number, de: number, a: number, gain = 0.8, at = 0): Layer => ({
  kind: 'noise',
  at,
  durationS: dura,
  gain,
  cutoff: [
    [0, de],
    [dura, a],
  ],
  q: 0.7,
  envelope: [
    [0, 0],
    [dura * 0.35, 1],
    [dura * 0.6, 0.5],
    [dura, 0],
  ],
});
const gallo = (id: string, descripcion: string, base: number, tramos: Curve, dura: number) =>
  s(
    id,
    descripcion,
    0.5,
    [1, 2, 3, 4].map((armonico) => ({
      kind: 'tone' as const,
      durationS: dura,
      gain: [0.6, 0.8, 0.5, 0.3][armonico - 1]!,
      frequency: tramos.map(([en, x]) => [en, x * base * armonico] as const),
      envelope: [
        [0, 0],
        [0.04, 1],
        [0.16, 0.9],
        [0.2, 0.1],
        [0.24, 1],
        [0.36, 0.9],
        [0.4, 0.1],
        [0.45, 1],
        [dura * 0.8, 0.9],
        [dura, 0],
      ] as const,
    })),
  );

export const CAPAS = {
  grillos: [
    s('grillo-solo', 'Un grillo, cri, cri', 0.25, [chirrido(0.045, 4300, [0.1, 1.1, 2])]),
    s('grillos-coro', 'Dos grillos que se contestan', 0.25, [
      chirrido(0.045, 4300, [0.1, 1.2]),
      { ...chirrido(0.04, 3700, [0.6, 1.75]), gain: 0.4 },
    ]),
    s('grillo-cansado', 'Un grillo cansado, que baja de tono', 0.25, [
      {
        ...chirrido(0.07, 3900, [0.1, 1.2]),
        frequency: [
          [0, 3900],
          [2.4, 3100],
        ],
      } as Layer,
    ]),
  ],
  asoman: [
    s('asoma-corcho', 'Corcho: pop', 0.45, [
      {
        kind: 'tone',
        durationS: 0.09,
        gain: 1,
        frequency: [
          [0, 260],
          [0.09, 900],
        ],
        envelope: cae(0.09),
      },
    ]),
    s('asoma-muelle', 'Muelle: boing', 0.4, [
      {
        kind: 'tone',
        durationS: 0.6,
        gain: 1,
        frequency: serie(25, 0.025).map((en, i) => [en, (i % 2 ? 330 : 210) + en * 150] as const),
        envelope: cae(0.6),
      },
    ]),
    s('asoma-silbato', 'Silbato de émbolo, hacia arriba', 0.35, [
      {
        kind: 'tone',
        durationS: 0.35,
        gain: 1,
        frequency: [
          [0, 500],
          [0.35, 1500],
        ],
        envelope: [
          [0, 0],
          [0.05, 1],
          [0.3, 0.8],
          [0.35, 0],
        ],
      },
    ]),
  ],
  interruptor: [
    s('interruptor-clac', 'Clac de interruptor viejo', 0.5, [
      {
        kind: 'knock',
        durationS: 0.12,
        gain: 1,
        hits: [
          [0, 0.5],
          [0.035, 1],
        ],
        modes: TACON,
      },
    ]),
    s('interruptor-bombilla', 'Clac y la bombilla que se funde', 0.45, [
      { kind: 'knock', durationS: 0.08, gain: 0.9, hits: [[0, 1]], modes: TACON },
      {
        kind: 'tone',
        at: 0.05,
        durationS: 0.5,
        gain: 0.4,
        frequency: [
          [0, 1800],
          [0.5, 240],
        ],
        envelope: cae(0.5),
      },
    ]),
  ],
  chichon: [
    s('chichon-sarten', 'Sartenazo', 0.6, [
      { kind: 'knock', durationS: 1, gain: 1, hits: [[0, 1]], modes: SARTEN },
      golpeGrave(150, 0.15, 0.7),
    ]),
    s('chichon-coco', 'Coco hueco', 0.6, [
      {
        kind: 'knock',
        durationS: 0.3,
        gain: 1,
        hits: [[0, 1]],
        modes: [
          [620, 0.035, 1],
          [980, 0.02, 0.5],
        ],
      },
    ]),
    s('chichon-pajaritos', 'Golpe y pajaritos dando vueltas', 0.5, [
      golpeGrave(160, 0.2, 1),
      {
        kind: 'tone',
        at: 0.3,
        durationS: 1.4,
        gain: 0.45,
        frequency: serie(15, 0.1).map((en, i) => [en, i % 2 ? 3200 : 2300] as const),
        envelope: pulsos(serie(7, 0.2), 0.14),
      },
    ]),
  ],
  pasitos: [
    s('pasitos-puntillas', 'De puntillas: tip, tip, tip', 0.4, [pasitos(8, 0.12, TACON)]),
    s('pasitos-botas', 'Botitas a la carrera', 0.5, [
      pasitos(8, 0.12, BLANDO),
      { ...pasitos(8, 0.12, TABLA), gain: 0.4 } as Layer,
    ]),
    s('pasitos-xilofono', 'Xilófono de dibujos animados', 0.4, [
      {
        kind: 'knock',
        durationS: 1.1,
        gain: 1,
        hits: serie(8, 0.12).map((en) => [en, 1] as const),
        modes: [
          [1050, 0.05, 1],
          [3100, 0.02, 0.3],
        ],
      },
    ]),
  ],
  zapato: [
    s('zapato-tacon', 'Tacón en la piedra, con dos botes', 0.5, [
      {
        kind: 'knock',
        durationS: 0.6,
        gain: 1,
        hits: [
          [0, 1],
          [0.17, 0.5],
          [0.27, 0.25],
        ],
        modes: TACON,
      },
    ]),
    s(
      'zapato-triste',
      'Tacón con eco, solo en la calle',
      0.5,
      [
        {
          kind: 'knock',
          durationS: 0.5,
          gain: 1,
          hits: [
            [0, 1],
            [0.2, 0.4],
          ],
          modes: [...TACON, [420, 0.04, 0.8]],
        },
      ],
      { delayS: 0.22, feedback: 0.4 },
    ),
  ],
  tablon: [
    s('tablon-mazazo', 'Mazazo de madera maciza', 0.85, [
      { kind: 'knock', durationS: 0.9, gain: 1, hits: [[0, 1]], modes: TABLON },
      golpeGrave(95, 0.35, 0.9),
      astillas(0.4),
    ]),
    s('tablon-traqueteo', 'Golpe y traqueteo hasta asentarse', 0.8, [
      {
        kind: 'knock',
        durationS: 1,
        gain: 1,
        hits: [
          [0, 1],
          [0.2, 0.5],
          [0.33, 0.35],
          [0.42, 0.2],
          [0.49, 0.12],
        ],
        modes: TABLON,
      },
      golpeGrave(100, 0.3, 0.7),
      astillas(0.3),
    ]),
    s('tablon-terremoto', 'Tan pesado que tiembla la calle', 0.9, [
      { kind: 'knock', durationS: 0.9, gain: 0.8, hits: [[0, 1]], modes: TABLON },
      golpeGrave(62, 1, 1),
      {
        kind: 'noise',
        durationS: 1.1,
        gain: 0.45,
        cutoff: [
          [0, 700],
          [1.1, 120],
        ],
        q: 0.7,
        envelope: cae(1.1),
      },
    ]),
    s('tablon-hueco', 'Tabla hueca, más de broma', 0.7, [
      { kind: 'knock', durationS: 0.5, gain: 1, hits: [[0, 1]], modes: TABLA },
      golpeGrave(180, 0.15, 0.6),
    ]),
  ],
  shitty: [
    s('shitty-corto', 'Golpe y pedo corto', 0.8, [
      { kind: 'knock', durationS: 0.6, gain: 0.8, hits: [[0, 1]], modes: TABLON },
      pedo(
        0.45,
        [
          [0, 75],
          [0.45, 48],
        ],
        1,
        0.12,
      ),
    ]),
    s('shitty-largo', 'Golpe y pedo largo, que se va desinflando', 0.8, [
      { kind: 'knock', durationS: 0.6, gain: 0.8, hits: [[0, 1]], modes: TABLON },
      pedo(
        1.5,
        [
          [0, 95],
          [0.5, 60],
          [1.1, 42],
          [1.5, 24],
        ],
        1,
        0.12,
      ),
    ]),
    s('shitty-pregunta', 'Golpe y pedito que pregunta', 0.75, [
      { kind: 'knock', durationS: 0.6, gain: 0.8, hits: [[0, 1]], modes: TABLON },
      pedo(
        0.5,
        [
          [0, 45],
          [0.3, 60],
          [0.5, 130],
        ],
        1,
        0.35,
      ),
    ]),
  ],
  balanceo: [
    s('balanceo-oxidado', 'Clavo oxidado: ñiiic, ñoooc', 0.35, [
      {
        kind: 'flap',
        durationS: 1.5,
        gain: 1,
        rate: [
          [0, 90],
          [0.5, 170],
          [0.75, 150],
          [1.5, 70],
        ],
        jitter: 0.12,
        modes: [
          [1150, 0.006, 1],
          [2300, 0.004, 0.7],
        ],
        envelope: [
          [0, 0],
          [0.2, 1],
          [0.6, 0.1],
          [0.85, 0.1],
          [1.1, 0.9],
          [1.5, 0],
        ],
      },
    ]),
    s('balanceo-madera', 'Madera que cruje despacio', 0.4, [
      {
        kind: 'flap',
        durationS: 1.2,
        gain: 1,
        rate: [
          [0, 18],
          [0.6, 42],
          [1.2, 14],
        ],
        jitter: 0.3,
        modes: TABLA,
        envelope: [
          [0, 0],
          [0.3, 1],
          [0.9, 0.8],
          [1.2, 0],
        ],
      },
    ]),
  ],
  cadenas: [
    s('cadenas-tiron', 'Tirón de cadena y tope de madera', 0.5, [
      {
        kind: 'knock',
        durationS: 0.6,
        gain: 0.7,
        hits: [0, 0.04, 0.07, 0.12, 0.16, 0.21, 0.3].map((en, i) => [en, 1 - i * 0.1] as const),
        modes: ESLABON,
      },
      { kind: 'knock', at: 0.2, durationS: 0.4, gain: 1, hits: [[0, 1]], modes: TABLA },
    ]),
    s('cadenas-tintineo', 'Solo el tintineo', 0.35, [
      {
        kind: 'knock',
        durationS: 0.8,
        gain: 1,
        hits: [0, 0.05, 0.11, 0.2, 0.33, 0.5].map((en, i) => [en, 1 - i * 0.14] as const),
        modes: ESLABON,
      },
    ]),
  ],
  gallo: [
    gallo(
      'gallo-normal',
      'Quiquiriquí de juguete',
      520,
      [
        [0, 1],
        [0.18, 1.15],
        [0.24, 1.2],
        [0.4, 1.3],
        [0.45, 1.5],
        [0.8, 1.65],
        [1.4, 1],
      ],
      1.4,
    ),
    gallo(
      'gallo-roto',
      'Gallo que se queda sin aire',
      430,
      [
        [0, 1],
        [0.18, 1.1],
        [0.24, 1.2],
        [0.4, 1.3],
        [0.45, 1.6],
        [0.7, 1.7],
        [0.74, 2.3],
        [1, 1.5],
        [1.7, 0.55],
      ],
      1.7,
    ),
  ],
  carta: [
    s('carta-abre', 'Papel que se despliega', 0.35, [
      papel(0.16, 3000, 5200),
      papel(0.2, 4500, 2600, 0.7, 0.18),
    ]),
    s('carta-arruga', 'Papel arrugado a puñados', 0.4, [
      {
        kind: 'noise',
        durationS: 0.7,
        gain: 1,
        cutoff: [
          [0, 3800],
          [0.7, 2600],
        ],
        q: 0.8,
        envelope: pulsos([0, 0.06, 0.11, 0.2, 0.26, 0.36, 0.41, 0.52, 0.6], 0.05),
      },
    ]),
  ],
  pagina: [
    s('pagina-suave', 'Página que pasa: fsss', 0.35, [papel(0.32, 1800, 5200)]),
    s('pagina-seca', 'Página con chasquido al caer', 0.4, [
      papel(0.25, 2000, 5000),
      { kind: 'knock', at: 0.24, durationS: 0.1, gain: 0.5, hits: [[0, 1]], modes: BLANDO },
    ]),
  ],
  libro: [
    s('libro-golpe', 'Libro gordo que se cierra', 0.6, [
      { kind: 'knock', durationS: 0.35, gain: 1, hits: [[0, 1]], modes: BLANDO },
      papel(0.12, 900, 400, 0.5),
    ]),
    s('libro-polvo', 'Se cierra y suelta polvo', 0.55, [
      { kind: 'knock', durationS: 0.35, gain: 1, hits: [[0, 1]], modes: BLANDO },
      papel(0.6, 1500, 500, 0.35, 0.05),
    ]),
  ],
  pedoTrompeta: [
    s('pedo-trompeta', 'Trompetilla, casi una melodía', 0.6, [
      pedo(0.9, [
        [0, 110],
        [0.25, 110],
        [0.27, 147],
        [0.5, 147],
        [0.52, 98],
        [0.9, 92],
      ]),
    ]),
    s('pedo-moto', 'Moto que no arranca', 0.65, [
      pedo(0.3, [
        [0, 30],
        [0.3, 55],
      ]),
      pedo(
        0.3,
        [
          [0, 30],
          [0.3, 60],
        ],
        0.9,
        0.42,
      ),
      pedo(
        0.9,
        [
          [0, 35],
          [0.4, 90],
          [0.9, 40],
        ],
        1,
        0.84,
      ),
    ]),
  ],
} satisfies Record<string, readonly SonidoCapas[]>;
