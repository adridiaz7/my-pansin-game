/**
 * Mesa de voces de desarrollo (`/mesa-voces.html`): cada personaje dice una frase suya de tres
 * maneras nuevas y de la de ahora, para elegir. Fuera del build final y sin nada de internet.
 */
import type { LayeredSound } from '../audio/layers';
import type { RenderRequest, RenderResponse } from '../audio/renderWorker';
import {
  activarAudio,
  ajustarVolumen,
  pararTodo,
  reproducirBalbuceo,
  salidaGeneral,
  VOLUMEN_INICIAL,
} from '../audio/reproduccion';
import { speechSound } from '../audio/speech';
import { SPEECH_STYLES } from '../audio/speechStyles';
import { MANNERS, speakText, type Manner, type Mark } from '../audio/textVoice';
import { MOODS, planBabble, VOICES, type Mood, type VoiceId } from '../audio/voices';
import { contextoAudio, SAMPLE_RATE } from '../audio/zzfxRender';
import { SPEECH } from '../config';
import { BOSS_IDS } from '../core/bosses';
import { createRng } from '../core/rng';
import { es } from '../i18n/es';
import { NOMBRE_VOZ } from './nombresVoces';
import {
  AJUSTE_INICIAL,
  guardar,
  leer,
  textoParaElChat,
  type Ajuste,
  type Elegido,
} from './seleccionVoces';

const PRINCIPALES: readonly VoiceId[] = ['alcalde', 'abuela', 'dormilon'];
const JEFES: readonly VoiceId[] = BOSS_IDS.filter((id) => !PRINCIPALES.includes(id));
const OTROS: readonly VoiceId[] = (Object.keys(NOMBRE_VOZ) as VoiceId[]).filter(
  (id) => !PRINCIPALES.includes(id) && !JEFES.includes(id) && id !== 'pansin',
);
const ORDEN: readonly VoiceId[] = [...PRINCIPALES, ...JEFES, 'pansin', ...OTROS];

const esJefe = (id: VoiceId): id is (typeof BOSS_IDS)[number] =>
  (BOSS_IDS as readonly string[]).includes(id);

/** Su frase del juego; los clientes aún no tienen ninguna y usan la de muestra de su voz. */
function fraseDe(id: VoiceId): { texto: string; origen: string } {
  if (esJefe(id)) return { texto: es.boss.cast[id].enter, origen: 'Frase suya del juego' };
  if (id === 'pansin') return { texto: es.story.ransom, origen: 'Frase suya del juego' };
  return {
    texto: SPEECH_STYLES[id].voice.frase,
    origen: 'Frase de muestra: en el juego aún no tiene',
  };
}

const NOMBRE_OPCION: Readonly<Record<Manner | 'ahora', string>> = {
  A: 'A. Sílabas',
  B: 'B. Letras',
  C: 'C. Pitidos',
  ahora: 'La de ahora',
};
const OPCIONES: readonly (Manner | 'ahora')[] = [...MANNERS, 'ahora'];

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

// --- Calcular en otro hilo ---------------------------------------------------------------------

const listos = new Map<string, AudioBuffer>();
const pendientes = new Map<number, (buffer: AudioBuffer) => void>();
const enCurso = new Map<string, Promise<AudioBuffer>>();
let siguiente = 0;

function crearHilo(): Worker {
  const hilo = new Worker(new URL('../audio/renderWorker.ts', import.meta.url), { type: 'module' });
  hilo.onmessage = ({ data }: MessageEvent<RenderResponse>) => {
    const buffer = contextoAudio().createBuffer(1, data.samples.length, SAMPLE_RATE);
    buffer.copyToChannel(data.samples, 0);
    pendientes.get(data.id)?.(buffer);
    pendientes.delete(data.id);
  };
  return hilo;
}
/** Uno para lo que se ha pedido tocar y otro para ir adelantando: así no hacen cola. */
let hiloUrgente: Worker | undefined;
let hiloTranquilo: Worker | undefined;

function calcular(clave: string, sound: LayeredSound, urgente: boolean): Promise<AudioBuffer> {
  const hecho = listos.get(clave);
  if (hecho) return Promise.resolve(hecho);
  const marcha = enCurso.get(`${urgente}/${clave}`);
  if (marcha) return marcha;
  const hilo = urgente ? (hiloUrgente ??= crearHilo()) : (hiloTranquilo ??= crearHilo());
  const id = siguiente++;
  const promesa = new Promise<AudioBuffer>((resolver) => {
    pendientes.set(id, (buffer) => {
      listos.set(clave, buffer);
      resolver(buffer);
    });
  });
  enCurso.set(`${urgente}/${clave}`, promesa);
  const pedido: RenderRequest = { id, sound, sampleRate: SAMPLE_RATE };
  hilo.postMessage(pedido);
  return promesa;
}

// --- Sonar y resaltar --------------------------------------------------------------------------

