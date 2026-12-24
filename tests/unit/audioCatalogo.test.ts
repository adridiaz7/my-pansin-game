import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SFX_EFECTOS } from '../../src/audio/sfx';

const MICROGAMES_DIR = fileURLToPath(new URL('../../src/microgames', import.meta.url));

/** Nombres que los microjuegos de las ramas en curso declaran en `sounds` (servir, espolvorear, empaquetar, aguantar...). */
const DECLARADOS_EN_RAMAS_EN_CURSO = [
  'chorro',
  'rebosar',
  'listo',
  'agitar',
  'lista',
  'enterrada',
  'coger',
  'encajar',
  'cerrar',
  'empujon',
  'embestida',
  'pestillo',
  'abierta',
];

/** Lee los nombres de `sounds: [...]` de cada microjuego que haya en esta rama. */
function soundsDeclaradosAqui(): string[] {
  const nombres: string[] = [];
  for (const carpeta of readdirSync(MICROGAMES_DIR, { withFileTypes: true })) {
    if (!carpeta.isDirectory()) continue;
    const indice = `${MICROGAMES_DIR}/${carpeta.name}/index.ts`;
    if (!existsSync(indice)) continue;
    const texto = readFileSync(indice, 'utf8');
    const bloque = /sounds:\s*\[([^\]]*)\]/.exec(texto);
    for (const parte of (bloque?.[1] ?? '').matchAll(/'([^']+)'/g)) {
      if (parte[1]) nombres.push(parte[1]);
    }
  }
  return nombres;
}

describe('sonidos declarados por los microjuegos', () => {
  const ids = new Set(SFX_EFECTOS.map((effect) => effect.id));

  it('todos los sonidos declarados en esta rama existen en el catálogo', () => {
    const declarados = soundsDeclaradosAqui();
    expect(declarados.length).toBeGreaterThan(0);
    for (const nombre of declarados) {
      expect(ids.has(nombre), `falta el efecto "${nombre}"`).toBe(true);
    }
  });

  it('los sonidos de las ramas de microjuego en curso también están en el catálogo', () => {
    for (const nombre of DECLARADOS_EN_RAMAS_EN_CURSO) {
      expect(ids.has(nombre), `falta el efecto "${nombre}"`).toBe(true);
    }
  });
});
