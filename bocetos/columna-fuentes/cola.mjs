// Tres maneras de avisar en la cola de quién pide bocata y quién lleva un desatascador. Uso, desde la raíz: node bocetos/columna-fuentes/cola.mjs   (escribe bocetos/cola.html)
import { readFileSync as r, writeFileSync as w } from 'node:fs';
const u = (p) => new URL('../../' + p, import.meta.url), b = (p, m = 'image/webp') => `data:${m};base64,` + r(u(p)).toString('base64');
const cielo = b('assets/backgrounds/infinito_espacio.webp'), BOC = b('bocetos/columna-fuentes/img/infinito_bocata.webp'), REL = b('bocetos/columna-fuentes/img/infinito_reliquia.webp'), SOL = b('bocetos/tropa-fuentes/img/soldado.webp'), CAFE = b('assets/sprites/producto_cafe.webp');
const cli = (n) => b(`assets/sprites/${n}_tranquilo.webp`);
const globo = (d, fill, borde, cola) => `<svg viewBox="-70 -60 140 130"><path d="${cola}" fill="${fill}" stroke="${borde}" stroke-width="9" stroke-linejoin="round"/><path d="${d}" fill="${fill}" stroke="${borde}" stroke-width="7" stroke-linejoin="round"/><path d="${cola}" fill="${fill}"/></svg>`;
const K = '#1e130f', NUBE = 'M-40 30 C-66 30 -68 2 -48 -6 C-56 -34 -24 -46 -10 -32 C2 -54 38 -48 38 -24 C64 -24 66 10 46 16 C48 38 18 44 6 32 C-8 46 -32 44 -40 30 Z', GEMA = 'M-30 -46 L30 -46 L60 -8 L34 40 L-34 40 L-60 -8 Z', CAJA = 'M-50 -42 H50 Q62 -42 62 -30 V24 Q62 36 50 36 H-50 Q-62 36 -62 24 V-30 Q-62 -42 -50 -42 Z', COLA = 'M4 30 L40 62 L30 22 Z';
const av = (svg, img, t, cls = '') => `<div class="av ${cls}">${svg}<img src="${img}" style="width:${t}%"></div>`;
const fila = (tipo) => {
  const boc = tipo === 'a' ? av(globo(NUBE, '#b7dc4a', K, COLA), BOC, 62, 'gas') : tipo === 'b' ? av(globo(CAJA, '#f7dcc0', K, COLA), BOC, 66, 'oro') : `<img class="alza" src="${BOC}">`;
  const rel = tipo === 'a' ? '<img class="mano" src="' + REL + '">' : tipo === 'b' ? av(globo(CAJA, '#f7dcc0', K, COLA), REL, 42, 'oro') : `<img class="alza rel" src="${REL}">`;
  const gente = [['abuela'], ['monja', boc], ['soldado', rel], ['hamster']];
  return `<div class="tienda"><div class="pide">${av(globo(CAJA, '#f7dcc0', K, 'M-50 10 L-88 26 L-50 -10 Z'), CAFE, 62)}</div>${gente.map(([n, extra = ''], i) => `<div class="c" style="left:${[70, 400, 610, 830][i]}px">${n === 'soldado' ? `<div class="sol"><img src="${SOL}"></div>` : `<img class="cl" src="${cli(n)}">`}${extra}</div>`).join('')}<i></i></div>`;
};
const OPC = [['a', 'A. Cada cosa, con su forma', 'El bocata va en una nube de gas verde, del color de Ventosín. El soldado no necesita bocadillo: lleva el desatascador brillando en la mano.'], ['b', 'B. El bocadillo de siempre, más grande y con borde dorado', 'Los dos avisos tienen la misma forma y el dorado dice «esto es importante».'], ['c', 'C. Sin bocadillo', 'El objeto flota y brilla encima de la cabeza de cada uno.']];
w(u('bocetos/cola.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Boceto: los avisos de la cola</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;color:#f7dcc0;font:17px/1.35 system-ui;padding:16px}section{width:1060px;margin:0 auto 14px}h2{font:26px R;margin:0;color:#e0c060}p{margin:2px 0 8px}
.tienda{position:relative;height:190px;overflow:hidden;border-radius:10px;background:url(${cielo}) -300px 0/auto 190px}.tienda i{position:absolute;left:0;right:0;bottom:0;height:16px;background:#6b73a0;border-top:5px solid #1e130f}
.c{position:absolute;bottom:14px;width:176px;height:170px}.cl{position:absolute;bottom:0;width:176px}.sol{position:absolute;bottom:0;left:0;width:176px;height:112px;overflow:hidden}.sol img{width:176px}.sol{height:118px}
.av{position:absolute;left:-62px;top:-4px;width:104px}.av svg{display:block;width:100%}.av img{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%)}.pide{position:absolute;left:300px;top:22px}.pide .av{width:130px;left:-50px;top:0}
.gas{animation:m 1.2s infinite alternate ease-in-out}.oro svg{filter:drop-shadow(0 0 0 #e0c060) drop-shadow(0 0 5px #ffd95a) drop-shadow(0 0 3px #ffd95a)}
.mano{position:absolute;right:-22px;top:22px;width:58px;transform:rotate(172deg);filter:drop-shadow(0 0 8px #8ff6ff) drop-shadow(0 0 3px #fff)}.alza{position:absolute;left:50px;top:-12px;width:76px;filter:drop-shadow(0 0 8px #fff3a0) drop-shadow(0 0 3px #fff)}.alza.rel{width:48px;left:66px;top:-14px;filter:drop-shadow(0 0 8px #8ff6ff) drop-shadow(0 0 3px #fff)}
@keyframes m{to{transform:scale(1.05) rotate(2deg)}}</style>${OPC.map(([t, n, d]) => `<section><h2>${n}</h2><p>${d}</p>${fila(t)}</section>`).join('')}</html>`);
