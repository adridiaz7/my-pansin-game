// Tres maneras de integrar los botones del infinito en el mostrador, en reposo y listas. Uso, desde la raíz: node bocetos/columna-fuentes/montar.mjs   (escribe bocetos/columna.html)
import { readFileSync as r, writeFileSync as w } from 'node:fs';
import sharp from 'sharp';
const u = (p) => new URL('../../' + p, import.meta.url), b = (p, m = 'image/webp') => `data:${m};base64,` + r(u(p)).toString('base64');
const I = (n) => b(`bocetos/columna-fuentes/img/infinito_${n}.webp`), V = { vacio: I('ventosin_vacio'), carga: I('ventosin_carga'), lleno: I('ventosin_lleno') }, REL = I('reliquia'), BOC = I('bocata'), VAT = b('bocetos/genio-fuentes/img/vater.webp');
const madera = 'data:image/jpeg;base64,' + (await sharp(r(u('bocetos/genio-fuentes/img/fondo.webp'))).extract({ left: 700, top: 160, width: 300, height: 560 }).jpeg({ quality: 85 }).toBuffer()).toString('base64');
const fila = (img, hay, cls) => `<div class="fila ${cls}">${[0, 1, 2].map((i) => `<img src="${img}" class="${i < hay ? 'hay' : 'no'}">`).join('')}</div>`;
const col = (tipo, listo) => {
  const boc = listo ? 3 : 1, rel = listo ? 2 : 0, cara = listo ? 'lleno' : 'carga';
  return `<div class="col ${tipo} ${listo ? 'listo' : ''}"><div class="v">${tipo === 'b' ? '<i class="base"></i>' : ''}<img class="cara ${cara}" src="${V[cara]}">${fila(BOC, boc, 'boc')}${listo ? '<b class="verbo">¡VÁMONOS!</b>' : ''}</div><div class="r">${fila(REL, rel, 'rel')}${listo ? '<b class="verbo">¡DESATASCA!</b>' : ''}</div><div class="w"><img src="${VAT}"></div></div>`;
};
const OPC = [['a', 'A. Tallados en la madera', 'Huecos excavados en el mostrador. Lo que se puede usar se ilumina y sobresale; lo demás queda hundido.'], ['b', 'B. Botones de máquina', 'Pulsadores gordos de verdad. Cuando están listos se encienden y piden a gritos que los aprietes.'], ['c', 'C. Cosas sobre la mesa', 'Sin marcos: Ventosín, los desatascadores y el váter, apoyados en el mostrador con su sombra.']];
w(u('bocetos/columna.html'), `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Boceto: los botones del mostrador</title><style>
@font-face{font-family:R;src:url(${b('assets/fonts/ranchers.woff2', 'font/woff2')})}
body{margin:0;background:#10152e;color:#f7dcc0;font:17px/1.35 system-ui;display:flex;flex-wrap:wrap;gap:26px;justify-content:center;padding:22px}
section{width:370px}h2{font:28px R;margin:0;color:#e0c060}p{margin:4px 0 12px;min-height:70px}.par{display:flex;gap:14px}.par small{display:block;text-align:center;padding:5px}
.col{position:relative;width:178px;height:560px;background:url(${madera}) center/cover;border-radius:10px;overflow:hidden}.col img{display:block}
.v,.r,.w{position:absolute;left:14px;right:14px;text-align:center}.v{top:12px;height:226px}.r{top:252px;height:128px}.w{bottom:10px}.w img{height:136px;margin:auto}
.cara{position:absolute;left:50%;transform:translateX(-50%);top:14px;width:128px}.cara.lleno{width:150px;top:-6px}
.fila{position:absolute;left:0;right:0;display:flex;justify-content:center;gap:5px}.boc{bottom:12px}.boc img{width:42px}.rel{top:13px;gap:4px}.rel img{width:45px}
.no{filter:brightness(0);opacity:.38}.verbo{position:absolute;left:50%;transform:translateX(-50%) rotate(-3deg);white-space:nowrap;font:25px R;color:#fff6d8;-webkit-text-stroke:7px #1e130f;paint-order:stroke fill}.v .verbo{bottom:50px}.r .verbo{bottom:4px;font-size:22px}
/* A */
.a .v,.a .r{background:linear-gradient(#171d45,#262f69);border-radius:20px;box-shadow:inset 0 9px 12px #080b22,inset 0 0 0 4px #141a3e,0 3px 0 #7c86cf}
.a.listo .v{background:radial-gradient(circle at 50% 40%,#d9ef62,#5c8a1d 75%);box-shadow:0 0 0 5px #e0c060,0 0 26px #d6f04e,0 9px 0 #1e130f}.a.listo .r{background:radial-gradient(circle at 50% 30%,#3aa9b8,#2b2068 80%);box-shadow:0 0 0 4px #e0c060,0 0 18px #59e0ea,0 7px 0 #1e130f}
/* B */
.b .base{position:absolute;left:4px;right:4px;top:96px;height:84px;border-radius:50%;background:#3b3e4a;border:5px solid #1e130f;box-shadow:0 12px 0 #1f2129,0 12px 0 5px #1e130f}.b .base:after{content:'';position:absolute;inset:8px 12px 18px;border-radius:50%;background:#7a2a24;border:4px solid #1e130f}
.b .cara{top:-2px;width:118px}.b .cara.lleno{width:134px;top:-10px}.b .boc{bottom:0}.b.listo .base:after{background:#ff4a35;box-shadow:0 0 26px #ff8a4a}.b .v .verbo{bottom:44px}
.b .r{background:#3b3e4a;border:5px solid #1e130f;border-radius:14px;box-sizing:border-box;box-shadow:0 8px 0 #1f2129}.b .r .rel{top:6px}.b .rel img{width:42px}.b.listo .r{background:#2c7d8c;box-shadow:0 8px 0 #174650,0 0 20px #59e0ea}
/* C */
.c .hay,.c .cara,.c .w img{filter:drop-shadow(5px 8px 0 #10163acc)}.c.listo .rel .hay{filter:drop-shadow(0 0 7px #8ff6ff) drop-shadow(0 0 3px #fff)}.c.listo .cara{filter:drop-shadow(0 0 9px #e9ff6a)}
</style>${OPC.map(([t, n, d]) => `<section><h2>${n}</h2><p>${d}</p><div class="par"><div>${col(t, false)}<small>En reposo</small></div><div>${col(t, true)}<small>Listos</small></div></div></section>`).join('')}</html>`);
