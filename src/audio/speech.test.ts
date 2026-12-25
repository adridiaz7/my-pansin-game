import { describe, expect, it } from 'vitest';
import { BOSS_UI } from '../config';
import { BOSS_IDS } from '../core/bosses';
import { es } from '../i18n/es';
import { speechSound } from './speech';
import { SPEECH_STYLES } from './speechStyles';
import { speakText } from './textVoice';

describe('las frases de los jefes', () => {
  it.each(BOSS_IDS)('%s termina su despedida antes de que caiga la persiana', (id) => {
    const { won, lost } = es.boss.cast[id];
    expect(speechSound(id, won, 'tranquilo').totalS * 1000).toBeLessThan(BOSS_UI.outro.talkMs);
    expect(speechSound(id, lost, 'enfadado').totalS * 1000).toBeLessThan(BOSS_UI.outro.talkMs);
  });

  it('usa los retoques del autor: el presidente va más deprisa y el pirata más grave', () => {
    const { enter } = es.boss.cast.alcalde;
    const plain = speakText(SPEECH_STYLES.alcalde, 'A', enter, 'tranquilo');
    expect(speechSound('alcalde', enter, 'tranquilo').totalS).toBeCloseTo(plain.totalS / 1.4);
    expect(speechSound('pirata', 'Hola', 'tranquilo').hz).toBeCloseTo(100);
  });
});
