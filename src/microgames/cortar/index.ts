import { es } from '../../i18n/es';
import type { MicrogameDefinition, MicrogameResult } from '../types';
import { createLoaf, VARIANTS, type Point } from './logic';
import { LoafView, preloadLoaf } from './view';

/** El bot no empieza un corte si el pan va a saltar antes de acabarlo. */
const BOT_CUT_MS = 200;
const BOT_STEPS = 7;

/** Une la lógica y la vista de "¡Corta!" y cumple el contrato. */
export const cortar: MicrogameDefinition = {
  kind: 'step',
  id: 'cortar',
  ...es.microgames.cortar,
  usesActionButton: false,
  needsFullWidth: true,
  variants: VARIANTS.length,
  sounds: ['corte', 'error'],
  products: ['pan_rebanadas', 'bocata'],
  baseDurationMs: 4000,

  preload: preloadLoaf,

  create({ scene, difficulty, variant, durationMs, rng, input, area, playSound }) {
    const { width, height } = area;
    const loaf = createLoaf({ difficulty, variant, durationMs, rng, width, height });
    const view = new LoafView(scene, area, loaf, VARIANTS[variant]!.hops);
    view.draw(loaf, 0);

    let resolve!: (result: MicrogameResult) => void;
    const result = new Promise<MicrogameResult>((done) => (resolve = done));
    let timeMs = 0;
    let started = false;
    let ended = false;
    let cuts = 0;
    let mistakes = 0;

    const local = ({ x, y }: Point): Point => ({ x: x - area.x, y: y - area.y });
    const refresh = () => {
      if (ended) return;
      const cut = loaf.marks.filter((mark) => mark.cut).length;
      if (cut > cuts) playSound('corte');
      if (loaf.mistakes > mistakes) playSound('error');
      cuts = cut;
      mistakes = loaf.mistakes;
      if (!loaf.result) return view.draw(loaf, timeMs);
      ended = true;
      view.finish(loaf, loaf.result.success);
      resolve(loaf.result);
    };

    const offs = [
      input.on('pointerDown', (data) => {
        if (!started || ended || loaf.activePointer !== undefined) return;
        loaf.press(data.pointerId, local(data));
        view.pointAt(local(data), timeMs);
        refresh();
      }),
      input.on('pointerMove', (data) => {
        if (ended || loaf.activePointer !== data.pointerId) return;
        loaf.drag(data.pointerId, local(data));
        view.pointAt(local(data), timeMs);
        refresh();
      }),
      input.on('pointerUp', (data) => {
        if (ended || loaf.activePointer !== data.pointerId) return;
        loaf.release(data.pointerId, local(data), data.cancelled);
        view.pointAt(undefined, timeMs);
        refresh();
      }),
    ];

    /** Corte que el bot está haciendo: qué marca y por qué paso va. */
    let botCut: { mark: number; step: number } | undefined;

    return {
      start() {
        started = true;
      },
      update(dtMs) {
        timeMs += dtMs;
        loaf.update(dtMs);
        refresh();
      },
      result,
      destroy() {
        for (const off of offs) off();
        view.destroy();
      },
      testHooks: {
        // El bot recorre cada marca con el dedo, un punto por fotograma.
        playToWin(bot) {
          if (!botCut) {
            if (loaf.msToHop < BOT_CUT_MS) return;
            botCut = { mark: loaf.marks.findIndex((mark) => !mark.cut), step: 0 };
          }
          const { from, to } = loaf.marks[botCut.mark]!;
          const t = -0.04 + 1.08 * (botCut.step / BOT_STEPS);
          const position = {
            x: area.x + from.x + (to.x - from.x) * t,
            y: area.y + from.y + (to.y - from.y) * t,
            pointerId: 1,
          };
          if (botCut.step === 0) bot.pointerDown(position);
          else if (botCut.step < BOT_STEPS) bot.pointerMove(position);
          else bot.pointerUp(position);
          botCut = botCut.step < BOT_STEPS ? { ...botCut, step: botCut.step + 1 } : undefined;
        },
      },
    };
  },
};
