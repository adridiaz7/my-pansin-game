// Las voces de la intro. El rival no existe en el juego: aquí están sus candidatas, hechas con la misma garganta simulada.
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
/** tono, en Hz; velocidad, en sílabas por segundo; variacion, cuánto canturrea; boca: tensión (0 susurro, 1 apretada), nariz y abertura. */
const v = (id, nombre, descripcion, tono, rate, variacion, mouth, eco) => ({ id, nombre, descripcion, tono, rate, mouth, voice: { id: 'rival-' + id, nombre, descripcion, frase: '', tono, velocidad: 3, onda: 'sawtooth', variacion, coros: 1, filtro: 1000, efecto: eco ? 'eco' : 'ninguno', ...(eco ? { eco } : {}) } });
export const RIVALES = [
  v('retintin', 'Con retintín', 'Media, algo nasal y muy cantarina: cada frase es una puñalada con sonrisa. Mi favorita.', 150, 5.8, .85, { tension: .55, nariz: .35, abertura: .9 }),
  v('serpiente', 'Susurro de serpiente', 'Grave y casi sin voz, como si te hablara al oído.', 118, 5.2, .3, { tension: .16, nariz: .1, abertura: .75 }),
  v('estirado', 'Estirado', 'Nariz tapada y boca pequeña, de quien huele algo malo.', 172, 6.4, .45, { tension: .72, nariz: .85, abertura: .5 }),
  v('villano', 'Villano de castillo', 'Muy grave, boca grande y un poco de eco.', 92, 5.4, .45, { tension: .5, nariz: .05, abertura: 1 }, .4),
  v('comadreja', 'Comadreja', 'Aguda, rápida y apretada: nervio y mala leche.', 215, 7.8, .8, { tension: .9, nariz: .3, abertura: .8 }),
];
/** El generador de voces del juego, en un solo archivo para el navegador (deja `VOZ`). */
export async function generador() {
  const o = await build({ configFile: false, logLevel: 'error', root: fileURLToPath(new URL('../..', import.meta.url)), build: { write: false, minify: true, lib: { entry: fileURLToPath(new URL('voces-entrada.ts', import.meta.url)), name: 'VOZ', formats: ['iife'] } } });
  return (Array.isArray(o) ? o[0] : o).output[0].code;
}

/** Lo que eligió el autor en la mesa el 2026-12-31. */
export const RIVAL = { voz: 'estirado', tono: .75, velocidad: 1 };
const HZ = 32000;
/** Calcula la voz de cada frase: [{ id, quien, t, animo, lejos }] → { id: { wav en base64, dura } }. */
export async function graba(textos) {
  const VOZ = new Function((await generador()) + ';return VOZ;')(), o = {};
  for (const x of textos) {
    if (!x.t || x.quien === 'nadie') continue;
    const r = RIVALES.find(r => r.id === RIVAL.voz), rival = x.quien === 'rival';
    // Los gritos lejanos alargan las sílabas, como la amada en «Anoche»
    const estilo = rival ? { voice: r.voice, rate: r.rate * (x.lejos ? .36 : 1), tono: r.tono, mouth: r.mouth } : VOZ.SPEECH_STYLES[x.quien === 'eloise' ? 'opera' : x.quien];
    const s = VOZ.speakText(estilo, 'A', x.t, x.animo ?? 'tranquilo', rival ? { velocidad: RIVAL.velocidad, tono: RIVAL.tono } : VOZ.VOICE_SETTINGS[x.quien]), m = VOZ.renderLayers(s.sound, HZ);
    const w = Buffer.alloc(44 + m.length * 2); w.write('RIFF', 0); w.writeUInt32LE(36 + m.length * 2, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22); w.writeUInt32LE(HZ, 24); w.writeUInt32LE(HZ * 2, 28); w.writeUInt16LE(2, 32); w.writeUInt16LE(16, 34); w.write('data', 36); w.writeUInt32LE(m.length * 2, 40);
    m.forEach((v, i) => w.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
    o[x.id] = { wav: w.toString('base64'), dura: s.totalS };
  }
  return o;
}
