/** Une las reglas de «Partida de rol» con su dibujo, los gestos del dedo y los sonidos. */
import type * as Phaser from 'phaser';
import { pick } from '../../core/rng';
import { es } from '../../i18n/es';
import type { Point } from '../../ui/coords';
import { INK_TEXT } from '../../ui/day/panelParts';
import { addText } from '../../ui/text';
import { ShowView } from '../shared/ShowView';
import type { ShowStage } from '../shared/show';
import type { BossGame, BossGameContext, BossGameDefinition } from '../types';
import { addDie, addHand, preloadArt } from './art';
import { HOARD } from './encore';
import { createGigante } from './fight';
import { BOLTS, bugAt, DIE, knobAt, pigeonAt, REACH, returned, RUNES } from './layout';
import type { ProofKind } from './logic';
import { TableView } from './view';
import { SHOUT } from '../../ui/fonts';

/** El bot, en fotogramas: entre gesto y gesto, lo que tarda en saltar el intermedio y entre 20 y 20. */
const BOT = { every: 8, skipAfter: 60, catchEvery: 16 };

/** Lo que lleva cada dedo. */
type Grip = 'die' | 'bolt' | 'runes' | 'pigeon';

const near = (a: Point, b: Point, reach: number) => Math.hypot(a.x - b.x, a.y - b.y) <= reach;