let turno = 0;
let fuente: AudioBufferSourceNode | undefined;
let quitarResalte: (() => void) | undefined;

function callar(): void {
  turno++;
  fuente?.stop();
  fuente = undefined;
  pararTodo();
  quitarResalte?.();
  quitarResalte = undefined;
}

/** Va pintando el trozo de frase que suena. */
function resaltar(caja: HTMLElement, texto: string, marcas: readonly Mark[], segundos: number) {
  const ctx = contextoAudio();
  const inicio = ctx.currentTime;
  const mio = turno;
  quitarResalte = () => caja.replaceChildren(texto);
  const paso = () => {
    if (mio !== turno) return;
    const t = ctx.currentTime - inicio;
    if (t > segundos) {
      caja.replaceChildren(texto);
      return;
    }
    const marca = marcas.filter(({ atS }) => atS <= t).at(-1);
    if (marca) {
      const { from, to } = marca;
      caja.replaceChildren(
        texto.slice(0, from),
        el('mark', {}, texto.slice(from, to)),
        texto.slice(to),
      );
    }
    requestAnimationFrame(paso);
  };
  paso();
}

/** Para «La de ahora», que no sigue el texto: se reparte por igual. */
const marcasRepartidas = (texto: string, segundos: number): Mark[] =>
  [...texto].map((_, i) => ({ atS: (i / texto.length) * segundos, from: i, to: i + 1 }));

// --- Fichas ------------------------------------------------------------------------------------

const almacen = window.localStorage;
let elegido: Elegido = leer(almacen);
const salidaTexto = el('textarea', { id: 'seleccion', readonly: '', 'aria-label': 'Tu selección' });

function pintarSeleccion(): void {
  salidaTexto.value = textoParaElChat(
    elegido,
    ORDEN.map((id) => [id, NOMBRE_VOZ[id]] as const),
  );
}

function apuntar(id: VoiceId, cambio: Partial<Ajuste>): void {
  elegido = { ...elegido, [id]: { ...AJUSTE_INICIAL, ...elegido[id], ...cambio } };
  guardar(almacen, elegido);
  pintarSeleccion();
}

