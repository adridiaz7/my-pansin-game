import { describe, expect, it } from 'vitest';
import { BOSS_IDS } from '../core/bosses';
import { CLIENT_TYPE_IDS } from '../core/clients';
import { createRng } from '../core/rng';
import { NEW_VOICES } from './newVoices';
import {
  MOODS,
  VOICES,
  allVoiceProposals,
  planBabble,
  type VoiceId,
  type VoiceProposal,
} from './voices';

/** Todas las voces que deben existir: cada tipo de cliente, el guest de los enanos, Pansin y los jefes. */
const REQUIRED_VOICES: readonly VoiceId[] = [...CLIENT_TYPE_IDS, 'enanos', 'pansin', ...BOSS_IDS];

const DURATION_S = 3;

function plan(
  voice: VoiceProposal,
  mood: (typeof MOODS)[number],
  seed: string,
  duration = DURATION_S,
) {
  return planBabble(voice, mood, createRng(seed), duration);
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, v) => sum + v, 0) / Math.max(1, values.length);
}

describe('voces (voices.ts)', () => {
  it('todos los clientes, Pansin y los jefes tienen voz', () => {
    for (const id of REQUIRED_VOICES) {
      expect(VOICES[id], `falta la voz de ${id}`).toBeDefined();
    }
  });

  it.each(REQUIRED_VOICES.map((id) => [id] as const))('%s tiene de 2 a 4 propuestas', (id) => {
    expect(VOICES[id].length).toBeGreaterThanOrEqual(2);
    expect(VOICES[id].length).toBeLessThanOrEqual(4);
  });

  it('los ids de propuesta son únicos', () => {
    const ids = allVoiceProposals().map(({ proposal }) => proposal.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('los parámetros de cada voz están dentro de rangos razonables', () => {
    for (const { proposal } of allVoiceProposals()) {
      expect(proposal.tono).toBeGreaterThanOrEqual(60);
      expect(proposal.tono).toBeLessThanOrEqual(1500);
      expect(proposal.velocidad).toBeGreaterThanOrEqual(1);
      expect(proposal.velocidad).toBeLessThanOrEqual(8);
      expect(proposal.variacion).toBeGreaterThanOrEqual(0);
      expect(proposal.variacion).toBeLessThanOrEqual(1);
      expect(proposal.coros).toBeGreaterThanOrEqual(1);
      expect(proposal.coros).toBeLessThanOrEqual(3);
      expect(proposal.filtro).toBeGreaterThanOrEqual(200);
      expect(proposal.filtro).toBeLessThanOrEqual(4000);
      expect(proposal.frase.trim().length).toBeGreaterThan(0);
    }
  });

  it('el eco, si se indica, está entre 0 y 1 y solo lo llevan las voces con efecto de eco', () => {
    for (const { proposal } of allVoiceProposals()) {
      if (proposal.eco === undefined) continue;
      expect(proposal.efecto, proposal.id).toBe('eco');
      expect(proposal.eco, proposal.id).toBeGreaterThanOrEqual(0);
      expect(proposal.eco, proposal.id).toBeLessThanOrEqual(1);
    }
  });

  it('los nuevos clientes tienen tres propuestas con ids <cliente>-1..3 y parámetros distintos', () => {
    const nuevos = Object.keys(NEW_VOICES) as (keyof typeof NEW_VOICES)[];
    const firmas = new Set<string>();
    for (const cliente of nuevos) {
      const propuestas = VOICES[cliente];
      expect(
        propuestas.map((p) => p.id),
        cliente,
      ).toEqual([`${cliente}-1`, `${cliente}-2`, `${cliente}-3`]);
      for (const p of propuestas) {
        firmas.add(
          `${p.tono}|${p.velocidad}|${p.onda}|${p.variacion}|${p.coros}|${p.filtro}|${p.efecto}`,
        );
      }
    }
    expect(firmas.size).toBe(nuevos.length * 3);
  });

  it('un narrador hace pausas y cada frase cae de tono', () => {
    const gigante = VOICES.gigante.find(({ silabasPorFrase }) => silabasPorFrase)!;
    const size = gigante.silabasPorFrase!;
    const flat = { ...gigante, variacion: 0 };
    const syllables = plan(flat, 'tranquilo', 'cuento', 6);
    expect(syllables[size - 1]!.freqHz).toBeLessThan(syllables[0]!.freqHz * 0.7);
    expect(syllables[size]!.freqHz).toBeCloseTo(syllables[0]!.freqHz);
    const gap = (n: number) => syllables[n]!.startS - syllables[n - 1]!.startS;
    expect(gap(size)).toBeGreaterThan(gap(1) * 1.7);
  });

  it('con la misma semilla, el balbuceo es idéntico', () => {
    for (const { proposal } of allVoiceProposals()) {
      for (const mood of MOODS) {
        expect(plan(proposal, mood, 'semilla-42')).toEqual(plan(proposal, mood, 'semilla-42'));
      }
    }
  });

  it('con otra semilla, el balbuceo cambia', () => {
    const voice = VOICES.abuela[0];
    if (!voice) throw new Error('falta la voz de la abuela');
    expect(plan(voice, 'tranquilo', 'semilla-1')).not.toEqual(
      plan(voice, 'tranquilo', 'semilla-2'),
    );
  });

  it('ninguna sílaba se sale de la duración ni tiene duración o volumen fuera de rango', () => {
    for (const { proposal } of allVoiceProposals()) {
      for (const mood of MOODS) {
        for (const s of plan(proposal, mood, 'rango')) {
          expect(s.startS).toBeGreaterThanOrEqual(0);
          expect(s.startS).toBeLessThan(DURATION_S);
          expect(s.durS).toBeGreaterThan(0);
          expect(s.startS + s.durS).toBeLessThanOrEqual(DURATION_S + 1e-9);
          expect(s.freqHz).toBeGreaterThan(40);
          expect(s.freqHz).toBeLessThan(2000);
          expect(s.volume).toBeGreaterThan(0);
          expect(s.volume).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('el estado alterado habla más deprisa que el tranquilo', () => {
    const voice = VOICES.gallina[0];
    if (!voice) throw new Error('falta la voz de la gallina');
    const calm = plan(voice, 'tranquilo', 'ritmo');
    const upset = plan(voice, 'alterado', 'ritmo');
    expect(upset.length).toBeGreaterThan(calm.length);
  });

  it('el estado enfadado es más grave que el tranquilo', () => {
    const voice = VOICES.luchador[0];
    if (!voice) throw new Error('falta la voz del luchador');
    const calm = mean(plan(voice, 'tranquilo', 'grave').map((s) => s.freqHz));
    const angry = mean(plan(voice, 'enfadado', 'grave').map((s) => s.freqHz));
    expect(angry).toBeLessThan(calm);
  });

  it('el enfadado entrecorta: sus sílabas suenan menos que las del tranquilo', () => {
    const voice = VOICES.bailarina[0];
    if (!voice) throw new Error('falta la voz de la bailarina');
    const calm = mean(plan(voice, 'tranquilo', 'corte').map((s) => s.durS));
    const angry = mean(plan(voice, 'enfadado', 'corte').map((s) => s.durS));
    expect(angry).toBeLessThan(calm);
  });

  it('los tres enanos usan un coro de tres voces desacompasadas', () => {
    const voice = VOICES.enanos[0];
    if (!voice) throw new Error('falta la voz de los enanos');
    const coros = new Set(plan(voice, 'tranquilo', 'coro').map((s) => s.coro));
    expect([...coros].sort()).toEqual([0, 1, 2]);
  });
});
