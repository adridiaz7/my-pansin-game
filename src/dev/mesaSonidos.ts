/**
 * Mesa de sonidos de desarrollo: escuchar los efectos y las voces, marcar la favorita de cada
 * uno y copiar la selección para pegarla en el chat. Página aparte (`/mesa-sonidos.html`), sin
 * Phaser y fuera del build final. No envía nada a internet: todo suena y se guarda en el navegador.
 */
import { SFX_EFECTOS } from '../audio/sfx';
import {
  activarAudio,
  ajustarVolumen,
  pararTodo,
  reproducirBalbuceo,
  reproducirGarganta,
  reproducirVariante,
  salidaGeneral,
  VOLUMEN_INICIAL,
} from '../audio/reproduccion';
import { contextoAudio } from '../audio/zzfxRender';
import {
  MOODS,
  VOICES,
  planBabble,
  type Mood,
  type VoiceId,
  type VoiceProposal,
} from '../audio/voices';
import { createRng } from '../core/rng';
import {
  NINGUNA,
  anotar,
  contarElegidos,
  guardarSeleccion,
  leerSeleccion,
  marcarFavorita,
  textoSeleccion,
  type GrupoElegible,
  type Seleccion,
} from './seleccionSonidos';

const NOMBRE_VOZ: Readonly<Record<VoiceId, string>> = {
  alcalde: 'Jefe: el alcalde',
  bohemio: 'Jefe: el bohemio',
  escritor: 'Jefe: el escritor',
  gigante: 'Jefe: el gigante verde',
  pirata: 'Jefe: el pirata',
  informatico: 'Jefe: el informático',
  dormilon: 'Jefe: el dormilón',
  abuela: 'Abuela',
  funcionaria: 'Funcionaria',
  abueloRadio: 'Abuelo de la radio',
  opera: 'Cantante de ópera',
  caballero: 'Caballero',
  momia: 'Momia',
  mago: 'Mago conejo',
  buzo: 'Buzo',
  medioSenor: 'Medio señor',
  alien: 'Marciana',
  dibujo: 'Dibujo infantil',
  centauro: 'Centauro',
  monja: 'Monja culturista',
  luchador: 'Luchador mexicano jubilado',
  bailarina: 'Bailarina',
  gallina: 'Gallina',
  hamster: 'Hámster',
  rana: 'Rana',
  vater: 'Váter',
  enanos: 'Los tres enanos',
  pansin: 'Pansin',
};

const NOMBRE_ESTADO: Readonly<Record<Mood, string>> = {
  tranquilo: 'Tranquilo',
  alterado: 'Alterado',
  enfadado: 'Enfadado',
};

/** Duración de cada balbuceo de prueba, en segundos. */
const DURACION_BALBUCEO_S = 2.5;

const VOICE_IDS = Object.keys(NOMBRE_VOZ) as VoiceId[];

/** Todo lo que se puede elegir: un grupo por efecto y uno por tipo de voz. */
const GRUPOS: readonly GrupoElegible[] = [
  ...SFX_EFECTOS.map((efecto) => ({
    tipo: 'efectos' as const,
    id: efecto.id,
    nombre: efecto.nombre,
    opciones: efecto.variantes.map((variante) => ({
      id: variante.id,
      nombre: variante.descripcion,
    })),
  })),
  ...VOICE_IDS.map((voiceId) => ({
    tipo: 'voces' as const,
    id: voiceId,
    nombre: NOMBRE_VOZ[voiceId],
    opciones: VOICES[voiceId].map((propuesta) => ({ id: propuesta.id, nombre: propuesta.nombre })),
  })),
];

const almacen = window.localStorage;
let seleccion: Seleccion = leerSeleccion(almacen);
let tiradas = 0;

type Hijo = Node | string;

