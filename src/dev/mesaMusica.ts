/**
 * Mesa de música (solo desarrollo): temas candidatos de cada jefe, para escucharlos y elegir. No
 * descarga nada al proyecto: suenan desde la web de su autor.
 */
import type { BossId } from '../core/bosses';

const SOURCE = 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/';
const STORAGE_KEY = 'pansin-mesa-musica';

/** [título en Incompetech, por qué encaja]. El primero es el recomendado. */
const CANDIDATES: Readonly<
  Record<BossId, { name: string; tracks: readonly (readonly [string, string])[] }>
> = {
  alcalde: {
    name: 'El presidente',
    tracks: [
      ['Bumbly March', 'Marcha torpona de tuba, trombones y bombo.'],
      ['Waunobe March', 'Marcha tocada por una banda «semicompetente» de 23 músicos.'],
      ['Hamster March', 'Marcha corta y saltarina, con aire de los años 50.'],
    ],
  },
  bohemio: {
    name: 'El bohemio',
    tracks: [
      ['Vadodora', 'Sitar, tambura y flauta india, con ritmo.'],
      ['Naraina', 'Entre Bollywood y música de discoteca.'],
      ['Jalandhar', 'Sitar con bajo tranquilo y mucha percusión.'],
    ],
  },
  escritor: {
    name: 'El escritor',
    tracks: [
      ['Marty Gots a Plan', 'Pizzicato travieso, de plan que va a salir mal.'],
      ['Spy Glass', 'Jazz de detectives, con vibráfono y saxos.'],
      ['Bass Walker', 'Solo un contrabajo paseando, muy de cine negro.'],
    ],
  },
  gigante: {
    name: 'El gigante y su compañera',
    tracks: [
      ['The Britons', 'Taberna antigua: laúd, flauta y tambor.'],
      ['Minstrel Guild', 'Juglares muy animados, con gaita y violín.'],
      ['Industrious Ferret', 'Laúd y cuerdas, de aldea de gnomos ajetreada.'],
    ],
  },
  pirata: {
    name: 'El pirata',
    tracks: [
      ['One-eyed Maestro', 'NUEVO. Acordeón, violín y metales: baile de esqueletos, torcido.'],
      ['Tango de Manzana', 'NUEVO. Tango con acordeón y violín, intenso y dramático.'],
      ['Southern Gothic', 'NUEVO. Banjos, palmas y coro: oscuro y chulo, de taberna de pantano.'],
      ["Miri's Magic Dance", 'NUEVO. Acordeón y mandolina: danza lenta y oscura.'],
      ['Folk Round', 'NUEVO. Violín, flauta y acordeón: hoguera de noche, misterioso.'],
      ['Duet Musette', 'NUEVO. Solo acordeón y violín, muy lento: el más tristón.'],
      ['Salty Ditty', 'NUEVO. Pirata de ocho bits, alegre y gamberro.'],
      ['Netherworld Shanty', 'Marcha marinera desafinada, con acordeón.'],
      ['Cattails', 'Acordeón y banjo lánguidos: el más desganado.'],
      ['Captain Scurvy', 'Pirata rápido y absurdo, con sintetizadores.'],
    ],
  },
  informatico: {
    name: 'El informático',
    tracks: [
      ['Pixelland', 'Ocho bits mezclados con jazz de Nueva Orleans, rapidísimo.'],
      ['Mega Hyper Ultrastorm', 'Electrónica de videojuego, a toda velocidad.'],
      ['8bit Dungeon Boss', 'Jefe de mazmorra de consola, con swing.'],
    ],
  },
  dormilon: {
    name: 'El dormilón',
    tracks: [
      ['Moonlight Hall', 'Celesta y tuba: empieza dulce y acaba frenético.'],
      ['Enchanted Valley', 'Celesta y vientos, ligero y mágico.'],
      ['Dream Culture', 'Piano acuático y de ensueño.'],
    ],
  },
};

const chosen = readChosen();
const output = document.querySelector<HTMLTextAreaElement>('#seleccion')!;

function readChosen(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

function showChosen(): void {
  output.value = Object.entries(CANDIDATES)
    .map(([id, { name }]) => `${name}: ${chosen[id] ?? '(sin elegir)'}`)
    .join('\n');
}

for (const [id, { name, tracks }] of Object.entries(CANDIDATES)) {
  const section = document.createElement('section');
  const heading = document.createElement('h2');
  heading.textContent = name;
  section.append(heading);
  for (const [title, reason] of [...tracks, ['Ninguno', 'Quiero más candidatos.'] as const]) {
    const row = document.createElement('div');
    row.className = 'tema';
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = id;
    radio.checked = chosen[id] === title;
    radio.addEventListener('change', () => {
      chosen[id] = title;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chosen));
      showChosen();
    });
    const strong = document.createElement('strong');
    strong.textContent = title;
    label.append(radio, ' ', strong, `: ${reason}`);
    row.append(label);
    if (title !== 'Ninguno') {
      const audio = document.createElement('audio');
      audio.controls = true;
      // Sin precarga: abrir la página no pide todos los temas.
      audio.preload = 'none';
      audio.volume = 0.5;
      audio.src = `${SOURCE}${encodeURIComponent(title)}.mp3`;
      row.append(audio);
    }
    section.append(row);
  }
  document.querySelector('#mesa')!.append(section);
}

// Al poner uno se para el anterior.
document.addEventListener(
  'play',
  (event) => {
    for (const audio of document.querySelectorAll('audio')) {
      if (audio !== event.target) audio.pause();
    }
  },
  true,
);
showChosen();
