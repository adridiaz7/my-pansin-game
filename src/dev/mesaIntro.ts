/**
 * Mesa de la intro (desarrollo): música, sonidos sintéticos y reales de «Anoche», el título, el menú y
 * la historia. Los reales y la música suenan desde la web de su autor; aquí no se descarga nada.
 */
import { renderLayers, type LayeredSound } from '../audio/layers';
import {
  activarAudio,
  ajustarVolumen,
  pararTodo,
  reproducirVariante,
  salidaGeneral,
} from '../audio/reproduccion';
import { resolveSound } from '../audio/seleccion';
import { findEffect } from '../audio/sfx';
import { speechSound } from '../audio/speech';
import { SAMPLE_RATE, contextoAudio } from '../audio/zzfxRender';
import {
  AHORA,
  CLAVE_INTRO,
  ESCENAS,
  MUSICA,
  NADA,
  NINGUNO,
  leerMarcas,
  textoMarcas,
  urlTema,
  type Elemento,
  type Marca,
  type Marcas,
  type Momento,
  type Real,
} from './introCatalogo';
import { urlBuscarMas, urlFicha, urlReproductor } from './sonidosReales';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...hijos: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const nodo = document.createElement(tag);
  for (const [clave, valor] of Object.entries(attrs)) nodo.setAttribute(clave, valor);
  nodo.append(...hijos);
  return nodo;
}

// --- Lo marcado: se guarda al momento, notas incluidas ----------------------------------------------

let marcas: Marcas = leerMarcas(localStorage);
const salida = el('textarea', { id: 'seleccion', readonly: '', 'aria-label': 'Tu selección' });
const cuenta = el('strong');

function pintar(): void {
  salida.value = textoMarcas(marcas);
  const total = MUSICA.length + ESCENAS.flatMap(({ elementos }) => elementos).length;
  cuenta.textContent = `Elegidos ${Object.values(marcas).filter(({ elegido }) => elegido).length} de ${total}`;
}
function apuntar(id: string, cambio: Marca): void {
  marcas = { ...marcas, [id]: { ...marcas[id], ...cambio } };
  localStorage.setItem(CLAVE_INTRO, JSON.stringify(marcas));
  pintar();
}
const radio = (grupo: string, valor: string, ...texto: (Node | string)[]) => {
  const boton = el('input', { type: 'radio', name: grupo, value: valor });
  boton.checked = marcas[grupo]?.elegido === valor;
  boton.addEventListener('change', () => apuntar(grupo, { elegido: valor }));
  return el('label', {}, boton, ' ', ...texto);
};
function campoNota(id: string): HTMLElement {
  const campo = el('input', {
    type: 'text',
    class: 'nota',
    placeholder: 'Nota: qué le cambiarías, o un enlace tuyo',
    'aria-label': 'Nota',
  });
  campo.value = marcas[id]?.nota ?? '';
  campo.addEventListener('input', () => apuntar(id, { nota: campo.value }));
  return campo;
}

// --- Sonar --------------------------------------------------------------------------------------

const calculados = new Map<string, AudioBuffer>();
let fuente: AudioBufferSourceNode | undefined;

function callar(): void {
  pararTodo();
  fuente?.stop();
  fuente = undefined;
  for (const audio of document.querySelectorAll('audio')) audio.pause();
}
async function tocarCapas(id: string, sonido: () => LayeredSound): Promise<void> {
  callar();
  await activarAudio();
  let buffer = calculados.get(id);
  if (!buffer) {
    const muestras = renderLayers(sonido(), SAMPLE_RATE);
    buffer = contextoAudio().createBuffer(1, muestras.length, SAMPLE_RATE);
    buffer.copyToChannel(muestras, 0);
    calculados.set(id, buffer);
  }
  fuente = contextoAudio().createBufferSource();
  fuente.buffer = buffer;
  fuente.connect(salidaGeneral());
  fuente.start();
}
const play = (alTocar: () => void) => {
  const boton = el('button', { type: 'button', 'aria-label': 'Escuchar' }, '▶');
  boton.addEventListener('click', alTocar);
  return boton;
};
const fila = (boton: Node, ...resto: Node[]) => el('div', { class: 'fila' }, boton, ...resto);

// --- Fichas -------------------------------------------------------------------------------------

function filaReal(elemento: Elemento, sonido: Real): HTMLElement {
  const hueco = el('div', { class: 'reproductor' });
  const cargar = el('button', { type: 'button', class: 'cargar' }, 'Cargar');
  cargar.addEventListener('click', () => {
    hueco.replaceChildren(
      el('iframe', {
        src: urlReproductor(sonido.id),
        title: `Reproductor de Freesound: ${sonido.titulo}`,
        width: '481',
        height: '86',
        frameborder: '0',
        scrolling: 'no',
        referrerpolicy: 'no-referrer',
      }),
    );
    cargar.remove();
  });
  const ficha = el(
    'a',
    { href: urlFicha(sonido), target: '_blank', rel: 'noopener noreferrer' },
    'ficha',
  );
  return el(
    'div',
    {},
    fila(
      cargar,
      radio(elemento.id, `real-${sonido.id}`, el('strong', {}, sonido.titulo), `: ${sonido.nota} `),
      ficha,
    ),
    hueco,
  );
}