/** Crea un elemento con atributos y hijos. `text` pone texto; `class` pone clases. */
function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number | boolean> = {},
  ...hijos: Hijo[]
): HTMLElementTagNameMap[K] {
  const nodo = document.createElement(tag);
  for (const [clave, valor] of Object.entries(attrs)) {
    if (valor === false) continue;
    if (clave === 'text') nodo.textContent = String(valor);
    else nodo.setAttribute(clave, valor === true ? '' : String(valor));
  }
  nodo.append(...hijos);
  return nodo;
}

const estado = el('p', { id: 'estado', role: 'status' });
function informar(mensaje: string): void {
  estado.textContent = mensaje;
}

function guardar(): void {
  guardarSeleccion(almacen, seleccion);
  actualizarContador();
}

const contador = el('strong', { id: 'contador' });
function actualizarContador(): void {
  const { elegidos, total } = contarElegidos(seleccion, GRUPOS);
  contador.textContent = `Elegidos ${elegidos} de ${total}`;
}

/** Ejecuta un sonido tras activar el audio (el navegador lo exige tras un clic). */
async function sonar(descripcion: string, accion: () => void): Promise<void> {
  try {
    await activarAudio();
    accion();
    informar(`Sonando: ${descripcion}`);
  } catch (error) {
    informar(`No se pudo reproducir: ${String(error)}`);
  }
}

/** Radios para marcar la favorita de un grupo (opciones + «ninguna»). */
function radiosFavorita(
  tipo: 'efectos' | 'voces',
  grupo: GrupoElegible,
  etiquetas: Readonly<Record<string, string>>,
): HTMLElement[] {
  const nombre = `${tipo === 'efectos' ? 'efecto' : 'voz'}-${grupo.id}`;
  const actual = seleccion[tipo][grupo.id]?.favorita ?? null;
  const radios = grupo.opciones.map((opcion) => {
    const radio = el('input', {
      type: 'radio',
      name: nombre,
      value: opcion.id,
      ...(actual === opcion.id ? { checked: true } : {}),
    });
    radio.addEventListener('change', () => {
      seleccion = marcarFavorita(seleccion, tipo, grupo.id, opcion.id);
      guardar();
    });
    return el('label', { class: 'favorita' }, radio, ' ', etiquetas[opcion.id] ?? opcion.nombre);
  });
  const ninguna = el('input', {
    type: 'radio',
    name: nombre,
    value: NINGUNA,
    ...(actual === NINGUNA ? { checked: true } : {}),
  });
  ninguna.addEventListener('change', () => {
    seleccion = marcarFavorita(seleccion, tipo, grupo.id, NINGUNA);
    guardar();
  });
  radios.push(el('label', { class: 'favorita ninguna' }, ninguna, ' Ninguna me gusta'));
  return radios;
}

/** Campo de nota (opcional) de un grupo. */
function campoNota(tipo: 'efectos' | 'voces', grupoId: string): HTMLElement {
  const nota = el('input', {
    type: 'text',
    placeholder: 'Nota (opcional)',
    value: seleccion[tipo][grupoId]?.nota ?? '',
    'aria-label': 'Nota opcional',
  });
  nota.addEventListener('input', () => {
    seleccion = anotar(seleccion, tipo, grupoId, nota.value);
    guardar();
  });
  return nota;
}

/** Una sección de efecto: sus variantes con su botón de escucha y su favorita. */
function seccionEfecto(efecto: (typeof SFX_EFECTOS)[number]): HTMLElement {
  const filas = efecto.variantes.map((variante) => {
    const boton = el('button', {
      type: 'button',
      'data-variante': variante.id,
      text: '▶ Escuchar',
    });
    boton.addEventListener('click', () => {
      void sonar(`${efecto.nombre}: ${variante.descripcion}`, () => reproducirVariante(variante));
    });
    return el('div', { class: 'fila' }, boton, ' ', el('span', { text: variante.descripcion }));
  });
  const grupo = GRUPOS.find((g) => g.tipo === 'efectos' && g.id === efecto.id);
  const radios = grupo ? radiosFavorita('efectos', grupo, {}) : [];
  return el(
    'section',
    { class: 'grupo', id: `efecto-${efecto.id}` },
    el('h3', { text: efecto.nombre }),
    el('p', { class: 'uso', text: efecto.uso }),
    ...filas,
    el('div', { class: 'favoritas' }, el('span', { text: 'Mi favorita: ' }), ...radios),
    campoNota('efectos', efecto.id),
  );
}

