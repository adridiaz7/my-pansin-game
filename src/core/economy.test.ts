import { describe, expect, it } from 'vitest';
import { MONEY, REPUTATION } from '../config';
import { reputationMultiplier, sale, type SaleInput } from './economy';
import { PRODUCT_IDS, RECIPES } from './recipes';

/** Un servicio lento y con fallos, sin propinas; cada test cambia lo suyo. */
const plain: SaleInput = {
  product: 'barra',
  reputation: REPUTATION.start,
  patienceRatio: MONEY.speedTipAbove / 2,
  failures: 1,
  incidentsSolved: 0,
};

describe('dinero', () => {
  it('un producto con más pasos vale más', () => {
    for (const a of PRODUCT_IDS) {
      for (const b of PRODUCT_IDS) {
        if (RECIPES[a].length <= RECIPES[b].length) continue;
        expect(MONEY.prices[a]).toBeGreaterThan(MONEY.prices[b]);
      }
    }
  });

  it('con más reputación se cobra más y con menos, menos', () => {
    const low = sale({ ...plain, reputation: 0 });
    const mid = sale(plain);
    const high = sale({ ...plain, reputation: REPUTATION.max });
    expect(low.price).toBeLessThan(mid.price);
    expect(high.price).toBeGreaterThan(mid.price);
    expect(reputationMultiplier(0)).toBe(MONEY.multiplier.min);
    expect(reputationMultiplier(REPUTATION.max)).toBe(MONEY.multiplier.max);
  });

  it('servir deprisa da propina y servir tarde no', () => {
    expect(sale(plain).speedTip).toBe(0);
    expect(sale({ ...plain, patienceRatio: MONEY.speedTipAbove }).speedTip).toBe(0);
    expect(sale({ ...plain, patienceRatio: 1 }).speedTip).toBeGreaterThan(0);
  });

  it('un pedido sin fallos da propina de perfecto', () => {
    expect(sale(plain).perfectTip).toBe(0);
    expect(sale({ ...plain, failures: 0 }).perfectTip).toBeGreaterThan(0);
  });

  it('cada imprevisto resuelto da su propina, sin contar la reputación', () => {
    expect(sale(plain).incidentTip).toBe(0);
    for (const reputation of [1, REPUTATION.max]) {
      expect(sale({ ...plain, reputation, incidentsSolved: 1 }).incidentTip).toBe(
        MONEY.incidentTip,
      );
    }
  });

  it('el dinero siempre son monedas enteras y el total suma sus partes', () => {
    for (const product of PRODUCT_IDS) {
      for (let reputation = 0; reputation <= REPUTATION.max; reputation++) {
        const result = sale({
          product,
          reputation,
          patienceRatio: 1,
          failures: 0,
          incidentsSolved: 1,
        });
        for (const amount of Object.values(result)) expect(Number.isInteger(amount)).toBe(true);
        expect(result.total).toBe(
          result.price + result.speedTip + result.perfectTip + result.incidentTip,
        );
      }
    }
  });
});