function ficha(elemento: Elemento): HTMLElement {
  const { id, ahora, capas = [], voces = [], reales = [] } = elemento;
  const sinteticos: Node[] = [];
  if (ahora) {
    const resuelto = resolveSound(ahora);
    const actual = resuelto?.source.kind === 'zzfx' ? resuelto.source.variant : undefined;
    for (const variante of findEffect(ahora)?.variantes ?? []) {
      const esActual = variante.id === actual?.id;
      sinteticos.push(
        fila(
          play(() => {
            callar();
            void activarAudio().then(() => reproducirVariante(variante));
          }),
          radio(
            id,
            esActual ? AHORA : variante.id,
            variante.descripcion,
            ...(esActual ? [el('em', {}, ' (suena ahora)')] : []),
          ),
        ),
      );
    }
  }
  for (const { id: suyo, descripcion, sonido } of capas) {
    sinteticos.push(
      fila(
        play(() => void tocarCapas(suyo, () => sonido)),
        radio(id, suyo, descripcion, el('em', {}, ' (nuevo)')),
      ),
    );
  }
  for (const { id: suyo, descripcion, voz, texto, estado } of voces) {
    sinteticos.push(
      fila(
        play(() => void tocarCapas(suyo, () => speechSound(voz, texto, estado).sound)),
        radio(id, suyo, descripcion, el('em', {}, ' (nuevo)')),
      ),
    );
  }
  const buscar = el(
    'a',
    { href: urlBuscarMas(elemento.consulta), target: '_blank', rel: 'noopener noreferrer' },
    'Buscar más en Freesound',
  );
  return el(
    'section',
    { class: 'ficha', 'data-elemento': id },
    el('h3', {}, elemento.nombre),
    el('p', { class: 'uso' }, elemento.cuando),
    el(
      'div',
      { class: 'columnas' },
      el(
        'div',
        {},
        el('h4', {}, 'Sintéticos'),
        ...(sinteticos.length > 0 ? sinteticos : ['Ninguno.']),
      ),
      el(
        'div',
        {},
        el('h4', {}, 'Reales'),
        ...reales.map((sonido) => filaReal(elemento, sonido)),
        el('p', {}, buscar),
      ),
    ),
    el(
      'div',
      { class: 'fila' },
      radio(id, NADA, 'Sin sonido'),
      radio(id, NINGUNO, 'Ninguno me gusta'),
    ),
    campoNota(id),
  );
}

function fichaMusica({ id, nombre, nota, temas }: Momento): HTMLElement {
  const grupo = `musica-${id}`;
  return el(
    'section',
    { class: 'ficha', 'data-elemento': grupo },
    el('h3', {}, nombre),
    el('p', { class: 'uso' }, nota),
    ...temas.map((tema, i) => {
      const audio = el('audio', { controls: '', preload: 'none', src: urlTema(tema) });
      audio.volume = 0.5;
      return el(
        'div',
        { class: 'tema' },
        radio(
          grupo,
          tema.titulo,
          el('strong', {}, tema.titulo),
          ` (${tema.dura}): ${tema.porque}`,
          ...(i === 0 ? [el('em', {}, ' (recomendada)')] : []),
        ),
        audio,
      );
    }),
    el(
      'div',
      { class: 'fila' },
      radio(grupo, NADA, 'Sin música'),
      radio(grupo, NINGUNO, 'Ninguna me gusta'),
    ),
    campoNota(grupo),
  );
}

const volumen = el('input', {
  type: 'range',
  min: '0',
  max: '1',
  step: '0.05',
  value: '0.4',
  'aria-label': 'Volumen',
});
volumen.addEventListener('input', () => ajustarVolumen(Number(volumen.value)));
ajustarVolumen(0.4);
const parar = el('button', { type: 'button' }, '■ Callar');
parar.addEventListener('click', callar);
const copiado = el('span', { role: 'status' });
const copiar = el('button', { type: 'button' }, 'Copiar mi selección');
copiar.addEventListener('click', () => {
  salida.select();
  navigator.clipboard.writeText(salida.value).then(
    () => (copiado.textContent = ' Copiado. Pégalo en el chat.'),
    () => (copiado.textContent = ' No se ha podido copiar: el texto está al final, usa Ctrl+C.'),
  );
});

document
  .getElementById('mesa')!
  .replaceChildren(
    el(
      'div',
      { class: 'barra' },
      cuenta,
      el('label', {}, 'Volumen de los sintéticos ', volumen),
      parar,
      copiar,
      copiado,
    ),
    el('h2', {}, 'Música'),
    ...MUSICA.map(fichaMusica),
    ...ESCENAS.flatMap(({ nombre, elementos }) => [el('h2', {}, nombre), ...elementos.map(ficha)]),
    el('h2', {}, 'Tu selección'),
    salida,
  );
// Al poner un tema se calla lo demás.
document.addEventListener(
  'play',
  ({ target }) => {
    for (const audio of document.querySelectorAll('audio')) if (audio !== target) audio.pause();
  },
  true,
);
pintar();
