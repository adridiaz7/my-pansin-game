// Mesa de música del duelo a barrazos: el boceto jugable con temas candidatos, para elegir jugando.
// Uso, desde la raíz: node bocetos/duelo-fuentes/mesa-musica.mjs   (lee bocetos/duelo.html y escribe bocetos/duelo-mesa-musica.html)
// Los temas, de Kevin MacLeod (incompetech.com), CC BY 4.0, suenan desde duelo-fuentes/musica/: desde su web tardaban demasiado.
import { readFileSync as r, writeFileSync as w } from 'node:fs';
const u = (p) => new URL('../' + p, import.meta.url);
const FIN = '</script></html>';
const h = r(u('duelo.html'), 'utf8');
if (!h.endsWith(FIN)) throw Error('duelo.html no acaba como se esperaba');

/** Esto se ejecuta en la página, después del duelo: usa su estado (`S`) y sus controles. */
function mesa() {
  // desde: segundo por el que entra. db: su volumen medio ahí, medido, para que todos suenen parecido.
  const TEMAS = [
    { n: 'Final Count', desde: 45, db: -12, d: 'Mi favorito. Coro, órgano y orquesta sobre la marcha fúnebre de Chopin: solemnísimo.' },
    { n: 'Final Battle of the Dark Wizards', desde: 65, db: -12, d: 'Coro, trompas y trompetas: la batalla final de una saga.' },
    { n: 'Volatile Reaction', desde: 0, db: -9, d: 'Metales y percusión, agresivo. Crece a los 30 s, cerca del choque.' },
    { n: 'Five Armies', desde: 95, db: -10, d: 'Gran orquesta que crece hasta un final de metales.' },
    { n: 'Clash Defiant', desde: 0, db: -11, d: 'Coro, cuerno de guerra y percusión. Batalla sin descanso.' },
    { n: 'Death and Axes', desde: 0, db: -12, d: 'Orquesta entera y muy rápida: el más frenético.' },
  ];
  const CARPETA = 'duelo-fuentes/musica/', CLAVE = 'pansin-duelo-musica';
  let E = {}; try { E = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { /* sin guardado */ }
  E.i ??= 0; E.vol ??= 0.5; E.desde ??= {}; E.fases ??= true;
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(E)); } catch { /* sin guardado */ } };
  const desde = () => E.desde[E.i] ?? TEMAS[E.i].desde, q = (s) => document.querySelector(s);
  const el = document.createElement('aside'); el.id = 'mu';
  el.innerHTML = '<h1>Música del duelo</h1><p>Al elegir un tema, el duelo empieza de nuevo. Son de Kevin MacLeod, como los demás del juego.</p>' +
    TEMAS.map((t, i) => `<label><input type="radio" name="tema" value="${i}"> ${t.n}<small>${t.d}</small></label>`).join('') +
    '<p id="av"></p><div>Empieza en <input type="number" id="de" min="0" step="1"> s</div><div>Volumen <input type="range" id="vo" min="0" max="1" step=".02"></div>' +
    '<label><input type="checkbox" id="fa"> La música sigue la pelea<small>Entra al encenderse el porro, baja un poco cuando te quita la barra, sube en el choque y se corta al vencerlo.</small></label>' +
    '<button id="co">Copiar mi selección</button> <span id="ok"></span>';
  document.body.append(el);
  let a = null, partida = null, sonando = false, nivelMusica = 0, antesMs = performance.now();
  const carga = () => {
    // Sin soltar el anterior, su descarga sigue ocupando una conexión y el nuevo puede no llegar a cargar.
    if (a) { const viejo = a; a = null; viejo.pause(); viejo.removeAttribute('src'); viejo.load(); }
    sonando = false; const yo = (a = new Audio()); yo.preload = 'auto'; yo.preservesPitch = false; yo.src = CARPETA + encodeURIComponent(TEMAS[E.i].n + '.mp3');
    const di = (s) => () => { if (a === yo) q('#av').textContent = s; };
    di('Cargando…')(); yo.onerror = di('No se ha podido cargar'); yo.onwaiting = di('Cargando…'); yo.oncanplay = yo.onplaying = di('');
    yo.addEventListener('loadedmetadata', () => { yo.currentTime = desde(); }, { once: true });
  };
  const refresca = () => { for (const x of el.querySelectorAll('[name=tema]')) x.checked = +x.value === E.i; q('#de').value = desde(); q('#vo').value = E.vol; q('#fa').checked = E.fases; };
  const otra = () => { if (!encendido) enciende(); empieza(); };
  for (const x of el.querySelectorAll('[name=tema]')) x.onchange = () => { E.i = +x.value; guarda(); refresca(); carga(); otra(); };
  q('#de').onchange = (e) => { E.desde[E.i] = Math.max(0, +e.target.value || 0); guarda(); otra(); };
  q('#vo').oninput = (e) => { E.vol = +e.target.value; guarda(); };
  q('#fa').onchange = (e) => { E.fases = e.target.checked; guarda(); };
  q('#co').onclick = async () => { const x = `Música del duelo: ${TEMAS[E.i].n}, desde el segundo ${desde()}, volumen ${E.vol}, ${E.fases ? 'siguiendo la pelea' : 'sin seguir la pelea'}`; try { await navigator.clipboard.writeText(x); q('#ok').textContent = 'Copiada'; } catch { q('#ok').textContent = x; } };
  /** [volumen, velocidad, segundos que tarda en llegar] de la música en cada fase. */
  const quiere = () => {
    if (S.fase === 'entra') return S.t > ENTRA.rojo ? [1, 1, 0.05] : [0, 1, 0.05];
    if (S.fase === 'gana') return [0, 1, 0.04];
    if (S.fase === 'pierde') return [0, 0.5, 0.5];
    if (!E.fases) return [1, 1, 0.1];
    return S.fase === 'roba' ? [0.65, 0.88, 0.35] : S.fase === 'choque' ? [1.35, 1, 0.3] : [1, 1, 0.06];
  };
  function sigue(ahora) {
    const dt = Math.min(0.1, (ahora - antesMs) / 1000); antesMs = ahora;
    if (encendido && a) {
      if (partida !== S) { partida = S; sonando = false; nivelMusica = 0; a.pause(); }
      const [vol, vel, tarda] = quiere(), t = TEMAS[E.i], u = 1 - Math.exp(-dt / tarda);
      if (!sonando && vol > 0 && a.readyState) { sonando = true; a.playbackRate = 1; a.currentTime = desde(); }
      nivelMusica += (vol - nivelMusica) * u;
      if (sonando) {
        a.muted = mudo; a.volume = cl(nivelMusica * E.vol * 10 ** ((-12 - t.db) / 20)); a.playbackRate += (vel - a.playbackRate) * u;
        if (vol === 0 && nivelMusica < 0.01) { if (!a.paused) a.pause(); } else if (a.paused) a.play().catch(() => {});
      }
    }
    requestAnimationFrame(sigue);
  }
  window.musica = () => ({ tema: TEMAS[E.i].n, suena: !!a && !a.paused, t: a?.currentTime, vol: a?.volume, vel: a?.playbackRate, error: a?.error?.message ?? null });
  refresca(); carga(); requestAnimationFrame(sigue);
}

const estilo = `<style>body{padding-right:380px}canvas{width:min(calc(100vw - 380px),calc((100vh - 130px)*16/9))}
#mu{position:fixed;top:0;right:0;bottom:0;width:380px;box-sizing:border-box;padding:14px 18px;overflow:auto;background:#1a1210;color:#f0dcc0;font:16px/1.35 system-ui}
#mu h1{font:28px R;margin:0;color:#f6c667}#mu p{margin:6px 0 10px;color:#c9b094}#mu #av{min-height:1.35em;color:#ff9b7a}
#mu label{display:block;padding:7px 8px;border-radius:8px;cursor:pointer}#mu label:hover{background:#2c1e18}#mu label:has(:checked){background:#3a271d}
#mu small{display:block;margin-left:24px;color:#b89c80}#mu div{margin:8px}#mu input[type=number]{width:64px;font:inherit}#mu button{margin-top:10px}</style>`;
w(u('duelo-mesa-musica.html'), h.slice(0, -FIN.length) + '</script>' + estilo + `<script>(${mesa})();` + FIN);
