/**
 * Quién dice qué: junta la voz de cada uno (`speech.ts`) con el audio del juego. La presentación pide que
 * alguien diga una frase y aquí se decide si habla o espera su turno.
 */
import type { GameAudio } from './gameAudio';
import { curveAt, type Curve } from './layers';
import { speechSound } from './speech';
import type { Mood, VoiceId } from './voices';

export interface Line {
  readonly who: VoiceId;
  readonly text: string;
  readonly mood: Mood;
}

/** La boca de quien habla ahora mismo. */
export interface Mouth {
  /** De 0 (cerrada) a 1: sigue el volumen de cada sílaba. */
  readonly open: number;
  /** Lo que lleva hablando. */
  readonly ms: number;
}

export interface Talk {
  /** Va calculando su voz: las frases largas tardan más de un segundo. */
  prepare(line: Line): void;
  /** Lo dice ya, callando a quien hablara. */
  say(line: Line): void;
  /** Lo dice solo si no habla nadie; si no, se lo calla. Dice si ha hablado. */
  mutter(line: Line): boolean;
  hush(): void;
  /** `null` si `who` está callado. */
  mouth(who: VoiceId): Mouth | null;
}

/** El volumen de la voz, que es lo que abre la boca, y lo más alto que llega. */
function voiceCurve({ sound }: ReturnType<typeof speechSound>): { curve: Curve; peak: number } {
  const curve = sound.layers.find(({ kind }) => kind === 'throat')?.envelope ?? [[0, 0]];
  return { curve, peak: Math.max(0.01, ...curve.map(([, value]) => value)) };
}

/** A gritos, más deprisa. */
export const pansinLine = (text: string): Line => ({
  who: 'pansin',
  text,
  mood: text.includes('¡') ? 'alterado' : 'tranquilo',
});

/** `nowMs`: el reloj del juego. */
export function createTalk(
  audio: Pick<GameAudio, 'prepareSpeech' | 'say' | 'hush'>,
  nowMs: () => number,
): Talk {
  /** Lo que dura cada frase ya preparada y cómo suena de fuerte. */
  const voices = new Map<string, { lastsMs: number } & ReturnType<typeof voiceCurve>>();
  let speaking: { who: VoiceId; key: string; sinceMs: number | undefined } | undefined;
  let busyUntilMs = -Infinity;
  const keyOf = ({ who, text, mood }: Line) => `${who}/${mood}/${text}`;

  const prepare = (line: Line) => {
    const key = keyOf(line);
    if (voices.has(key)) return;
    const speech = speechSound(line.who, line.text, line.mood);
    voices.set(key, { lastsMs: speech.totalS * 1000, ...voiceCurve(speech) });
    audio.prepareSpeech(key, speech.sound);
  };
  const say = (line: Line) => {
    prepare(line);
    const key = keyOf(line);
    const now: typeof speaking = { who: line.who, key, sinceMs: undefined };
    speaking = now;
    busyUntilMs = nowMs() + voices.get(key)!.lastsMs;
    // Si aún se está calculando, la boca y el turno esperan a que suene de verdad.
    audio.say(key, () => {
      if (speaking !== now) return;
      now.sinceMs = nowMs();
      busyUntilMs = now.sinceMs + voices.get(key)!.lastsMs;
    });
  };
  return {
    prepare,
    say,
    mutter(line) {
      if (nowMs() < busyUntilMs) return false;
      say(line);
      return true;
    },
    hush() {
      speaking = undefined;
      busyUntilMs = -Infinity;
      audio.hush();
    },
    mouth(who) {
      if (speaking?.who !== who || speaking.sinceMs === undefined) return null;
      if (nowMs() >= busyUntilMs) return null;
      const { curve, peak } = voices.get(speaking.key)!;
      const ms = nowMs() - speaking.sinceMs;
      return { open: Math.min(1, curveAt(curve, ms / 1000) / peak), ms };
    },
  };
}
