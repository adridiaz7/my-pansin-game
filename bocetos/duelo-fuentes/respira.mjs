// Graba la respiración del jefe con la receta del juego (`duelo.respira`, en src/audio/recorded.ts), para que el boceto suene igual.
// Uso, desde la raíz: node bocetos/duelo-fuentes/respira.mjs   (escribe bocetos/duelo-fuentes/respira.wav)
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';
const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, ssr: { noExternal: ['pink-trombone-mod'] }, logLevel: 'error' });
const { RECORDED } = await vite.ssrLoadModule('/src/audio/recorded.ts'), { renderLayers } = await vite.ssrLoadModule('/src/audio/layers.ts');
await vite.close();
const HZ = 44100, m = renderLayers(RECORDED['duelo.respira'].sound, HZ), b = Buffer.alloc(44 + m.length * 2);
b.write('RIFF', 0); b.writeUInt32LE(36 + m.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(HZ, 24); b.writeUInt32LE(HZ * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(m.length * 2, 40);
m.forEach((v, i) => b.writeInt16LE(Math.round(v * 32767), 44 + i * 2));
writeFileSync(new URL('respira.wav', import.meta.url), b);
const db = (de, a) => { let s = 0; for (let i = de * HZ; i < a * HZ; i++) s += m[Math.floor(i)] ** 2; return (10 * Math.log10(s / ((a - de) * HZ))).toFixed(1); };
console.log(`${(m.length / HZ).toFixed(2)} s; coge aire a ${db(0.2, 0.75)} dB, lo suelta a ${db(1, 1.6)} dB`);
