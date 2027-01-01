/**
 * Catálogo de efectos de sonido (ZzFX). Son datos puros: no importan ZzFX ni el navegador,
 * así que se pueden probar en Node. Cada efecto tiene 3 o 4 variantes claramente distintas
 * (otra forma de onda o de envolvente, no solo otro tono).
 *
 * Los nombres de los efectos de microjuego (`moneda_coger`, `plop`...) son los que declaran
 * los `sounds` de cada microjuego: no se cambian sin cambiar también el microjuego.
 */
import { type Rng, pick } from '../core/rng';

/** Parámetros con nombre. Los que faltan toman el valor por defecto de ZzFX (ver `toZzfxArray`). */
export interface SfxParams {
  /** Volumen del propio sonido (0 a 1). */
  readonly volume?: number;
  /** Frecuencia inicial en Hz. */
  readonly frequency?: number;
  /** Segundos de subida. */
  readonly attack?: number;
  /** Segundos de mantenimiento. */
  readonly sustain?: number;
  /** Segundos de bajada final. */
  readonly release?: number;
  /** Forma de onda: 0 seno, 1 triángulo, 2 diente de sierra, 3 tangente, 4 ruido, 5 cuadrada. */
  readonly shape?: number;
  /** Curva de la forma (en la cuadrada, es el ciclo de trabajo: 0.5 es la cuadrada clásica). */
  readonly shapeCurve?: number;
  /** Deslizamiento de frecuencia: positivo sube, negativo baja. */
  readonly slide?: number;
  readonly deltaSlide?: number;
  /** Salto de tono a mitad del sonido, en Hz. */
  readonly pitchJump?: number;
  /** Segundos hasta el salto de tono. */
  readonly pitchJumpTime?: number;
  /** Segundos entre repeticiones (con `tremolo` hace un trémolo rítmico). */
  readonly repeatTime?: number;
  /** Cantidad de ruido mezclado en la frecuencia (0 a 1). */
  readonly noise?: number;
  /** Modulación de frecuencia (vibrato o sonido metálico). */
  readonly modulation?: number;
  /** Reducción de bits (sonido sucio o de radio). */
  readonly bitCrush?: number;
  /** Eco: segundos de retardo. */
  readonly delay?: number;
  /** Volumen del mantenimiento (0 a 1). */
  readonly sustainVolume?: number;
  /** Segundos de caída desde el ataque hasta el mantenimiento. */
  readonly decay?: number;
  /** Profundidad del trémolo (con `repeatTime`). */
  readonly tremolo?: number;
  /** Filtro: frecuencia de corte en Hz (positivo, paso bajo; negativo, paso alto). */
  readonly filter?: number;
}

/**
 * Pasa los parámetros con nombre a la lista posicional que espera ZzFX (21 valores, en su orden).
 * El segundo valor es la aleatoriedad de ZzFX: se fija a 0 porque ZzFX la calcula con
 * `Math.random()`; la variación la hacemos nosotros con el RNG (`pitchVariation`).
 */
export function toZzfxArray(p: SfxParams): number[] {
  return [
    p.volume ?? 1,
    0,
    p.frequency ?? 220,
    p.attack ?? 0,
    p.sustain ?? 0,
    p.release ?? 0.1,
    p.shape ?? 0,
    p.shapeCurve ?? 1,
    p.slide ?? 0,
    p.deltaSlide ?? 0,
    p.pitchJump ?? 0,
    p.pitchJumpTime ?? 0,
    p.repeatTime ?? 0,
    p.noise ?? 0,
    p.modulation ?? 0,
    p.bitCrush ?? 0,
    p.delay ?? 0,
    p.sustainVolume ?? 1,
    p.decay ?? 0,
    p.tremolo ?? 0,
    p.filter ?? 0,
  ];
}

export interface SfxVariant {
  /** Identificador único, por ejemplo `tocarBoton-1`. */
  readonly id: string;
  readonly descripcion: string;
  readonly params: SfxParams;
}

export interface SfxEffect {
  /** Nombre que pide el código (`ctx.playSound('plop')`, o el nombre interno de la interfaz). */
  readonly id: string;
  /** Nombre en español para la mesa de sonidos. */
  readonly nombre: string;
  /** Dónde suena. */
  readonly uso: string;
  readonly variantes: readonly SfxVariant[];
}

/** Variación de tono por defecto de los efectos repetitivos: ±4 %. */
export const PITCH_VARIATION = 0.04;

/**
 * Multiplicador de velocidad de reproducción para un sonido repetitivo: 1 ± PITCH_VARIATION.
 * Con el RNG con semilla, la misma partida suena igual en cada reproducción de prueba.
 */
export function pitchVariation(rng: Rng): number {
  return 1 + (rng.next() * 2 - 1) * PITCH_VARIATION;
}

/** Una variante al azar del efecto, con el RNG. */
export function chooseVariant(effect: SfxEffect, rng: Rng): SfxVariant {
  return pick(rng, effect.variantes);
}

const fx = (
  id: string,
  nombre: string,
  uso: string,
  variantes: readonly (readonly [string, SfxParams])[],
): SfxEffect => ({
  id,
  nombre,
  uso,
  variantes: variantes.map(([descripcion, params], index) => ({
    id: `${id}-${index + 1}`,
    descripcion,
    params,
  })),
});

