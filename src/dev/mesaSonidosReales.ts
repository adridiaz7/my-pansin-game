/**
 * Mesa de sonidos reales (desarrollo): elegir entre candidatos de Freesound para cada efecto.
 * Página aparte (`/mesa-sonidos-reales.html`), fuera del build final. Esta página sí necesita
 * internet: al pulsar «Cargar reproductor» el navegador se conecta a Freesound. Nada carga solo.
 * Los textos de Freesound son datos: se escriben siempre con textContent, nunca como HTML.
 */
import { SFX_EFECTOS, findEffect } from '../audio/sfx';
import {
  ENLACE_PROPIO,
  SONIDOS_REALES,
  analizarEnlace,
  anotarReal,
  contarElegidosReales,
  guardarSeleccionReal,
  leerSeleccionReal,
  marcarConfirmada,
  marcarFavoritaReal,
  ponerEnlacePropio,
  textoSeleccionReal,
  urlBuscarMas,
  urlFicha,
  urlReproductor,
  type CandidatoFreesound,
  type SeleccionReal,
  type SonidoReal,
} from './sonidosReales';
import { NINGUNA } from './seleccionSonidos';

type Hijo = Node | string;

/** Crea un elemento con atributos y hijos. `text` pone texto plano (nunca HTML). */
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

const almacen = window.localStorage;
let seleccion: SeleccionReal = leerSeleccionReal(almacen);

const estado = el('p', { id: 'estado', role: 'status' });
function informar(mensaje: string): void {
  estado.textContent = mensaje;
}

const contador = el('strong', { id: 'contador' });
function actualizarContador(): void {
  const { elegidos, total } = contarElegidosReales(seleccion);
  contador.textContent = `Elegidos ${elegidos} de ${total}`;
}

function guardar(): void {
  guardarSeleccionReal(almacen, seleccion);
  actualizarContador();
}

const textoManual = el('textarea', {
  id: 'texto-manual',
  rows: 8,
  readonly: true,
  'aria-label': 'Selección para copiar a mano',
});
textoManual.hidden = true;

/** Copia la selección; si el navegador no deja, muestra el cuadro para copiarla a mano. */
async function copiarSeleccion(): Promise<void> {
  const texto = textoSeleccionReal(seleccion);
  try {
    await navigator.clipboard.writeText(texto);
    textoManual.hidden = true;
    informar('Selección copiada. Pégala en el chat.');
  } catch {
    textoManual.value = texto;
    textoManual.hidden = false;
    textoManual.focus();
    textoManual.select();
    informar('No se pudo copiar automáticamente: copia el texto del cuadro a mano.');
  }
}

/** Un candidato: radio de favorita, enlace a su ficha, reproductor a demanda y confirmación. */
function filaCandidato(sonido: SonidoReal, cand: CandidatoFreesound): HTMLElement {
  const nombre = `real-${sonido.idSfx}`;
  const actual = seleccion.seleccion.efectos[sonido.idSfx]?.favorita ?? null;
  const radio = el('input', {
    type: 'radio',
    name: nombre,
    value: String(cand.id),
    ...(actual === String(cand.id) ? { checked: true } : {}),
  });
  radio.addEventListener('change', () => {
    seleccion = marcarFavoritaReal(seleccion, sonido.idSfx, String(cand.id));
    guardar();
  });

  const ficha = el('a', {
    href: urlFicha(cand),
    target: '_blank',
    rel: 'noopener noreferrer',
    text: 'Ver ficha',
  });

  const contenedor = el('div', { class: 'reproductor' });
  const cargar = el('button', { type: 'button', text: 'Cargar reproductor' });
  cargar.addEventListener('click', () => {
    const iframe = el('iframe', {
      src: urlReproductor(cand.id),
      title: `Reproductor de Freesound: ${cand.titulo}`,
      width: 481,
      height: 86,
      frameborder: '0',
      scrolling: 'no',
      referrerpolicy: 'no-referrer',
      loading: 'lazy',
    });
    contenedor.replaceChildren(iframe);
    cargar.disabled = true;
    informar(`Reproductor de «${cand.titulo}» cargado desde Freesound.`);
  });

  const confirmada = seleccion.confirmadas.includes(cand.id);
  const casilla = el('input', {
    type: 'checkbox',
    'data-confirma': String(cand.id),
    ...(confirmada ? { checked: true } : {}),
  });
  casilla.addEventListener('change', () => {
    seleccion = marcarConfirmada(seleccion, cand.id, casilla.checked);
    guardar();
  });

  return el(
    'div',
    { class: 'candidato' },
    el(
      'label',
      { class: 'favorita' },
      radio,
      ' ',
      el('strong', { text: cand.titulo }),
      ` · ${cand.autor}`,
      cand.duracion ? ` · ${cand.duracion}` : ' · sin duración en el dato',
    ),
    el('p', { class: 'uso', text: cand.motivo }),
    el(
      'p',
      { class: 'licencia' },
      el('span', { text: 'CC0 según el buscador: confírmalo en la ficha. ' }),
      ficha,
      ' ',
      el('label', {}, casilla, ' ', el('span', { text: 'He visto CC0 en la ficha' })),
    ),
    el('p', {}, cargar),
    contenedor,
  );
}