/** Botones de escucha de una propuesta de voz, uno por estado. */
function botonesEstado(propuesta: VoiceProposal): HTMLElement {
  const botones = MOODS.map((estadoVoz) => {
    const boton = el('button', {
      type: 'button',
      'data-voz': propuesta.id,
      'data-estado': estadoVoz,
      text: NOMBRE_ESTADO[estadoVoz],
    });
    boton.addEventListener('click', () => {
      tiradas += 1;
      const semilla = `${propuesta.id}/${estadoVoz}/${tiradas}`;
      const rng = createRng(semilla);
      const plan = planBabble(propuesta, estadoVoz, rng, DURACION_BALBUCEO_S);
      void sonar(`${propuesta.nombre}, ${NOMBRE_ESTADO[estadoVoz].toLowerCase()}`, () => {
        if (propuesta.garganta) reproducirGarganta(propuesta, plan, estadoVoz, semilla);
        else reproducirBalbuceo(propuesta, plan);
      });
    });
    return boton;
  });
  return el('div', { class: 'estados' }, el('span', { text: 'Escuchar: ' }), ...botones);
}

/** Sección de una voz: sus propuestas (con los tres estados) y la favorita del grupo. */
function seccionVoz(voiceId: VoiceId): HTMLElement {
  const propuestas = VOICES[voiceId].map((propuesta) =>
    el(
      'div',
      { class: 'propuesta', id: `voz-${propuesta.id}` },
      el('h4', { text: propuesta.nombre }),
      el('p', { class: 'uso', text: propuesta.descripcion }),
      el('p', { class: 'frase', text: `Frase de ejemplo: «${propuesta.frase}»` }),
      botonesEstado(propuesta),
    ),
  );
  const grupo = GRUPOS.find((g) => g.tipo === 'voces' && g.id === voiceId);
  const etiquetas = Object.fromEntries(VOICES[voiceId].map((p) => [p.id, p.nombre]));
  const radios = grupo ? radiosFavorita('voces', grupo, etiquetas) : [];
  return el(
    'section',
    { class: 'grupo', id: `voz-grupo-${voiceId}` },
    el('h3', { text: NOMBRE_VOZ[voiceId] }),
    ...propuestas,
    el(
      'div',
      { class: 'favoritas' },
      el('span', { text: `Mi favorita de ${NOMBRE_VOZ[voiceId]}: ` }),
      ...radios,
    ),
    campoNota('voces', voiceId),
  );
}

