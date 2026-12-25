/** Une las reglas de «Partida de rol» con su dibujo, los gestos del dedo y los sonidos. */
import type { BossEvents } from '../../core/boss';
import type { EventBus } from '../../core/events';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import type { BossGame, BossGameContext, BossGameDefinition } from '../types';
import { BOLTS, bugAt, DIE, knobAt, pigeonAt, REACH, returned, RUNES } from './layout';
import { createTable, type ProofKind, type TableEvents } from './logic';
import { TableView } from './view';

/** Los fotogramas que deja el bot entre gesto y gesto. */
const BOT_FRAMES = 8;

/** Lo que lleva cada dedo. */
type Grip = 'die' | 'bolt' | 'runes' | 'pigeon';

const near = (a: Point, b: Point, reach: number) => Math.hypot(a.x - b.x, a.y - b.y) <= reach;

function createRoleGame({
  scene,
  depth,
  input,
  bus: shared,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  // El mismo bus, con los avisos que solo entiende este juego.
  const bus = shared as EventBus<BossEvents & TableEvents>;
  const fight = createTable({ bus, rng, speed });
  const view = new TableView(scene, depth, fight);
  let playing = false;
  let grip: { pointerId: number; what: Grip; from: Point } | undefined;
  let frame = 0;
  /** Dónde se ha dado el último golpe: ahí saltan las chispas. */
  let struckAt: Point = DIE;

  const letGo = () => {
    grip = undefined;
    view.holdDie(undefined);
    view.holdPigeon(undefined);
    view.dragBolt(0);
  };

  const HIT_SOUND: Record<ProofKind, string> = {
    attack: 'plaf',
    open: 'pestillo',
    spell: 'encontrar',
    fumble: 'empujon',
    crit: 'listo',
  };

  bus.on('rolled', ({ face }) => {
    view.rolled(face);
    playSound(face === 20 ? 'listo' : face === 1 ? 'derrumbe' : 'plop');
  });
  bus.on('struck', ({ kind, good }) => {
    view.struck(struckAt, good);
    playSound(good ? HIT_SOUND[kind] : 'error');
  });
  bus.on('proofDone', ({ success }) => {
    // Se suelta lo que fuera de la prueba; la paloma sigue en la mano.
    if (grip && grip.what !== 'pigeon') letGo();
    view.done(success);
    playSound(success ? 'encajar' : 'chof');
  });
  bus.on('pigeonWarned', () => {
    view.pigeonWarned();
    playSound('zureo');
  });
  bus.on('pigeonThrown', () => playSound('aire'));
  bus.on('pigeonReturned', () => playSound('plaf'));
  bus.on('pigeonArrived', () => {
    if (grip?.what === 'pigeon') letGo();
    view.ripped();
    playSound('picotazo');
  });
  bus.on('finaleStarted', () => {
    letGo();
    playSound('agitar');
  });
  bus.on('pushed', ({ face }) => {
    view.poke();
    if (face === 20) view.won();
    playSound(face === 20 ? 'listo' : 'saltar');
  });
  bus.on('stopped', () => {
    view.stopped();
    playSound('portazo');
  });
  bus.on('bossEnded', letGo);

  const down = (at: Point, pointerId: number) => {
    if (fight.phase === 'finale') {
      if (near(at, DIE, REACH.finale)) fight.push();
      return;
    }
    // La paloma va primero: es lo que corre prisa.
    const flight = fight.pigeon?.flight;
    if (flight != null && near(at, pigeonAt(flight), REACH.pigeon) && fight.grabPigeon()) {
      grip = { pointerId, what: 'pigeon', from: at };
      view.holdPigeon(at);
      return;
    }
    if (fight.step === 'ready') {
      if (near(at, DIE, REACH.die)) {
        grip = { pointerId, what: 'die', from: at };
        view.holdDie(at);
      }
      return;
    }
    const { proof } = fight;
    if (fight.step !== 'proof' || !proof) return;
    struckAt = at;
    if (proof.kind === 'attack') {
      if (near(at, bugAt(proof.elapsedMs, proof.id), REACH.bug)) fight.hit();
    } else if (proof.kind === 'fumble') fight.hit();
    else if (proof.kind === 'open') {
      if (near(at, knobAt(proof.progress, 0), REACH.knob))
        grip = { pointerId, what: 'bolt', from: at };
    } else if (proof.kind === 'spell') {
      const rune = proof.slots.findIndex((slot) => near(at, RUNES[slot]!, REACH.rune));
      grip = { pointerId, what: 'runes', from: at };
      if (rune >= 0) fight.touchRune(rune);
    }
  };

  const move = (at: Point) => {
    const { proof } = fight;
    if (grip!.what === 'die') view.holdDie(at);
    else if (grip!.what === 'pigeon') view.holdPigeon(at);
    else if (grip!.what === 'bolt') {
      const amount = (at.x - grip!.from.x) / BOLTS.travel;
      view.dragBolt(amount);
      struckAt = knobAt(proof?.progress ?? 0, 1);
      // Al abrirse uno hay que soltar y coger el siguiente.
      if (fight.pull(amount)) grip = undefined;
    } else if (proof?.kind === 'spell') {
      // Arrastrando solo cuenta la que toca: pasar por encima de otra no penaliza.
      const slot = proof.slots[proof.progress];
      if (slot !== undefined && near(at, RUNES[slot]!, REACH.rune)) {
        struckAt = RUNES[slot]!;
        fight.touchRune(proof.progress);
      }
    }
  };

  const offs = [
    input.on('pointerDown', ({ x, y, pointerId }) => {
      if (playing && !grip) down({ x, y }, pointerId);
    }),
    input.on('pointerMove', ({ x, y, pointerId }) => {
      if (playing && grip?.pointerId === pointerId) move({ x, y });
    }),
    input.on('pointerUp', ({ x, y, pointerId, cancelled }) => {
      if (grip?.pointerId !== pointerId) return;
      const { what, from } = grip;
      const at = { x, y };
      const counts = playing && !cancelled;
      if (what === 'pigeon') {
        const back = counts && returned(from, at);
        if (back) view.sendBack(at);
        fight.dropPigeon(back);
      } else if (what === 'die' && counts && fight.roll()) {
        view.thrown({ x: x - from.x, y: y - from.y });
        playSound('agitar');
      }
      letGo();
    }),
  ];

  return {
    fight,
    setVisible: (visible) => view.setVisible(visible),
    tick(dtMs, isPlaying) {
      playing = isPlaying;
      if (playing) fight.advance(dtMs);
      view.update(dtMs, playing);
    },
    paymentAt: { x: 790, y: 360 },
    playToWin(bot) {
      if (frame++ % BOT_FRAMES > 0) return;
      const drag = (from: Point, to: Point) => {
        bot.pointerDown({ ...from, pointerId: 1 });
        bot.pointerMove({ ...to, pointerId: 1 });
        bot.pointerUp({ ...to, pointerId: 1 });
      };
      const tap = (at: Point) => drag(at, at);
      const { pigeon, proof, finale, step } = fight;
      if (finale) {
        if (finale.state === 'teeter') tap(DIE);
      } else if (pigeon?.flight != null) {
        const at = pigeonAt(pigeon.flight);
        drag(at, { x: at.x - 120, y: at.y });
      } else if (step === 'ready') tap(DIE);
      else if (step === 'proof' && proof) {
        if (proof.kind === 'attack') tap(bugAt(proof.elapsedMs, proof.id));
        else if (proof.kind === 'fumble') tap(DIE);
        else if (proof.kind === 'open') {
          const knob = knobAt(proof.progress, 0);
          drag(knob, { x: knob.x + BOLTS.travel, y: knob.y });
        } else if (proof.kind === 'spell') tap(RUNES[proof.slots[proof.progress]!]!);
      }
    },
    destroy() {
      for (const off of offs) off();
    },
  };
}

export const bossGame: BossGameDefinition = {
  rules: es.boss.gigante.rules,
  sounds: [
    'agitar',
    'aire',
    'chof',
    'derrumbe',
    'empujon',
    'encajar',
    'encontrar',
    'error',
    'listo',
    'pestillo',
    'picotazo',
    'plaf',
    'plop',
    'portazo',
    'saltar',
    'zureo',
  ],
  create: createRoleGame,
};