function createRoleGame({
  scene,
  depth,
  input,
  bus,
  rng,
  speed,
  playSound,
}: BossGameContext): BossGame {
  const { show, events, table, hoard, fight } = createGigante({ bus, rng, speed });
  const view = new TableView(scene, depth, table);
  const texts = es.boss.gigante;
  const { intermission, encore } = texts;
  const showView = new ShowView(
    scene,
    depth + 5,
    'gigante',
    {
      gag: intermission.gag,
      lines: intermission.lines,
      next: intermission.next,
      skip: intermission.skip,
      encore: encore.shout,
      prize: encore.prize,
      counter: encore.counter,
      full: encore.full,
    },
    show,
    pushCard(scene),
  );
  let stage: ShowStage = 'fight';
  let waited = 0;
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

  events.on('rolled', ({ face }) => {
    view.rolled(face);
    playSound(face === 20 ? 'listo' : face === 1 ? 'derrumbe' : 'plop');
  });
  events.on('struck', ({ kind, good }) => {
    view.struck(struckAt, good);
    playSound(good ? HIT_SOUND[kind] : 'error');
  });
  events.on('proofDone', ({ success }) => {
    // Se suelta lo que fuera de la prueba; la paloma sigue en la mano.
    if (grip && grip.what !== 'pigeon') letGo();
    view.done(success);
    playSound(success ? 'encajar' : 'chof');
  });
  events.on('pigeonWarned', () => {
    view.pigeonWarned();
    playSound('zureo');
  });
  events.on('pigeonThrown', () => playSound('aire'));
  events.on('pigeonReturned', () => playSound('plaf'));
  events.on('pigeonArrived', () => {
    if (grip?.what === 'pigeon') letGo();
    view.ripped();
    playSound('picotazo');
  });
  events.on('finaleStarted', () => {
    letGo();
    playSound('agitar');
  });
  events.on('pushed', ({ face }) => {
    view.poke();
    if (face === 20) view.won();
    playSound(face === 20 ? 'listo' : 'saltar');
  });
  events.on('stopped', () => {
    view.stopped();
    playSound('portazo');
  });
  events.on('bossEnded', letGo);

  const down = (at: Point, pointerId: number) => {
    if (table.phase === 'finale') {
      if (near(at, DIE, REACH.finale)) table.push();
      return;
    }
    // La paloma va primero: es lo que corre prisa.
    const flight = table.pigeon?.flight;
    if (flight != null && near(at, pigeonAt(flight), REACH.pigeon) && table.grabPigeon()) {
      grip = { pointerId, what: 'pigeon', from: at };
      view.holdPigeon(at);
      return;
    }
    if (table.step === 'ready') {
      if (near(at, DIE, REACH.die)) {
        grip = { pointerId, what: 'die', from: at };
        view.holdDie(at);
      }
      return;
    }
    const { proof } = table;
    if (table.step !== 'proof' || !proof) return;
    struckAt = at;
    if (proof.kind === 'attack') {
      if (near(at, bugAt(proof.elapsedMs, proof.id), REACH.bug)) table.hit();
    } else if (proof.kind === 'fumble') table.hit();
    else if (proof.kind === 'open') {
      if (near(at, knobAt(proof.progress, 0), REACH.knob))
        grip = { pointerId, what: 'bolt', from: at };
    } else if (proof.kind === 'spell') {
      const rune = proof.slots.findIndex((slot) => near(at, RUNES[slot]!, REACH.rune));
      grip = { pointerId, what: 'runes', from: at };
      if (rune >= 0) table.touchRune(rune);
    }
  };

  const move = (at: Point) => {
    const { proof } = table;
    if (grip!.what === 'die') view.holdDie(at);
    else if (grip!.what === 'pigeon') view.holdPigeon(at);
    else if (grip!.what === 'bolt') {
      const amount = (at.x - grip!.from.x) / BOLTS.travel;
      view.dragBolt(amount);
      struckAt = knobAt(proof?.progress ?? 0, 1);
      // Al abrirse uno hay que soltar y coger el siguiente.
      if (table.pull(amount)) grip = undefined;
    } else if (proof?.kind === 'spell') {
      // Arrastrando solo cuenta la que toca: pasar por encima de otra no penaliza.
      const slot = proof.slots[proof.progress];
      if (slot !== undefined && near(at, RUNES[slot]!, REACH.rune)) {
        struckAt = RUNES[slot]!;
        table.touchRune(proof.progress);
      }
    }
  };

  const catchDie = (x: number, y: number) => {
    if (show.stage !== 'encore') return;
    const hit = hoard.tap(x, y);
    if (!hit) return;
    if (hit === 'bah') {
      view.grabbed({ x, y }, encore.bah, false);
      playSound('chof');
      return;
    }
    const before = show.extra;
    show.earn(HOARD.coins);
    const added = show.extra - before;
    view.grabbed({ x, y }, added > 0 ? encore.catch(added) : encore.enough, true);
    playSound('moneda_coger');
  };

  /** Lo que suena y se dice al empezar cada etapa. */
  const enter = (now: ShowStage) => {
    stage = now;
    letGo();
    if (now === 'intermission') {
      showView.say(pick(rng, intermission.lines));
      playSound('portazo');
    } else if (now === 'announce') {
      playSound('racha');
    } else if (now === 'done' && show.extra > 0) {
      playSound('caja');
    }
  };

  const offs = [
    input.on('pointerDown', ({ x, y, pointerId }) => {
      if (!playing) return;
      // En el intermedio el toque salta; en el bis caza.
      if (show.tap()) catchDie(x, y);
      else if (!grip) down({ x, y }, pointerId);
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
        table.dropPigeon(back);
      } else if (what === 'die' && counts && table.roll()) {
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
      if (show.stage !== stage) enter(show.stage);
      // Con la pelea parada o en el bis, la mesa no manda nada.
      view.update(dtMs, playing && stage === 'fight');
      view.drawHoard(stage === 'encore' ? hoard.dice : null, dtMs);
      showView.update(dtMs, fight.leftMs);
    },
    paymentAt: { x: 790, y: 360 },
    playToWin(bot) {
      frame++;
      if (show.stage === 'fight' && frame % BOT.every > 0) return;
      const drag = (from: Point, to: Point) => {
        bot.pointerDown({ ...from, pointerId: 1 });
        bot.pointerMove({ ...to, pointerId: 1 });
        bot.pointerUp({ ...to, pointerId: 1 });
      };
      const tap = (at: Point) => drag(at, at);
      const { pigeon, proof, finale, step } = table;
      if (show.stage === 'intermission') {
        if (++waited % BOT.skipAfter === 0) tap(DIE);
      } else if (show.stage === 'encore') {
        const die = hoard.dice.find(({ face }) => face === 20);
        if (die && frame % BOT.catchEvery === 0) tap(die);
      } else if (show.stage !== 'fight') {
        return;
      } else if (finale) {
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

/** Lo que toca ahora, en un dibujo: el dedo de ella empujando el dado hasta el 20. */
function pushCard(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const die = addDie(scene, 'gold', 36).setPosition(24, 0);
  const hand = addHand(scene).setPosition(-12, 10).setScale(0.34).setRotation(-0.12);
  const number = addText(scene, 24, 0, '20', {
    ...SHOUT,
    fontSize: '24px',
    color: '#e0c060',
  })
    .setStroke(INK_TEXT, 6)
    .setOrigin(0.5);
  return scene.add.container(0, 0, [die, number, hand]);
}

export const bossGame: BossGameDefinition = {
  rules: es.boss.gigante.rules,
  preload: preloadArt,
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
    'racha',
    'caja',
    'moneda_coger',
    'saltar',
    'zureo',
  ],
  create: createRoleGame,
};