/** Panel «Probar un archivo mío»: el archivo se reproduce solo aquí, nunca se sube. */
function panelArchivo(): HTMLElement {
  const entrada = el('input', { type: 'file', accept: 'audio/*', id: 'archivo' });
  const selector = el(
    'select',
    { id: 'sonido-junto', 'aria-label': 'Sonido con el que comparar' },
    ...SFX_EFECTOS.map((efecto) => el('option', { value: efecto.id, text: efecto.nombre })),
  );
  const botones = el('div', { id: 'junto-botones' });
  let audio: HTMLAudioElement | undefined;
  let url: string | undefined;

  const pintarBotones = (): void => {
    const efecto = SFX_EFECTOS.find((e) => e.id === selector.value);
    const boton = el('button', { type: 'button', text: 'Oír mi archivo' });
    boton.addEventListener('click', () => {
      void sonarArchivo(undefined);
    });
    const variantes = (efecto?.variantes ?? []).map((variante) => {
      const b = el('button', {
        type: 'button',
        text: `Mi archivo y después: ${variante.descripcion}`,
      });
      b.addEventListener('click', () => {
        void sonarArchivo(() => reproducirVariante(variante));
      });
      return b;
    });
    botones.replaceChildren(boton, ...variantes);
  };

  const sonarArchivo = async (despues: (() => void) | undefined): Promise<void> => {
    if (!audio) {
      informar('Primero elige un archivo de audio de tu ordenador.');
      return;
    }
    try {
      await activarAudio();
      audio.onended = () => {
        despues?.();
      };
      audio.currentTime = 0;
      await audio.play();
      informar(`Sonando tu archivo${despues ? ' y después la variante' : ''}.`);
    } catch (error) {
      informar(`No se pudo reproducir tu archivo: ${String(error)}`);
    }
  };

  entrada.addEventListener('change', () => {
    const archivo = entrada.files?.[0];
    if (!archivo) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(archivo);
    audio = new Audio(url);
    // Pasa por el volumen general de la mesa, no por la salida directa del navegador.
    const origen = contextoAudio().createMediaElementSource(audio);
    origen.connect(salidaGeneral());
    informar(`Archivo listo: ${archivo.name} (solo en este navegador).`);
  });
  selector.addEventListener('change', pintarBotones);
  pintarBotones();

  return el(
    'section',
    { class: 'panel', id: 'archivo-propio' },
    el('h2', { text: 'Probar un archivo mío' }),
    el('p', { class: 'uso', text: 'Se reproduce solo en tu navegador. No se sube ni se guarda.' }),
    entrada,
    el('div', { class: 'fila' }, el('span', { text: 'Compararlo con: ' }), selector),
    botones,
  );
}

function construir(): void {
  const contenedor = document.getElementById('mesa');
  if (!contenedor) throw new Error('Falta el elemento #mesa en mesa-sonidos.html');

  const volumen = el('input', {
    type: 'range',
    id: 'volumen',
    min: 0,
    max: 1,
    step: 0.05,
    value: VOLUMEN_INICIAL,
    'aria-label': 'Volumen general',
  });
  volumen.addEventListener('input', () => ajustarVolumen(Number(volumen.value)));

  const parar = el('button', { type: 'button', id: 'parar', text: 'Parar todo' });
  parar.addEventListener('click', () => {
    pararTodo();
    informar('Todo parado.');
  });

  const copiar = el('button', { type: 'button', id: 'copiar', text: 'Copiar mi selección' });
  const manual = el('textarea', {
    id: 'texto-manual',
    rows: 12,
    readonly: true,
    hidden: true,
    'aria-label': 'Selección para copiar a mano',
  });
  copiar.addEventListener('click', () => {
    const texto = textoSeleccion(seleccion, GRUPOS);
    navigator.clipboard
      .writeText(texto)
      .then(() => {
        manual.hidden = true;
        informar('Copiado. Pégalo en el chat.');
      })
      .catch(() => {
        manual.value = texto;
        manual.hidden = false;
        manual.select();
        informar('No se pudo copiar. Cópialo a mano desde el cuadro de abajo.');
      });
  });

  const barra = el(
    'header',
    { id: 'barra' },
    el('label', {}, 'Volumen general ', volumen),
    ' ',
    parar,
    ' ',
    copiar,
    ' ',
    contador,
    estado,
    manual,
  );

  const efectos = el(
    'section',
    { id: 'efectos' },
    el('h2', { text: 'Efectos' }),
    ...SFX_EFECTOS.map(seccionEfecto),
  );
  const voces = el(
    'section',
    { id: 'voces' },
    el('h2', { text: 'Voces' }),
    el('p', {
      class: 'uso',
      text: 'Cada voz tiene propuestas: escúchalas en tranquilo, alterado y enfadado.',
    }),
    ...VOICE_IDS.map(seccionVoz),
  );

  contenedor.replaceChildren(
    el('h1', { text: 'Mesa de sonidos (solo desarrollo)' }),
    el('p', {
      class: 'uso',
      text: 'No entra en el juego. Todo suena en tu navegador y nada sale de tu ordenador.',
    }),
    barra,
    panelArchivo(),
    efectos,
    voces,
  );
  actualizarContador();
  ajustarVolumen(VOLUMEN_INICIAL);
}

construir();
