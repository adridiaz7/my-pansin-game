/**
 * Mesa de efectos de dibujos animados (`/mesa-goofy.html`): escuchar los de `goofySfx.ts`, compararlos con el
 * sintético y copiar la selección. Página de desarrollo, fuera del build final; no envía nada a internet.
 */
import { GOOFY_EFFECTS, type GoofyEffect } from '../audio/goofySfx';
import { renderLayers, type LayeredSound } from '../audio/layers';
import {
  activarAudio,
  ajustarVolumen,
  pararTodo,
  reproducirBuffer,
  reproducirVariante,
  VOLUMEN_INICIAL,
} from '../audio/reproduccion';
import { resolveSound } from '../audio/seleccion';
import { contextoAudio, SAMPLE_RATE } from '../audio/zzfxRender';

const CLAVE = 'pansin.dev.goofy';
const AHORA = 'el sintético';

function leer(): Record<string, string> {
  try {
    const valor: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '{}');
    return typeof valor === 'object' && valor !== null ? (valor as Record<string, string>) : {};
  } catch {
    return {};
  }
}
const seleccion = leer();

const crear = <K extends keyof HTMLElementTagNameMap>(tag: K, texto = '') => {
  const nodo = document.createElement(tag);
  nodo.textContent = texto;
  return nodo;
};

const contador = crear('strong');
contador.id = 'contador';
const estado = crear('p');
estado.id = 'estado';
estado.setAttribute('role', 'status');

const buffers = new Map<string, AudioBuffer>();
function bufferDe(sound: LayeredSound): AudioBuffer {
  let buffer = buffers.get(sound.seed);
  if (!buffer) {
    const muestras = renderLayers(sound, SAMPLE_RATE);
    buffer = contextoAudio().createBuffer(1, muestras.length, SAMPLE_RATE);
    buffer.copyToChannel(muestras, 0);
    buffers.set(sound.seed, buffer);
  }
  return buffer;
}

function boton(texto: string, descripcion: string, accion: () => void): HTMLButtonElement {
  const nodo = crear('button', texto);
  nodo.type = 'button';
  nodo.addEventListener('click', () => {
    activarAudio()
      .then(() => {
        pararTodo();
        accion();
        estado.textContent = `Sonando: ${descripcion}`;
      })
      .catch((error: unknown) => (estado.textContent = `No se pudo reproducir: ${String(error)}`));
  });
  return nodo;
}

function contar(): void {
  const elegidos = GOOFY_EFFECTS.filter(({ id }) => seleccion[id]).length;
  contador.textContent = `Elegidos ${elegidos} de ${GOOFY_EFFECTS.length}`;
}

function opcion(efecto: GoofyEffect, valor: string, nombre: string, suena: () => void) {
  const fila = crear('div');
  fila.className = 'opcion';
  const play = boton('▶', `${efecto.nombre}: ${nombre}`, suena);
  play.dataset.variante = valor === AHORA ? `${efecto.id}-ahora` : valor;
  play.setAttribute('aria-label', `Escuchar ${efecto.nombre}: ${nombre}`);
  const radio = crear('input');
  Object.assign(radio, { type: 'radio', name: efecto.id, value: valor });
  radio.checked = seleccion[efecto.id] === valor;
  radio.addEventListener('change', () => {
    seleccion[efecto.id] = valor;
    localStorage.setItem(CLAVE, JSON.stringify(seleccion));
    contar();
  });
  const etiqueta = crear('label');
  etiqueta.append(radio, ` ${nombre}`);
  fila.append(play, etiqueta);
  return fila;
}

function grupo(efecto: GoofyEffect): HTMLElement {
  const caja = crear('fieldset');
  const titulo = crear('legend', `${efecto.nombre} `);
  titulo.append(crear('small', efecto.uso));
  caja.append(titulo);
  const actual = resolveSound(efecto.id)?.source;
  const sintetico = actual?.kind === 'zzfx' ? actual.variant : actual?.fallback;
  if (sintetico) {
    caja.append(opcion(efecto, AHORA, 'El sintético', () => reproducirVariante(sintetico)));
  }
  for (const { id, nombre, sound } of efecto.variantes) {
    caja.append(
      opcion(efecto, id, nombre, () => {
        const buffer = bufferDe(sound);
        reproducirBuffer(buffer, { gain: 1, startS: 0, lastsS: buffer.duration, fadeS: 0 });
      }),
    );
  }
  return caja;
}

const texto = crear('textarea');
Object.assign(texto, { id: 'texto', rows: 4, readOnly: true, hidden: true });

const volumen = crear('input');
Object.assign(volumen, { type: 'range', min: '0', max: '1', step: '0.05' });
volumen.value = String(VOLUMEN_INICIAL);
volumen.addEventListener('input', () => ajustarVolumen(Number(volumen.value)));
const etiquetaVolumen = crear('label', 'Volumen ');
etiquetaVolumen.append(volumen);

const copiar = crear('button', 'Copiar selección');
copiar.id = 'copiar';
copiar.addEventListener('click', () => {
  texto.value = GOOFY_EFFECTS.map(({ id }) => `${id}: ${seleccion[id] ?? 'sin elegir'}`).join('\n');
  // Se enseña siempre: si el navegador no deja copiar, se copia a mano.
  texto.hidden = false;
  navigator.clipboard
    .writeText(texto.value)
    .then(() => (estado.textContent = 'Copiada. Pégala en el chat.'))
    .catch(() => {
      texto.select();
      estado.textContent = 'Cópiala del recuadro.';
    });
});
const parar = crear('button', 'Parar');
parar.addEventListener('click', pararTodo);

const barra = crear('div');
barra.id = 'barra';
barra.append(contador, etiquetaVolumen, parar, copiar, estado, texto);
contar();
document.querySelector('#mesa')!.replaceChildren(barra, ...GOOFY_EFFECTS.map(grupo));
