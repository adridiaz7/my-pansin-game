import { describe, expect, it } from 'vitest';
import { SAVE_SCHEMA, saveSlot } from '../../core/save';
import { createMemoryStorage } from '../../platform/storage';
import { repeatDay, startCampaign, type Campaign } from '../day/campaign';
import { toCampaign, toSaveData } from './saveData';

const campaign: Campaign = {
  day: 4,
  pot: 830,
  clue: true,
  reputation: 62.5,
  seed: 'a',
  attempt: 1,
};

describe('de la semana al guardado y vuelta', () => {
  it('no pierde nada de lo que se guarda', () => {
    expect(toCampaign(toSaveData(campaign))).toEqual(campaign);
  });

  it('el intento no se guarda: al volver, el día empieza de cero', () => {
    const data = toSaveData(repeatDay(repeatDay(campaign)));
    expect(data).not.toHaveProperty('attempt');
    expect(toCampaign(data).attempt).toBe(1);
  });

  it('produce datos que el guardado admite, con mejoras y desbloqueos vacíos', () => {
    const data = toSaveData(startCampaign('b'));
    expect(data).toMatchObject({ upgrades: [], unlocks: [] });
    expect(() => saveSlot(createMemoryStorage(), SAVE_SCHEMA, data)).not.toThrow();
  });
});