function ficha(id: VoiceId): HTMLElement {
  const style = SPEECH_STYLES[id];
  const { texto: original, origen } = fraseDe(id);
  const frase = el('p', { class: 'frase' }, original);
  const medida = el('p', { class: 'medida', role: 'status' }, ' ');
  const campo = el('input', {
    type: 'text',
    placeholder: 'Escribe otra frase para probar',
    'aria-label': 'Otra frase',
  });
  const texto = () => (campo.value.trim() === '' ? original : campo.value);
  campo.addEventListener('input', () => {
    callar();
    frase.replaceChildren(texto());
  });
  const estado = el(
    'select',
    { 'aria-label': 'Estado de ánimo' },
    ...MOODS.map((mood) => el('option', { value: mood }, mood)),
  );
  const ajuste = () => elegido[id] ?? AJUSTE_INICIAL;

  const deslizador = (clave: 'velocidad' | 'tono', nombre: string) => {
    const valor = el('span', {}, `x${ajuste()[clave].toFixed(2)}`);
    const barra = el('input', {
      type: 'range',
      min: '0.6',
      max: '1.6',
      step: '0.05',
      'aria-label': nombre,
    });
    barra.value = String(ajuste()[clave]);
    barra.addEventListener('input', () => {
      valor.textContent = `x${Number(barra.value).toFixed(2)}`;
      apuntar(id, { [clave]: Number(barra.value) });
    });
    return el('label', { class: 'fila' }, nombre, barra, valor);
  };

  /** El sonido de una de las tres maneras nuevas, con lo que hay puesto ahora en la ficha. */
  const nueva = (manera: Manner, mood: Mood) => {
    const { velocidad, tono } = ajuste();
    const dicho = speakText(style, manera, texto(), mood, { velocidad, tono });
    const clave = JSON.stringify([id, manera, mood, texto(), velocidad, tono]);
    return { dicho, clave };
  };

  async function tocar(opcion: Manner | 'ahora'): Promise<void> {
    callar();
    const mio = turno;
    const mood = estado.value as Mood;
    const frasePedida = texto();
    frase.replaceChildren(frasePedida);
    await activarAudio();

    let clave: string;
    let sound: LayeredSound;
    let marcas: readonly Mark[] | undefined;
    let nota: string;
    if (opcion === 'ahora') {
      const enJuego = speechSound(id, frasePedida, mood);
      if (!enJuego) {
        // Su voz elegida no usa la garganta: en el juego calla. Suena la de la mesa de sonidos.
        const rng = createRng(`${style.voice.id}/${frasePedida}`);
        const largo = Math.min(
          SPEECH.maxMs,
          Math.max(SPEECH.minMs, frasePedida.length * SPEECH.perLetterMs),
        );
        const plan = planBabble(style.voice, mood, rng, largo / 1000);
        const segundos = reproducirBalbuceo(style.voice, plan);
        resaltar(frase, frasePedida, marcasRepartidas(frasePedida, segundos), segundos);
        medida.textContent = 'En el juego ahora no suena: este es su pitido de la mesa de sonidos.';
        return;
      }
      sound = enJuego;
      clave = JSON.stringify([id, 'ahora', mood, frasePedida]);
      nota = 'Como suena hoy en el juego (los deslizadores no la cambian)';
    } else {
      const { dicho, clave: suya } = nueva(opcion, mood);
      if (dicho.units === 0) {
        medida.textContent = 'Ahí no hay letras que decir.';
        return;
      }
      sound = dicho.sound;
      clave = suya;
      marcas = dicho.marks;
      const ritmo = (dicho.units / dicho.speechS).toFixed(1);
      const que = opcion === 'A' ? 'sílabas' : 'letras';
      nota = `${ritmo} ${que} por segundo, ${dicho.totalS.toFixed(1)} s, tono ${Math.round(dicho.hz)} Hz`;
    }

    if (!listos.has(clave)) medida.textContent = 'Calculando…';
    const buffer = await calcular(clave, sound, true);
    // Mientras se calculaba se ha pedido otra cosa.
    if (mio !== turno) return;
    medida.textContent = nota;
    fuente = contextoAudio().createBufferSource();
    fuente.buffer = buffer;
    fuente.connect(salidaGeneral());
    fuente.start();
    const segundos = buffer.duration;
    resaltar(frase, frasePedida, marcas ?? marcasRepartidas(frasePedida, segundos), segundos);
  }

  const botones = OPCIONES.map((opcion) => {
    const boton = el(
      'button',
      {
        type: 'button',
        'data-opcion': opcion,
        ...(opcion === 'A' ? { class: 'recomendada' } : {}),
      },
      `▶ ${NOMBRE_OPCION[opcion]}`,
    );
    boton.addEventListener('click', () => void tocar(opcion));
    return boton;
  });

  const tarjeta = el('section', { class: 'ficha', 'data-voz': id });
  const marcar = OPCIONES.map((opcion) => {
    const radio = el('input', { type: 'radio', name: `voz-${id}`, value: opcion });
    radio.checked = ajuste().opcion === opcion;
    radio.addEventListener('change', () => {
      apuntar(id, { opcion });
      tarjeta.classList.add('elegida');
    });
    return el('label', {}, radio, opcion === 'ahora' ? 'La de ahora' : opcion);
  });
  if (ajuste().opcion) tarjeta.classList.add('elegida');

  tarjeta.append(
    el('h3', {}, NOMBRE_VOZ[id]),
    el('p', { class: 'origen' }, origen),
    frase,
    campo,
    el('div', { class: 'fila' }, ...botones),
    el('label', { class: 'fila' }, 'Estado', estado),
    deslizador('velocidad', 'Velocidad'),
    deslizador('tono', 'Tono'),
    el('div', { class: 'fila' }, 'Me quedo con:', ...marcar),
    medida,
  );
  // Al acercarse a una ficha se va calculando su opción A, para que al tocar suene enseguida.
  const adelantar = () => {
    const { dicho, clave } = nueva('A', estado.value as Mood);
    void calcular(clave, dicho.sound, false);
  };
  tarjeta.addEventListener('pointerenter', adelantar);
  if (PRINCIPALES.includes(id)) adelantar();
  return tarjeta;
}

const volumen = el('input', {
  type: 'range',
  min: '0',
  max: '1',
  step: '0.05',
  value: String(VOLUMEN_INICIAL),
  'aria-label': 'Volumen',
});
volumen.addEventListener('input', () => ajustarVolumen(Number(volumen.value)));
const parar = el('button', { type: 'button' }, '■ Callar');
parar.addEventListener('click', callar);

const copiado = el('span', { role: 'status' });
const copiar = el('button', { type: 'button' }, 'Copiar mi selección');
copiar.addEventListener('click', () => {
  salidaTexto.select();
  navigator.clipboard.writeText(salidaTexto.value).then(
    () => (copiado.textContent = ' Copiado. Pégalo en el chat.'),
    () => (copiado.textContent = ' No se ha podido copiar: el texto queda marcado, usa Ctrl+C.'),
  );
});

const grupo = (titulo: string, ids: readonly VoiceId[]) => [
  el('h2', {}, titulo),
  el('div', { class: 'fichas' }, ...ids.filter((id) => id in VOICES).map(ficha)),
];

document
  .getElementById('mesa')!
  .replaceChildren(
    el('div', { class: 'barra' }, el('label', {}, 'Volumen ', volumen), parar),
    ...grupo('Empieza por estos tres', PRINCIPALES),
    ...grupo('Los otros jefes', JEFES),
    ...grupo('Pansín', ['pansin']),
    ...grupo('Clientes y demás', OTROS),
    el('h2', {}, 'Tu selección'),
    salidaTexto,
    el('p', {}, copiar, copiado),
  );
pintarSeleccion();
