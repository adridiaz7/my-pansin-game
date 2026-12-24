import { describe, expect, it } from 'vitest';
import { createIncidents, INCIDENT_IDS, type IncidentsOptions } from './incidents';
import { createRng } from './rng';

const STEPS = 3;

function draw(count: number, options: Partial<IncidentsOptions> = {}) {
  const incidents = createIncidents({
    rng: createRng('imprevistos'),
    ids: INCIDENT_IDS,
    ...options,
  });
  return Array.from({ length: count }, () => incidents.next(STEPS));
}

describe('imprevistos', () => {
  it('nunca en el primer pedido del día', () => {
    for (let i = 0; i < 50; i++) expect(draw(1, { rng: createRng(`dia-${i}`) })).toEqual([null]);
  });

  it('nunca en dos pedidos seguidos', () => {
    const drawn = draw(500);
    for (let i = 1; i < drawn.length; i++) expect(drawn[i - 1] && drawn[i]).toBeNull();
  });

  it('sale más o menos en uno de cada tres pedidos', () => {
    const share = draw(6000).filter(Boolean).length / 6000;
    expect(share).toBeGreaterThan(0.31);
    expect(share).toBeLessThan(0.36);
  });

  it('no se repite ninguno hasta que han salido todos', () => {
    const ids = draw(400).flatMap((incident) => (incident ? [incident.id] : []));
    const all = [...INCIDENT_IDS].sort();
    for (let i = 0; i + all.length <= ids.length; i += all.length) {
      expect(ids.slice(i, i + all.length).sort()).toEqual(all);
    }
  });

  it('los nuevos salen antes que los demás, y sin repetirse', () => {
    const fresh = ['buscar', 'cobrar'] as const;
    const ids = draw(400, { fresh }).flatMap((incident) => (incident ? [incident.id] : []));
    const all = [...INCIDENT_IDS].sort();
    for (let i = 0; i + all.length <= ids.length; i += all.length) {
      const round = ids.slice(i, i + all.length);
      expect(round.slice(0, fresh.length).sort()).toEqual([...fresh]);
      expect(round.sort()).toEqual(all);
    }
  });

  it('irrumpe antes de cualquiera de los pasos del pedido, y nunca fuera de ellos', () => {
    const before = draw(400).flatMap((incident) => (incident ? [incident.beforeStep] : []));
    expect(new Set(before)).toEqual(new Set([0, 1, 2]));
  });

  it('con la misma semilla salen los mismos', () => {
    expect(draw(60)).toEqual(draw(60));
  });

  it('sin ninguno disponible no sale nada', () => {
    expect(draw(30, { ids: [] }).every((incident) => incident === null)).toBe(true);
  });

  it('para probarlos, se puede pedir uno en cada pedido', () => {
    expect(draw(20, { everyOrder: true }).every(Boolean)).toBe(true);
  });
});