/** Sección de un sonido: sus candidatos, buscar más, enlace propio, favorita y nota. */
function seccionSonido(sonido: SonidoReal): HTMLElement {
  const nombreEfecto = findEffect(sonido.idSfx)?.nombre ?? sonido.idSfx;
  const uso = findEffect(sonido.idSfx)?.uso ?? '';
  const nombre = `real-${sonido.idSfx}`;
  const actual = seleccion.seleccion.efectos[sonido.idSfx]?.favorita ?? null;

  const sinPropuesta =
    sonido.candidatos.length === 0
      ? el('p', {
          class: 'aviso',
          text: 'No hay propuesta para este sonido: busca en Freesound y pega el enlace abajo.',
        })
      : null;

  const candidatos = sonido.candidatos.map((cand) => filaCandidato(sonido, cand));

  const radioNinguna = el('input', {
    type: 'radio',
    name: nombre,
    value: NINGUNA,
    ...(actual === NINGUNA ? { checked: true } : {}),
  });
  radioNinguna.addEventListener('change', () => {
    seleccion = marcarFavoritaReal(seleccion, sonido.idSfx, NINGUNA);
    guardar();
  });

  const radioPropio = el('input', {
    type: 'radio',
    name: nombre,
    value: ENLACE_PROPIO,
    ...(actual === ENLACE_PROPIO ? { checked: true } : {}),
  });
  radioPropio.addEventListener('change', () => {
    seleccion = marcarFavoritaReal(seleccion, sonido.idSfx, ENLACE_PROPIO);
    guardar();
  });

  const avisoEnlace = el('p', { class: 'licencia' });
  const campoEnlace = el('input', {
    type: 'url',
    placeholder: 'Pega aquí un enlace de Freesound',
    value: seleccion.enlaces[sonido.idSfx] ?? '',
    'aria-label': `Enlace propio para ${nombreEfecto}`,
    size: 60,
  });
  const pintarAvisoEnlace = (): void => {
    const texto = campoEnlace.value;
    if (!texto.trim()) {
      avisoEnlace.textContent = '';
      return;
    }
    const analisis = analizarEnlace(texto);
    if (analisis.tipo === 'no-valido') {
      avisoEnlace.textContent = 'No parece un enlace válido (tiene que ser https).';
    } else if (analisis.tipo === 'externo') {
      avisoEnlace.textContent =
        'No es de freesound.org: se guarda, pero revisa la licencia antes de usarlo.';
    } else {
      avisoEnlace.textContent = 'Enlace de freesound.org.';
    }
  };
  campoEnlace.addEventListener('input', () => {
    pintarAvisoEnlace();
    seleccion = ponerEnlacePropio(seleccion, sonido.idSfx, campoEnlace.value);
    guardar();
  });
  pintarAvisoEnlace();

  const campoNota = el('input', {
    type: 'text',
    placeholder: 'Nota (opcional)',
    value: seleccion.seleccion.efectos[sonido.idSfx]?.nota ?? '',
    'aria-label': `Nota para ${nombreEfecto}`,
  });
  campoNota.addEventListener('input', () => {
    seleccion = anotarReal(seleccion, sonido.idSfx, campoNota.value);
    guardar();
  });

  return el(
    'section',
    { class: 'grupo', id: `sonido-${sonido.idSfx}` },
    el('h3', { text: `${nombreEfecto} (${sonido.idSfx})` }),
    el('p', { class: 'uso', text: uso }),
    sinPropuesta ?? '',
    ...candidatos,
    el(
      'p',
      {},
      el('a', {
        href: urlBuscarMas(sonido.consulta),
        target: '_blank',
        rel: 'noopener noreferrer',
        text: 'Buscar más en Freesound (en inglés, solo CC0)',
      }),
    ),
    el(
      'div',
      { class: 'favoritas' },
      el('span', { text: 'Mi favorita: ' }),
      el('label', { class: 'favorita' }, radioPropio, ' Mi enlace'),
      el('label', { class: 'favorita ninguna' }, radioNinguna, ' Ninguna me gusta'),
    ),
    el('div', {}, campoEnlace, ' ', avisoEnlace),
    el('div', {}, campoNota),
  );
}

function construir(): void {
  const principal = document.querySelector('main');
  if (!principal) return;

  const barra = el(
    'div',
    { id: 'barra' },
    el('p', {}, contador),
    el('button', { type: 'button', id: 'copiar', text: 'Copiar mi selección' }),
    estado,
    textoManual,
  );
  barra.querySelector('#copiar')?.addEventListener('click', () => {
    void copiarSeleccion();
  });

  const grupos = SONIDOS_REALES.filter((s) => SFX_EFECTOS.some((e) => e.id === s.idSfx)).map(
    seccionSonido,
  );

  principal.replaceChildren(
    el('h1', { text: 'Mesa de sonidos reales (desarrollo)' }),
    el('p', {
      class: 'aviso',
      text: 'Esta página necesita internet: al cargar un reproductor, el navegador se conecta a Freesound.',
    }),
    el(
      'p',
      {},
      el('a', { href: '/mesa-sonidos.html', text: '← Volver a la mesa de sonidos sintéticos' }),
    ),
    barra,
    ...grupos,
  );
  actualizarContador();
}

construir();