export const SFX_EFECTOS: readonly SfxEffect[] = [
  // ---- Interfaz y tienda -------------------------------------------------------------------
  fx('tocarBoton', 'Tocar botón', 'Al pulsar cualquier botón de la interfaz.', [
    ['Clic seco', { volume: 0.5, frequency: 660, release: 0.04, shape: 5, shapeCurve: 0.5 }],
    ['Pop redondo', { volume: 0.5, frequency: 440, slide: 3, release: 0.08 }],
    ['Tap de madera', { volume: 0.55, frequency: 300, shape: 1, noise: 0.3, release: 0.05 }],
  ]),
  fx('acierto', 'Acierto', 'Pedido bien hecho o microjuego ganado.', [
    [
      'Ding de dos notas',
      {
        volume: 0.6,
        frequency: 523,
        attack: 0.01,
        release: 0.2,
        pitchJump: 260,
        pitchJumpTime: 0.08,
      },
    ],
    [
      'Arpegio subiendo',
      { volume: 0.5, frequency: 392, release: 0.18, pitchJump: 200, pitchJumpTime: 0.05, shape: 1 },
    ],
    [
      'Fanfarria mínima',
      {
        volume: 0.4,
        frequency: 660,
        shape: 5,
        shapeCurve: 0.3,
        pitchJump: 330,
        pitchJumpTime: 0.1,
        release: 0.25,
      },
    ],
  ]),
  fx('fallo', 'Fallo', 'Pedido mal hecho o microjuego perdido.', [
    ['Bocinazo bajo', { volume: 0.6, frequency: 180, shape: 2, slide: -2, release: 0.3 }],
    [
      'Zumbido de concurso',
      { volume: 0.5, frequency: 120, shape: 5, shapeCurve: 0.2, noise: 0.2, release: 0.2 },
    ],
    [
      'Trombón triste',
      {
        volume: 0.5,
        frequency: 260,
        slide: -4,
        shape: 1,
        modulation: 3,
        sustain: 0.15,
        release: 0.3,
      },
    ],
  ]),
  fx('racha', 'Racha', 'Cada pedido perfecto seguido de la racha, con más fuerza.', [
    ['Subida de cohete', { volume: 0.5, frequency: 300, slide: 4, release: 0.3, shape: 2 }],
    [
      'Tres campanazos',
      { volume: 0.5, frequency: 784, sustain: 0.05, release: 0.3, repeatTime: 0.1, tremolo: 0.8 },
    ],
    ['Chisporroteo', { volume: 0.4, frequency: 200, slide: 6, shape: 4, noise: 0.3, release: 0.3 }],
  ]),
  fx('moneda', 'Moneda', 'Al ganar dinero (bote, cobro, premio).', [
    [
      'Clink agudo',
      {
        volume: 0.4,
        frequency: 1675,
        sustain: 0.06,
        release: 0.24,
        shape: 1,
        shapeCurve: 1.82,
        pitchJump: 837,
        pitchJumpTime: 0.06,
      },
    ],
    [
      'Moneda grave',
      {
        volume: 0.4,
        frequency: 660,
        pitchJump: 330,
        pitchJumpTime: 0.04,
        shape: 5,
        shapeCurve: 0.5,
        release: 0.18,
      },
    ],
    [
      'Cajón de monedas',
      { volume: 0.45, frequency: 500, attack: 0.005, shape: 4, noise: 0.5, release: 0.15 },
    ],
  ]),
  fx('clienteContento', 'Cliente contento', 'Cuando un cliente se va satisfecho.', [
    [
      'Gorjeo alegre',
      { volume: 0.45, frequency: 880, slide: 2, pitchJump: 220, pitchJumpTime: 0.1, release: 0.15 },
    ],
    [
      'Aplauso de tres',
      {
        volume: 0.5,
        frequency: 700,
        attack: 0.01,
        shape: 4,
        noise: 0.4,
        repeatTime: 0.07,
        tremolo: 0.7,
        release: 0.3,
      },
    ],
    ['¡Olé!', { volume: 0.4, frequency: 440, slide: 3, shape: 1, sustain: 0.12, release: 0.25 }],
  ]),
  fx('clienteEnfadado', 'Cliente enfadado', 'Cuando un cliente se va enfadado.', [
    [
      'Bufido',
      {
        volume: 0.5,
        frequency: 140,
        shape: 4,
        noise: 0.6,
        attack: 0.02,
        sustain: 0.1,
        release: 0.3,
      },
    ],
    [
      'Grito corto',
      { volume: 0.5, frequency: 300, slide: -3, shape: 2, bitCrush: 0.3, release: 0.2 },
    ],
    [
      'Refunfuño grave',
      { volume: 0.5, frequency: 110, shape: 5, shapeCurve: 0.3, modulation: 2, release: 0.25 },
    ],
  ]),
  fx('finDiaSuperado', 'Fin de día superado', 'Al cerrar el día con el objetivo cumplido.', [
    [
      'Fanfarria de tres notas',
      {
        volume: 0.5,
        frequency: 523,
        pitchJump: 262,
        pitchJumpTime: 0.15,
        sustain: 0.1,
        shape: 5,
        shapeCurve: 0.4,
        release: 0.4,
      },
    ],
    [
      'Campana de tienda',
      {
        volume: 0.5,
        frequency: 880,
        pitchJump: -220,
        pitchJumpTime: 0.2,
        decay: 0.2,
        release: 0.8,
      },
    ],
    [
      'Bombo y platillo',
      {
        volume: 0.6,
        frequency: 120,
        shape: 5,
        shapeCurve: 0.6,
        noise: 0.2,
        sustain: 0.1,
        release: 0.35,
      },
    ],
  ]),
  fx('finDiaNoSuperado', 'Fin de día no superado', 'Al cerrar el día sin llegar al objetivo.', [
    [
      'Trombón hundido',
      { volume: 0.5, frequency: 300, slide: -5, shape: 1, sustain: 0.2, release: 0.4 },
    ],
    [
      'Tetera que se apaga',
      { volume: 0.45, frequency: 700, slide: -2, modulation: 4, sustain: 0.2, release: 0.4 },
    ],
    [
      'Campana rota',
      {
        volume: 0.5,
        frequency: 440,
        shape: 4,
        noise: 0.3,
        pitchJump: -180,
        pitchJumpTime: 0.15,
        release: 0.6,
      },
    ],
  ]),
  // ---- Baño e historia ---------------------------------------------------------------------
  fx('puertaBano', 'Puerta del baño al abrirse', 'Cuando Pansin sale del baño.', [
    [
      'Chirrido de bisagra',
      { volume: 0.5, frequency: 500, slide: 2.5, modulation: 8, sustain: 0.1, release: 0.3 },
    ],
    [
      'Pestillo y crujido',
      { volume: 0.45, frequency: 300, shape: 4, noise: 0.5, attack: 0.01, release: 0.2 },
    ],
    [
      'Bisagra larga',
      { volume: 0.5, frequency: 380, slide: 1, modulation: 15, sustain: 0.25, release: 0.4 },
    ],
  ]),
  fx('sable.enciende', 'Sable que se enciende', 'Al empezar el duelo y al recuperar la barra.', [
    [
      'Arranque grave',
      { volume: 0.5, frequency: 70, slide: 5, shape: 2, attack: 0.05, sustain: 0.18, release: 0.3 },
    ],
    [
      'Arranque con chispa',
      {
        volume: 0.5,
        frequency: 110,
        slide: 8,
        shape: 2,
        noise: 0.3,
        attack: 0.02,
        sustain: 0.12,
        release: 0.3,
      },
    ],
    [
      'Zumbido que sube',
      {
        volume: 0.5,
        frequency: 60,
        slide: 3,
        shape: 1,
        modulation: 30,
        attack: 0.1,
        sustain: 0.25,
        release: 0.25,
      },
    ],
  ]),
  fx('sable.barrido', 'Sable al vuelo', 'Cuando el jefe descarga un golpe.', [
    [
      'Barrido corto',
      {
        volume: 0.4,
        frequency: 180,
        slide: -4,
        shape: 2,
        noise: 0.15,
        attack: 0.04,
        sustain: 0.05,
        release: 0.18,
      },
    ],
    [
      'Barrido largo',
      {
        volume: 0.4,
        frequency: 140,
        slide: -2,
        shape: 2,
        noise: 0.1,
        attack: 0.08,
        sustain: 0.1,
        release: 0.25,
      },
    ],
    [
      'Barrido agudo',
      {
        volume: 0.35,
        frequency: 320,
        slide: -7,
        shape: 1,
        noise: 0.2,
        attack: 0.03,
        sustain: 0.04,
        release: 0.15,
      },
    ],
  ]),
  fx('sable.choque', 'Choque de sables', 'Al parar un golpe y en el tajo final.', [
    [
      'Chispazo con golpe',
      {
        volume: 0.8,
        frequency: 420,
        slide: -9,
        shape: 3,
        noise: 0.9,
        attack: 0.002,
        sustain: 0.05,
        release: 0.35,
      },
    ],
    [
      'Chispazo seco',
      {
        volume: 0.8,
        frequency: 700,
        slide: -12,
        shape: 4,
        noise: 0.6,
        attack: 0.002,
        sustain: 0.03,
        release: 0.2,
      },
    ],
    [
      'Choque grave',
      {
        volume: 0.9,
        frequency: 160,
        slide: -3,
        shape: 3,
        noise: 0.8,
        attack: 0.002,
        sustain: 0.08,
        release: 0.45,
      },
    ],
  ]),
  fx('sable.chispa', 'Chisporroteo de sables', 'Cada empujón del choque final.', [
    [
      'Chispa corta',
      {
        volume: 0.35,
        frequency: 900,
        slide: -14,
        shape: 4,
        noise: 0.5,
        attack: 0.001,
        sustain: 0.01,
        release: 0.08,
      },
    ],
    [
      'Chispa doble',
      {
        volume: 0.35,
        frequency: 620,
        slide: -8,
        shape: 3,
        noise: 0.7,
        attack: 0.001,
        sustain: 0.02,
        release: 0.1,
      },
    ],
    [
      'Chispa fina',
      {
        volume: 0.3,
        frequency: 1400,
        slide: -20,
        shape: 2,
        noise: 0.4,
        attack: 0.001,
        sustain: 0.01,
        release: 0.06,
      },
    ],
  ]),
  fx('portazo', 'Portazo', 'Cuando una puerta se cierra de golpe.', [
    [
      'Portazo seco',
      {
        volume: 0.9,
        frequency: 90,
        shape: 4,
        noise: 0.8,
        attack: 0.002,
        sustain: 0.02,
        decay: 0.1,
        release: 0.3,
      },
    ],
    [
      'Portazo con eco',
      { volume: 0.8, frequency: 70, shape: 4, noise: 0.7, delay: 0.15, release: 0.4 },
    ],
    [
      'Puerta de madera',
      {
        volume: 0.8,
        frequency: 120,
        shape: 5,
        shapeCurve: 0.3,
        noise: 0.4,
        decay: 0.15,
        release: 0.35,
      },
    ],
  ]),
  fx(
    'pasos',
    'Pasos',
    'Pasos de Pansin o de un cliente al caminar. Se repite: con variación de tono.',
    [
      [
        'Pasos de zapato',
        {
          volume: 0.35,
          frequency: 120,
          shape: 4,
          noise: 0.9,
          attack: 0.002,
          sustain: 0.005,
          release: 0.05,
        },
      ],
      [
        'Pasos ligeros',
        { volume: 0.3, frequency: 200, shape: 4, noise: 0.6, attack: 0.001, release: 0.04 },
      ],
      [
        'Pasos pesados',
        { volume: 0.45, frequency: 70, shape: 4, noise: 1, release: 0.08, bitCrush: 0.1 },
      ],
    ],
  ),
  fx('campanilla', 'Campanilla de la puerta', 'Cuando entra un cliente a la tienda.', [
    [
      'Campanilla doble',
      { volume: 0.4, frequency: 2200, sustain: 0.02, repeatTime: 0.15, tremolo: 0.3, release: 0.5 },
    ],
    ['Cascabel', { volume: 0.4, frequency: 2600, noise: 0.1, modulation: 1.5, release: 0.4 }],
    [
      'Campanilla de tienda',
      { volume: 0.4, frequency: 1760, pitchJump: 440, pitchJumpTime: 0.05, release: 0.6 },
    ],
  ]),
  fx(
    'banoPansin',
    'Ruidos del baño de Pansin',
    'Ruidos cómicos del baño, espaciados y sin tapar los de acierto y fallo.',
    [
      [
        'Gorgoteo',
        {
          volume: 0.5,
          frequency: 180,
          slide: 3,
          modulation: 12,
          repeatTime: 0.05,
          tremolo: 0.6,
          sustain: 0.15,
          release: 0.3,
        },
      ],
      ['Chorrito', { volume: 0.4, frequency: 900, shape: 4, noise: 0.8, slide: -3, release: 0.25 }],
      [
        'Plop de cañería',
        { volume: 0.5, frequency: 300, slide: -6, attack: 0.002, release: 0.12, shape: 0 },
      ],
      [
        'Tubo que ronca',
        { volume: 0.45, frequency: 90, shape: 1, modulation: 6, sustain: 0.3, release: 0.4 },
      ],
    ],
  ),
  fx(
    'tripas',
    'Rugido de tripas',
    'Le rugen las tripas a Pansin: grave y ondulante, con más de animal que de cañería.',
    [
      [
        'Fiera con hambre',
        {
          volume: 0.5,
          frequency: 75,
          shape: 2,
          slide: 0.6,
          deltaSlide: -0.9,
          modulation: 4,
          noise: 0.25,
          repeatTime: 0.09,
          tremolo: 0.35,
          attack: 0.12,
          sustain: 0.4,
          release: 0.35,
          filter: 700,
        },
      ],
      [
        'Portón viejo',
        {
          volume: 0.65,
          frequency: 55,
          shape: 1,
          slide: 1.8,
          modulation: 9,
          repeatTime: 0.16,
          tremolo: 0.5,
          attack: 0.08,
          sustain: 0.35,
          release: 0.4,
        },
      ],
      [
        'Burbujas hondas',
        {
          volume: 0.7,
          frequency: 110,
          shape: 0,
          slide: -1.2,
          modulation: 14,
          repeatTime: 0.07,
          tremolo: 0.7,
          attack: 0.05,
          sustain: 0.45,
          release: 0.3,
        },
      ],
    ],
  ),
  fx(
    'pedoSismico',
    'Pedo sísmico',
    'El pedo épico de Pansin. Grave, largo y con trémolo, nunca más de 1,2 s.',
    [
      [
        'Trompeta de tubo',
        {
          volume: 0.8,
          frequency: 70,
          shape: 4,
          noise: 0.9,
          attack: 0.01,
          sustain: 0.3,
          bitCrush: 0.2,
          release: 0.4,
        },
      ],
      [
        'Retumbo',
        {
          volume: 0.9,
          frequency: 50,
          shape: 5,
          shapeCurve: 0.4,
          modulation: 3,
          repeatTime: 0.1,
          tremolo: 0.6,
          sustain: 0.3,
          release: 0.5,
        },
      ],
      [
        'Bocina de sótano',
        {
          volume: 0.7,
          frequency: 110,
          slide: -3,
          shape: 2,
          noise: 0.4,
          bitCrush: 0.3,
          sustain: 0.2,
          release: 0.5,
        },
      ],
    ],
  ),
  fx('apagon', 'Apagón', 'Cuando se va la luz del local.', [
    ['Caída eléctrica', { volume: 0.6, frequency: 400, slide: -6, shape: 2, release: 0.5 }],
    [
      'Zumbido que muere',
      {
        volume: 0.5,
        frequency: 60,
        shape: 1,
        modulation: 5,
        sustain: 0.3,
        decay: 0.2,
        release: 0.6,
      },
    ],
    [
      'Clic y silencio',
      { volume: 0.6, frequency: 1200, shape: 5, shapeCurve: 0.2, release: 0.05, delay: 0.1 },
    ],
  ]),
  // ---- Microjuegos: nombres exactos de sus `sounds` ----------------------------------------
  fx('saltar', 'Saltar (plantilla)', 'Sonido de ejemplo de la plantilla de microjuegos.', [
    ['Muelle', { volume: 0.4, frequency: 300, slide: 4, release: 0.1 }],
    ['Boing', { volume: 0.4, frequency: 220, slide: 6, shape: 1, release: 0.15 }],
    ['Pío', { volume: 0.4, frequency: 700, slide: -4, release: 0.08 }],
  ]),
  fx('encontrar', 'Encontrar objeto', 'Buscar: al encontrar el objeto escondido.', [
    [
      'Ta-dá',
      { volume: 0.5, frequency: 660, pitchJump: 330, pitchJumpTime: 0.06, shape: 1, release: 0.2 },
    ],
    [
      'Brillo',
      { volume: 0.4, frequency: 1800, sustain: 0.05, repeatTime: 0.05, tremolo: 0.5, release: 0.3 },
    ],
    [
      'Hallazgo de cajón',
      {
        volume: 0.45,
        frequency: 880,
        shape: 5,
        shapeCurve: 0.25,
        pitchJump: 440,
        pitchJumpTime: 0.04,
        release: 0.15,
      },
    ],
  ]),
  fx('error', 'Error al buscar', 'Buscar: al tocar lo que no es.', [
    [
      'Buzzer',
      { volume: 0.5, frequency: 150, shape: 5, shapeCurve: 0.5, sustain: 0.1, release: 0.2 },
    ],
    ['Ñic', { volume: 0.45, frequency: 500, slide: -4, shape: 2, release: 0.1 }],
    ['Rebote hueco', { volume: 0.5, frequency: 200, noise: 0.3, release: 0.15 }],
  ]),
  fx('apartar', 'Apartar objeto', 'Buscar: al mover un objeto para mirar debajo.', [
    [
      'Roce de tela',
      {
        volume: 0.4,
        frequency: 300,
        shape: 4,
        noise: 0.7,
        attack: 0.03,
        sustain: 0.05,
        release: 0.1,
      },
    ],
    [
      'Arrastre de cartón',
      {
        volume: 0.4,
        frequency: 180,
        shape: 4,
        noise: 0.9,
        attack: 0.02,
        sustain: 0.08,
        bitCrush: 0.1,
        release: 0.12,
      },
    ],
    ['Empujoncito', { volume: 0.35, frequency: 240, slide: -5, shape: 1, release: 0.08 }],
  ]),
  fx(
    'moneda_coger',
    'Coger moneda',
    'Cobrar: al recoger una moneda con el dedo. Se repite: con variación.',
    [
      [
        'Recogida',
        { volume: 0.4, frequency: 1200, pitchJump: 300, pitchJumpTime: 0.04, release: 0.12 },
      ],
      ['Pinza', { volume: 0.4, frequency: 900, shape: 5, shapeCurve: 0.4, release: 0.08 }],
      [
        'Chasquido de moneda',
        { volume: 0.35, frequency: 2000, sustain: 0.005, shape: 4, noise: 0.3, release: 0.06 },
      ],
    ],
  ),
  fx('moneda_soltar', 'Soltar moneda', 'Cobrar: al soltar una moneda en el sitio.', [
    ['Caída al cajón', { volume: 0.4, frequency: 800, slide: -4, release: 0.15 }],
    [
      'Tintineo bajo',
      { volume: 0.4, frequency: 520, pitchJump: -140, pitchJumpTime: 0.05, shape: 1, release: 0.2 },
    ],
    ['Plink de metal', { volume: 0.35, frequency: 1500, modulation: 6, release: 0.2 }],
  ]),
  fx('estornudo', 'Estornudo', 'Cobrar: un cliente estornuda sobre el mostrador.', [
    [
      'Achís',
      {
        volume: 0.7,
        frequency: 350,
        slide: 3,
        shape: 4,
        noise: 0.7,
        attack: 0.01,
        sustain: 0.05,
        release: 0.2,
      },
    ],
    [
      'Achú',
      { volume: 0.7, frequency: 260, slide: -4, shape: 4, noise: 0.6, bitCrush: 0.2, release: 0.3 },
    ],
    [
      'Estornudo húmedo',
      { volume: 0.6, frequency: 200, shape: 4, noise: 0.9, modulation: 8, release: 0.25 },
    ],
  ]),
  fx('caja', 'Caja registradora', 'Cobrar: al cerrar la cuenta bien.', [
    ['Cajón', { volume: 0.6, frequency: 1000, shape: 5, shapeCurve: 0.3, release: 0.3 }],
    ['Ding de caja', { volume: 0.5, frequency: 1400, sustain: 0.02, release: 0.4 }],
    [
      'Cling-clong',
      {
        volume: 0.5,
        frequency: 1100,
        shape: 1,
        pitchJump: -300,
        pitchJumpTime: 0.08,
        release: 0.35,
      },
    ],
  ]),
  fx('plop', 'Plop', 'Equilibrar: una pieza encaja sobre la torre.', [
    ['Pop redondo', { volume: 0.4, frequency: 400, slide: 8, release: 0.08 }],
    ['Gota', { volume: 0.4, frequency: 600, slide: -5, attack: 0.002, shape: 1, release: 0.1 }],
    ['Bolita de masa', { volume: 0.35, frequency: 300, shape: 4, noise: 0.4, release: 0.06 }],
  ]),
  fx('chof', 'Chof', 'Equilibrar: una pieza se cae al lado de la torre.', [
    [
      'Chof blando',
      { volume: 0.5, frequency: 150, shape: 4, noise: 0.6, decay: 0.05, release: 0.15 },
    ],
    [
      'Pastelazo',
      {
        volume: 0.5,
        frequency: 100,
        shape: 5,
        shapeCurve: 0.4,
        noise: 0.3,
        sustain: 0.02,
        release: 0.2,
      },
    ],
    ['Chapoteo', { volume: 0.45, frequency: 220, slide: -8, shape: 4, noise: 0.8, release: 0.18 }],
  ]),
  fx('derrumbe', 'Derrumbe', 'Equilibrar: la torre entera se viene abajo.', [
    [
      'Cascada de cubos',
      {
        volume: 0.7,
        frequency: 200,
        slide: -4,
        shape: 4,
        noise: 0.8,
        decay: 0.2,
        sustain: 0.3,
        release: 0.5,
      },
    ],
    [
      'Platillos caídos',
      {
        volume: 0.6,
        frequency: 600,
        shape: 4,
        noise: 0.9,
        sustain: 0.1,
        bitCrush: 0.2,
        release: 0.6,
      },
    ],
    [
      'Torre al suelo',
      {
        volume: 0.7,
        frequency: 90,
        slide: -2,
        shape: 5,
        shapeCurve: 0.3,
        noise: 0.5,
        sustain: 0.2,
        release: 0.5,
      },
    ],
  ]),
  fx('zureo', 'Zureo', 'Espantar: el pájaro chilla al verse amenazado.', [
    ['Chillido', { volume: 0.5, frequency: 1400, slide: 10, sustain: 0.05, release: 0.15 }],
    [
      'Graznido',
      {
        volume: 0.5,
        frequency: 500,
        shape: 5,
        shapeCurve: 0.3,
        modulation: 8,
        slide: -2,
        release: 0.2,
      },
    ],
    ['Pío agudo', { volume: 0.4, frequency: 2000, slide: -8, shape: 1, release: 0.1 }],
  ]),
  fx('plaf', 'Plaf', 'Espantar: el golpe o la palmada que ahuyenta al bando.', [
    [
      'Palmada',
      {
        volume: 0.7,
        frequency: 180,
        shape: 4,
        noise: 1,
        attack: 0.001,
        decay: 0.04,
        release: 0.08,
      },
    ],
    ['Bombo corto', { volume: 0.7, frequency: 80, slide: -6, release: 0.15 }],
    ['Trapo', { volume: 0.6, frequency: 260, shape: 4, noise: 0.7, bitCrush: 0.3, release: 0.12 }],
  ]),
  fx('aire', 'Aire', 'Espantar: la ráfaga de viento que empuja a los pájaros.', [
    [
      'Soplido',
      {
        volume: 0.4,
        frequency: 300,
        shape: 4,
        noise: 0.9,
        attack: 0.05,
        sustain: 0.1,
        release: 0.2,
      },
    ],
    [
      'Viento',
      {
        volume: 0.4,
        frequency: 200,
        shape: 4,
        noise: 0.6,
        attack: 0.1,
        sustain: 0.2,
        filter: 1000,
        release: 0.3,
      },
    ],
    [
      'Abanico',
      {
        volume: 0.35,
        frequency: 400,
        shape: 4,
        noise: 0.5,
        modulation: 3,
        attack: 0.02,
        sustain: 0.05,
        release: 0.15,
      },
    ],
  ]),
  fx('picotazo', 'Picotazo', 'Espantar: el pájaro que pica al cliente.', [
    [
      'Pico seco',
      { volume: 0.5, frequency: 900, slide: -15, shape: 5, shapeCurve: 0.4, release: 0.05 },
    ],
    [
      'Tic de pico',
      { volume: 0.5, frequency: 1300, slide: -20, shape: 1, sustain: 0.01, release: 0.04 },
    ],
    [
      'Mordisco',
      {
        volume: 0.5,
        frequency: 700,
        shape: 4,
        noise: 0.4,
        pitchJump: -200,
        pitchJumpTime: 0.02,
        release: 0.06,
      },
    ],
  ]),
  fx('suspiro', 'Suspiro', 'Espantar: el cliente cansado de tanto pájaro.', [
    [
      'Suspiro largo',
      {
        volume: 0.4,
        frequency: 400,
        slide: -3,
        shape: 4,
        noise: 0.5,
        attack: 0.1,
        sustain: 0.1,
        release: 0.4,
      },
    ],
    [
      'Resoplido',
      { volume: 0.4, frequency: 260, slide: -2, shape: 4, noise: 0.7, attack: 0.05, release: 0.3 },
    ],
    [
      'Mmmf',
      {
        volume: 0.35,
        frequency: 180,
        slide: -1,
        modulation: 2,
        attack: 0.05,
        sustain: 0.1,
        release: 0.3,
      },
    ],
  ]),
  fx('agitar', 'Agitar el bote', 'Espolvorear: al sacudir el bote de harina.', [
    [
      'Shh de polvo',
      {
        volume: 0.4,
        frequency: 1100,
        shape: 4,
        noise: 0.9,
        attack: 0.02,
        sustain: 0.05,
        release: 0.12,
      },
    ],
    ['Shak', { volume: 0.4, frequency: 400, shape: 4, noise: 0.6, bitCrush: 0.1, release: 0.08 }],
    [
      'Sonajero de harina',
      { volume: 0.35, frequency: 1600, modulation: 4, noise: 0.2, release: 0.1 },
    ],
  ]),
  fx('lista', 'Lista', 'Espolvorear: la masa ya está lista para el horno.', [
    ['Ding de horno', { volume: 0.5, frequency: 1046, sustain: 0.03, release: 0.35 }],
    [
      'Chin-chin',
      {
        volume: 0.5,
        frequency: 1320,
        pitchJump: -330,
        pitchJumpTime: 0.05,
        shape: 1,
        release: 0.3,
      },
    ],
    [
      'Corneta corta',
      {
        volume: 0.45,
        frequency: 523,
        shape: 5,
        shapeCurve: 0.5,
        pitchJump: 262,
        pitchJumpTime: 0.08,
        release: 0.25,
      },
    ],
  ]),
  fx('enterrada', 'Enterrada', 'Espolvorear: la harina cae sobre el hueco.', [
    ['Pluff', { volume: 0.4, frequency: 140, slide: -4, shape: 4, noise: 0.4, release: 0.15 }],
    [
      'Polvo asentado',
      {
        volume: 0.35,
        frequency: 200,
        shape: 4,
        noise: 0.8,
        attack: 0.02,
        sustain: 0.05,
        release: 0.2,
      },
    ],
    ['Tambor de bolsillo', { volume: 0.45, frequency: 90, slide: -3, delay: 0.02, release: 0.12 }],
  ]),
  fx('coger', 'Coger paquete', 'Empaquetar: al agarrar un artículo.', [
    [
      'Papel',
      { volume: 0.35, frequency: 1400, shape: 4, noise: 0.7, attack: 0.005, release: 0.06 },
    ],
    ['Caja de cartón', { volume: 0.4, frequency: 300, shape: 5, shapeCurve: 0.4, release: 0.1 }],
    [
      'Bolsa de papel',
      {
        volume: 0.35,
        frequency: 900,
        shape: 4,
        noise: 0.9,
        attack: 0.01,
        sustain: 0.03,
        release: 0.12,
      },
    ],
  ]),
  fx('encajar', 'Encajar', 'Empaquetar: el artículo entra en la caja.', [
    ['Clac', { volume: 0.5, frequency: 1000, shape: 5, shapeCurve: 0.3, release: 0.06 }],
    ['Clic de caja', { volume: 0.5, frequency: 1800, release: 0.04 }],
    [
      'Toc de madera',
      {
        volume: 0.45,
        frequency: 500,
        shape: 1,
        pitchJump: -150,
        pitchJumpTime: 0.02,
        release: 0.08,
      },
    ],
  ]),
  fx('cerrar', 'Cerrar paquete', 'Empaquetar: se cierra la caja.', [
    [
      'Cinta adhesiva',
      {
        volume: 0.4,
        frequency: 2400,
        shape: 4,
        noise: 0.8,
        attack: 0.01,
        sustain: 0.05,
        release: 0.15,
      },
    ],
    [
      'Cierre de caja',
      { volume: 0.5, frequency: 380, shape: 5, shapeCurve: 0.3, slide: -2, release: 0.15 },
    ],
    ['Precinto', { volume: 0.45, frequency: 700, slide: 8, shape: 4, noise: 0.6, release: 0.12 }],
  ]),
  fx('chorro', 'Chorro de café', 'Servir: el café cae en la taza. Se repite: con variación.', [
    [
      'Glu-glu',
      {
        volume: 0.4,
        frequency: 250,
        modulation: 10,
        attack: 0.01,
        sustain: 0.2,
        tremolo: 0.5,
        repeatTime: 0.03,
        release: 0.15,
      },
    ],
    [
      'Chorro',
      {
        volume: 0.3,
        frequency: 500,
        shape: 4,
        noise: 0.7,
        attack: 0.02,
        sustain: 0.2,
        filter: 1800,
        release: 0.1,
      },
    ],
    [
      'Borboteo',
      {
        volume: 0.4,
        frequency: 180,
        shape: 1,
        repeatTime: 0.05,
        tremolo: 0.8,
        sustain: 0.2,
        release: 0.15,
      },
    ],
  ]),
  fx(
    'llenar',
    'La taza se llena',
    'Servir: sin parar mientras cae el café, y más agudo cuanto más llena.',
    [
      [
        'Glu-glu seguido',
        {
          volume: 0.35,
          frequency: 230,
          modulation: 9,
          sustain: 0.6,
          tremolo: 0.6,
          repeatTime: 0.1,
        },
      ],
      ['Grifo', { volume: 0.25, frequency: 420, shape: 4, noise: 0.6, sustain: 0.6, filter: 1500 }],
      [
        'Motorcito',
        { volume: 0.3, frequency: 120, shape: 2, modulation: 14, sustain: 0.6, release: 0.02 },
      ],
    ],
  ),
  fx('rebosar', 'Rebosar', 'Servir: el café se sale de la taza.', [
    [
      'Chof de taza',
      { volume: 0.5, frequency: 200, shape: 4, noise: 0.8, slide: -6, release: 0.2 },
    ],
    [
      'Salpicón',
      {
        volume: 0.5,
        frequency: 350,
        shape: 4,
        noise: 0.9,
        slide: -8,
        bitCrush: 0.15,
        release: 0.25,
      },
    ],
    ['Gota gorda', { volume: 0.45, frequency: 260, slide: -10, release: 0.18 }],
  ]),
  fx('listo', 'Listo (taza llena)', 'Servir: la taza está llena justo hasta el borde.', [
    [
      'Tintineo de taza',
      { volume: 0.45, frequency: 1320, pitchJump: -220, pitchJumpTime: 0.05, release: 0.25 },
    ],
    [
      'Campanita de mostrador',
      {
        volume: 0.45,
        frequency: 1760,
        sustain: 0.02,
        repeatTime: 0.2,
        tremolo: 0.2,
        release: 0.35,
      },
    ],
    [
      'Dos notas',
      { volume: 0.45, frequency: 660, pitchJump: 220, pitchJumpTime: 0.06, shape: 1, release: 0.2 },
    ],
  ]),
  fx('empujon', 'Empujón', 'Aguantar: el cliente empuja la puerta desde fuera.', [
    [
      'Golpe sordo',
      { volume: 0.6, frequency: 110, shape: 5, shapeCurve: 0.3, noise: 0.2, release: 0.15 },
    ],
    [
      'Empujón de madera',
      { volume: 0.6, frequency: 160, shape: 4, noise: 0.6, slide: -3, release: 0.12 },
    ],
    ['Bump', { volume: 0.55, frequency: 80, slide: -1, sustain: 0.02, release: 0.2 }],
  ]),
  fx('embestida', 'Embestida', 'Aguantar: la puerta se sacude con fuerza.', [
    [
      'Pum fuerte',
      {
        volume: 0.8,
        frequency: 60,
        shape: 4,
        noise: 1,
        attack: 0.01,
        sustain: 0.1,
        decay: 0.1,
        release: 0.3,
      },
    ],
    [
      'Tambor de guerra',
      {
        volume: 0.75,
        frequency: 90,
        shape: 5,
        shapeCurve: 0.4,
        repeatTime: 0.2,
        tremolo: 0.4,
        sustain: 0.05,
        release: 0.35,
      },
    ],
    [
      'Crash de madera',
      {
        volume: 0.7,
        frequency: 130,
        shape: 4,
        noise: 0.9,
        bitCrush: 0.2,
        delay: 0.03,
        release: 0.25,
      },
    ],
  ]),
  fx('pestillo', 'Pestillo', 'Aguantar: la puerta cierra con el pestillo.', [
    [
      'Clac metálico',
      {
        volume: 0.5,
        frequency: 1500,
        shape: 5,
        shapeCurve: 0.3,
        pitchJump: -600,
        pitchJumpTime: 0.02,
        release: 0.1,
      },
    ],
    [
      'Cerrojo',
      {
        volume: 0.5,
        frequency: 900,
        shape: 4,
        noise: 0.4,
        attack: 0.005,
        slide: -10,
        release: 0.12,
      },
    ],
    [
      'Llave girando',
      { volume: 0.45, frequency: 1200, modulation: 20, sustain: 0.05, release: 0.15 },
    ],
  ]),
  fx('abierta', 'Puerta abierta', 'Aguantar: el cliente consigue abrir la puerta.', [
    [
      'Chirrido',
      { volume: 0.5, frequency: 400, slide: 4, modulation: 10, sustain: 0.05, release: 0.25 },
    ],
    [
      'Puerta que vuelve',
      { volume: 0.5, frequency: 300, slide: 3, shape: 4, noise: 0.4, attack: 0.05, release: 0.3 },
    ],
    ['Bisagra corta', { volume: 0.45, frequency: 520, slide: 6, shape: 2, release: 0.15 }],
  ]),
  fx('corte', 'Corte', 'Cortar: cada rebanada. Se repite: con variación de tono.', [
    ['Tajo seco', { volume: 0.5, frequency: 900, shape: 4, noise: 0.5, slide: -8, release: 0.09 }],
    ['Filo', { volume: 0.45, frequency: 1800, shape: 2, slide: -20, attack: 0.01, release: 0.12 }],
    ['Corteza', { volume: 0.55, frequency: 260, shape: 4, noise: 1, bitCrush: 0.2, release: 0.14 }],
  ]),
  fx('masa', 'Golpe de masa', 'Amasar: cada golpe. Se repite mucho: con variación de tono.', [
    ['Palmada blanda', { volume: 0.5, frequency: 150, shape: 4, noise: 0.5, release: 0.07 }],
    ['Bola de goma', { volume: 0.5, frequency: 190, slide: -6, sustain: 0.02, release: 0.09 }],
    ['Golpe hondo', { volume: 0.6, frequency: 85, shape: 1, slide: -1, release: 0.12 }],
  ]),
  fx('crema', 'Crema', 'Decorar: mientras sale la crema. Se repite mucho.', [
    ['Chorrito', { volume: 0.3, frequency: 320, shape: 4, noise: 0.3, attack: 0.02, release: 0.1 }],
    ['Burbujita', { volume: 0.35, frequency: 260, slide: 7, sustain: 0.02, release: 0.08 }],
    ['Manga floja', { volume: 0.35, frequency: 110, shape: 2, repeatTime: 0.03, release: 0.12 }],
  ]),
  fx('sacar', 'Sacar del horno', 'Hornear: cada pieza que sale en su punto.', [
    ['Sale volando', { volume: 0.45, frequency: 300, slide: 12, sustain: 0.03, release: 0.12 }],
    ['Bandeja', { volume: 0.45, frequency: 700, modulation: 30, release: 0.2 }],
    ['Clin', { volume: 0.4, frequency: 1200, pitchJump: 500, pitchJumpTime: 0.05, release: 0.18 }],
  ]),
  fx('paso', 'Un paso', 'Cada pisada de Pansin, al ritmo de sus pies.', [
    ['Pisada', { volume: 0.4, frequency: 120, shape: 4, noise: 0.9, release: 0.05 }],
    ['Zapato', { volume: 0.4, frequency: 210, shape: 1, slide: -5, release: 0.06 }],
    ['Zapatilla', { volume: 0.4, frequency: 480, shape: 2, slide: -14, release: 0.06 }],
  ]),
  fx('culo1', 'Culo grave', 'Repetir: lo que canta ese culo.', [
    [
      'Trompeta',
      {
        volume: 0.5,
        frequency: 98,
        shape: 2,
        repeatTime: 0.03,
        tremolo: 0.4,
        sustain: 0.18,
        release: 0.1,
      },
    ],
    [
      'Bocina',
      {
        volume: 0.4,
        frequency: 98,
        shape: 5,
        shapeCurve: 0.5,
        sustain: 0.16,
        release: 0.12,
        slide: -0.3,
      },
    ],
    [
      'Globo',
      { volume: 0.5, frequency: 98, shape: 1, noise: 0.1, sustain: 0.2, release: 0.08, slide: 0.2 },
    ],
  ]),
  fx('culo2', 'Culo tenor', 'Repetir: lo que canta ese culo.', [
    [
      'Trompeta',
      {
        volume: 0.5,
        frequency: 131,
        shape: 2,
        repeatTime: 0.03,
        tremolo: 0.4,
        sustain: 0.18,
        release: 0.1,
      },
    ],
    [
      'Bocina',
      {
        volume: 0.4,
        frequency: 131,
        shape: 5,
        shapeCurve: 0.5,
        sustain: 0.16,
        release: 0.12,
        slide: -0.3,
      },
    ],
    [
      'Globo',
      {
        volume: 0.5,
        frequency: 131,
        shape: 1,
        noise: 0.1,
        sustain: 0.2,
        release: 0.08,
        slide: 0.2,
      },
    ],
  ]),
  fx('culo3', 'Culo alto', 'Repetir: lo que canta ese culo.', [
    [
      'Trompeta',
      {
        volume: 0.5,
        frequency: 175,
        shape: 2,
        repeatTime: 0.03,
        tremolo: 0.4,
        sustain: 0.18,
        release: 0.1,
      },
    ],
    [
      'Bocina',
      {
        volume: 0.4,
        frequency: 175,
        shape: 5,
        shapeCurve: 0.5,
        sustain: 0.16,
        release: 0.12,
        slide: -0.3,
      },
    ],
    [
      'Globo',
      {
        volume: 0.5,
        frequency: 175,
        shape: 1,
        noise: 0.1,
        sustain: 0.2,
        release: 0.08,
        slide: 0.2,
      },
    ],
  ]),
  fx('culo4', 'Culo soprano', 'Repetir: lo que canta ese culo.', [
    [
      'Trompeta',
      {
        volume: 0.5,
        frequency: 233,
        shape: 2,
        repeatTime: 0.03,
        tremolo: 0.4,
        sustain: 0.18,
        release: 0.1,
      },
    ],
    [
      'Bocina',
      {
        volume: 0.4,
        frequency: 233,
        shape: 5,
        shapeCurve: 0.5,
        sustain: 0.16,
        release: 0.12,
        slide: -0.3,
      },
    ],
    [
      'Globo',
      {
        volume: 0.5,
        frequency: 233,
        shape: 1,
        noise: 0.1,
        sustain: 0.2,
        release: 0.08,
        slide: 0.2,
      },
    ],
  ]),
  fx('culo5', 'Culo desafinado', 'Repetir: el culo que desafina.', [
    [
      'Trompeta',
      {
        volume: 0.5,
        frequency: 155,
        shape: 2,
        repeatTime: 0.03,
        tremolo: 0.4,
        sustain: 0.18,
        release: 0.1,
        slide: -1.2,
      },
    ],
    [
      'Bocina',
      {
        volume: 0.4,
        frequency: 155,
        shape: 5,
        shapeCurve: 0.5,
        sustain: 0.16,
        release: 0.12,
        slide: -2,
      },
    ],
    [
      'Globo',
      {
        volume: 0.5,
        frequency: 155,
        shape: 1,
        noise: 0.1,
        sustain: 0.2,
        release: 0.08,
        slide: -1.6,
      },
    ],
  ]),
  fx('foto', 'Disparo de la cámara', 'Foto: cada disparo.', [
    [
      'Clic',
      {
        volume: 0.5,
        frequency: 1500,
        shape: 4,
        noise: 0.6,
        release: 0.05,
        pitchJump: -700,
        pitchJumpTime: 0.03,
      },
    ],
    [
      'Flash de magnesio',
      { volume: 0.5, frequency: 500, shape: 4, noise: 1, slide: -4, release: 0.3 },
    ],
    [
      'Cámara de juguete',
      {
        volume: 0.45,
        frequency: 900,
        shape: 1,
        pitchJump: 400,
        pitchJumpTime: 0.06,
        release: 0.14,
      },
    ],
  ]),
  fx('rasgar', 'Papel roto', 'Desenrollar: el papel se rompe.', [
    [
      'Rasgón',
      {
        volume: 0.55,
        frequency: 700,
        shape: 4,
        noise: 1,
        repeatTime: 0.02,
        tremolo: 0.5,
        sustain: 0.12,
        release: 0.12,
      },
    ],
    [
      'Tela',
      { volume: 0.5, frequency: 300, shape: 4, noise: 0.8, slide: 5, attack: 0.03, release: 0.25 },
    ],
    [
      'Cremallera',
      {
        volume: 0.4,
        frequency: 240,
        shape: 2,
        slide: 12,
        repeatTime: 0.02,
        sustain: 0.1,
        release: 0.1,
      },
    ],
  ]),
];

/** Búsqueda por id (los ids son únicos: lo comprueban los tests). */
export function findEffect(id: string): SfxEffect | undefined {
  return SFX_EFECTOS.find((effect) => effect.id === id);
}
