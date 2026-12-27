import { describe, expect, it, vi } from 'vitest';
import { resolveSound } from '../../src/audio/seleccion';
import { allMicrogames } from '../../src/microgames/registry';

// El registro importa las vistas, y Phaser no se puede cargar sin navegador.
vi.mock('phaser', () => ({}));

describe('sonidos de los microjuegos del registro', () => {
  it('ninguno es mudo: toda acción del jugador tiene que sonar', () => {
    expect(allMicrogames.filter(({ sounds }) => sounds.length === 0).map(({ id }) => id)).toEqual(
      [],
    );
  });

  it('todos los declarados en `sounds` tienen efecto en el catálogo', () => {
    const missing = allMicrogames.flatMap(({ id, sounds }) =>
      sounds.filter((name) => !resolveSound(name)).map((name) => `${id}: ${name}`),
    );
    expect(allMicrogames.length).toBeGreaterThan(0);
    expect(missing).toEqual([]);
  });
});
