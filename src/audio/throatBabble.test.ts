import { describe, expect, it } from 'vitest';
import { createRng } from '../core/rng';
import { renderLayers } from './layers';
import { throatBabble } from './throatBabble';
import { MOODS, allVoiceProposals, planBabble, type Mood, type VoiceProposal } from './voices';

const SAMPLE_RATE = 44_100;
const DURATION_S = 1.2;
const throats = allVoiceProposals()
  .map(({ proposal }) => proposal)
  .filter((proposal) => proposal.garganta);

function render(voice: VoiceProposal, mood: Mood, seed = 'a') {
  const plan = planBabble(voice, mood, createRng(seed), DURATION_S);
  return renderLayers(throatBabble(voice, plan, mood, createRng(seed)), SAMPLE_RATE);
}

describe('balbuceo de garganta', () => {
  it('hay una propuesta para cada uno de los siete jefes', () => {
    // El gas del modo infinito y Eloise también usan la garganta, pero no son jefes.
    expect(throats.filter(({ id }) => !/^(gas|eloise)-/.test(id))).toHaveLength(7);
  });

  it.each(throats)('$id suena en los tres estados, sin saturar ni dispararse', (voice) => {
    for (const mood of MOODS) {
      const samples = render(voice, mood);
      const peak = samples.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
      expect(samples.every(Number.isFinite), mood).toBe(true);
      expect(peak, mood).toBeGreaterThan(0.3);
      expect(peak, mood).toBeLessThanOrEqual(1);
      // Si fuera un único chasquido, casi todo el sonido sería silencio.
      const rms = Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length);
      expect(rms / peak, mood).toBeGreaterThan(0.06);
    }
  });

  it('la misma semilla balbucea igual y otra, distinto', () => {
    const voice = throats[0]!;
    expect(render(voice, 'tranquilo')).toEqual(render(voice, 'tranquilo'));
    expect(render(voice, 'tranquilo', 'b')).not.toEqual(render(voice, 'tranquilo'));
  });
});
