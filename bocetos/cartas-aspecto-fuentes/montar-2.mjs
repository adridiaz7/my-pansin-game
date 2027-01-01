// Segunda tanda del aspecto de las cartas, con el humor de Pansin.
// Uso, desde la raíz: node bocetos/cartas-aspecto-fuentes/montar-2.mjs   (escribe bocetos/cartas-aspecto-2.html)
// Las ilustraciones son las provisionales del juego: aquí se elige el marco. No tiene sonido.
import { readFileSync, writeFileSync } from 'node:fs';
const u = (p, m = 'image/webp') =>
  `data:${m};base64,` + readFileSync(new URL('../../' + p, import.meta.url)).toString('base64');

const CARTAS = [
  {
    id: 'mano', p: 'calma', n: 'Mano sin lavar',
    t: 'Cada vez que sirves a alguien, algo consuela al más desesperado. No preguntes dónde ha estado.',
    papel: 'Usada por las dos caras',
    botica: ['Mansín Forte', 'Uso tópico. Muy tópico.', 'Puede dejar olor.'],
    sanidad: ['Tolerado', 'Cinco dedos. Ninguno limpio.'],
    santo: ['Santa Mano sin Lavar', 'Patrona de los desesperados'],
  },
  {
    id: 'estornudo', p: 'dinero', n: 'Estornudo de oro',
    t: 'Si sirves a alguien que está rojo, estornuda el doble de monedas.',
    papel: 'También sirve de pañuelo',
    botica: ['Mocodín Oro', 'Vía nasal. Apártese.', 'Puede pringar el cambio.'],
    sanidad: ['Sobornado', 'El inspector se guardó la muestra.'],
    santo: ['San Moco Dorado', 'Patrón de las propinas'],
  },
  {
    id: 'calcetin', p: 'chapuza', n: 'Calcetín en la cabeza',
    t: 'El primer fallo de cada pedido no cuenta. El cliente no lo ha visto. Lo ha olido.',
    papel: 'Se acabó el papel. Era esto.',
    botica: ['Calcetinol', 'Vía ocular. Un pie por toma.', 'No lavar entre tomas.'],
    sanidad: ['Clausurado', 'El calcetín opuso resistencia.'],
    santo: ['San Calcetín Ciego', 'Patrón de los que no miran'],
  },
  {
    id: 'salpicadura', p: 'calma', n: 'Salpicadura', fuerte: 1,
    t: 'Cuando alguien cae al váter, salpica. Durante 5 segundos nadie se atreve ni a respirar.',
    papel: 'Ni con triple capa',
    botica: ['Plofazepam 5 s', 'Vía rectal. Sin discusión.', 'Mantener la boca cerrada.'],
    sanidad: ['Evacuado', 'El inspector no ha vuelto.'],
    santo: ['Nuestro Señor del Plof', 'Patrón de los que no respiran'],
  },
];
const arte = Object.fromEntries(CARTAS.map((c) => [c.id, u(`bocetos/cartas-aspecto-fuentes/img/${c.id}.webp`)]));
const img = (c) => `<div class="arte"><img src="${arte[c.id]}"></div>`;
const precio = (c) => (c.fuerte ? '100 monedas' : 'Gratis');

const DENTRO = {
  D: (c) => `<i class="cerco"></i><em class="capa">${c.fuerte ? 'Triple capa' : 'Una capa'}</em>${img(c)}
    <h3>${c.n}</h3><p>${c.t}</p><small>${c.papel}</small><u>${precio(c)}</u>`,
  E: (c) => `<div class="banda"><b>+</b><div><h3>${c.n}</h3><small>${c.botica[0]}</small></div></div>${img(c)}
    <p>${c.t}</p><small class="via">${c.botica[1]}<br>${c.botica[2]}</small>
    <u>${precio(c)}</u>${c.fuerte ? '<em class="receta">Con receta</em>' : ''}`,
  F: (c, i) => `<i class="clip"></i><em class="cab">Sanidad · Prueba n.º ${i + 1}</em>${img(c)}
    <h3>${c.n}</h3><p>${c.t}</p><small>${c.sanidad[1]}</small><u>${precio(c)}</u><b class="sello">${c.sanidad[0]}</b>`,
  G: (c) => `<i class="rayos"></i><i class="halo"></i>${img(c)}
    <div class="cinta"><h3>${c.n}</h3></div><small>${c.santo[0]}<br>${c.santo[1]}</small><p>${c.t}</p>
    <u>${c.fuerte ? 'Limosna: 100' : 'Gratis, hijo'}</u>`,
};
const carta = (e, c, i) =>
  `<div class="carta ${e} ${c.p} ${c.fuerte ? 'fuerte' : ''}"><div class="dentro">${DENTRO[e](c, i)}</div></div>`;
const mini = (e, c) =>
  `<div class="mini m${e} ${c.p} ${c.fuerte ? 'fuerte' : ''}"><img src="${arte[c.id]}"><b>${c.n}</b></div>`;
const seccion = (e, titulo, texto) => `<section><h2>${titulo}</h2><p class="ex">${texto}</p>
  <div class="fila">${CARTAS.map((c, i) => carta(e, c, i)).join('')}</div>
  <div class="mesa"><span>En la partida:</span>${CARTAS.map((c) => mini(e, c)).join('')}</div></section>`;

// Borde de sierra: los cortes del papel, arriba y abajo.
const sierra = (n, alto) => {
  const x = (i) => `${((i * 100) / n).toFixed(2)}%`;
  const arriba = Array.from({ length: n + 1 }, (_, i) => `${x(i)} ${i % 2 ? alto : 0}px`);
  const abajo = Array.from({ length: n + 1 }, (_, i) => `${x(n - i)} calc(100% - ${i % 2 ? alto : 0}px)`);
  return `polygon(${[...arriba, ...abajo].join(',')})`;
};

const CSS = `
@font-face{font-family:R;src:url(${u('assets/fonts/ranchers.woff2', 'font/woff2')})}
@font-face{font-family:B;src:url(${u('assets/fonts/baloo2-bold.woff2', 'font/woff2')})}
*{box-sizing:border-box}
body{margin:0;background:#2b2f5c;color:#fff3da;font:16px/1.35 B;padding:20px 16px 60px}
main{max-width:1180px;margin:auto}h1{font:40px R;color:#e0c060;margin:0}h2{font:30px R;color:#e0c060;margin:0}
section{background:#1f2248;border:3px solid #14152e;border-radius:18px;padding:18px 20px;margin-top:18px}
.ex{margin:2px 0 18px;max-width:900px}
.fila{display:flex;flex-wrap:wrap;gap:24px;justify-content:center}
.calma{--c:#2f8286;--l:#bfe3dd}.dinero{--c:#a87410;--l:#f4dc9c}.chapuza{--c:#a8412f;--l:#f0bfa6}
.carta{width:246px;height:392px;color:#1e130f;text-align:center;transition:transform .2s;filter:drop-shadow(0 6px 0 #0006)}
.carta:hover{transform:translateY(-10px) rotate(-1.2deg) scale(1.04)}
.dentro{height:100%;position:relative;overflow:hidden}
.carta h3{font:25px/1 R;margin:0}.carta p{margin:0;font-size:14.5px;line-height:1.22}
.carta small{display:block;font-size:13px;line-height:1.2;color:#6a4a38}
.carta u{position:absolute;left:0;right:0;bottom:16px;font:19px R;text-decoration:none}
.carta em{font-style:normal}.arte{overflow:hidden;background:#23265a}.arte img{display:block;width:100%;height:100%;object-fit:cover}
.mesa{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center;margin-top:22px;padding:14px;border-radius:12px;background:#4a5088}
.mini{width:150px;height:92px;border:4px solid #1e130f;border-radius:10px;overflow:hidden;color:#1e130f;text-align:center;position:relative;background:#fff}
.mini img{height:48px;border-radius:5px;margin-top:6px}.mini b{display:block;font:14px/1 R;margin-top:4px}

.carta.D{filter:drop-shadow(0 0 0 #1e130f) drop-shadow(3px 0 0 #1e130f) drop-shadow(-3px 0 0 #1e130f) drop-shadow(0 3px 0 #1e130f) drop-shadow(0 -3px 0 #1e130f)}
.D .dentro{clip-path:${sierra(26, 7)};padding:22px 20px 0;background:radial-gradient(circle at 50% 50%,#0000 5px,#d9cfc0 5.5px,#0000 7px) 0 0/26px 26px,#fbf7ee}
.D.fuerte .dentro{background:radial-gradient(circle at 50% 50%,#0000 5px,#c98f2c 5.5px,#0000 7px) 0 0/26px 26px,linear-gradient(160deg,#fff0bd,#edbf5c)}
.D .capa{display:inline-block;font:15px R;background:var(--c);color:#fff;border-radius:20px;padding:2px 14px;position:relative}
.D .arte{height:122px;margin:8px 0 10px;border:4px solid #1e130f;border-radius:10px;transform:rotate(-1.5deg);position:relative}
.D h3,.D p,.D small,.D u{position:relative}.D p{margin:7px 0 8px}.D small{color:var(--c)}.D u{position:absolute;bottom:20px}
.D .cerco{position:absolute;width:150px;height:140px;right:-46px;bottom:-34px;border-radius:48% 52% 55% 45%;border:11px solid #8a5a2a55;box-shadow:inset 0 0 0 6px #8a5a2a22,0 0 0 4px #8a5a2a22}
.D.dinero .cerco{border-color:#d9a52088;border-radius:60% 40% 50% 50%;right:auto;left:-50px}
.D.chapuza .cerco{width:210px;height:38px;right:-20px;bottom:36px;border:0;background:linear-gradient(90deg,#7a4a2000,#7a4a2066 30%,#7a4a2033);transform:rotate(-14deg);box-shadow:none}
.mD{border-style:dashed;border-radius:3px;background:#fbf7ee}.mD.fuerte{background:#f3cf7a}

.E .dentro{background:#fdfbf5;border:5px solid #1e130f;border-radius:8px}
.E .banda{display:flex;align-items:center;gap:9px;text-align:left;background:var(--c);color:#fff;padding:9px 11px;height:74px;border-bottom:4px solid #1e130f}
.E .banda>b{flex:none;width:36px;height:36px;border-radius:50%;background:#fff;color:var(--c);font:36px/33px R;text-align:center}
.E .banda h3{font-size:22px}.E .banda small{color:#fff;margin-top:3px}
.E .arte{height:112px;border-bottom:4px solid #1e130f}.E p{margin:10px 14px 8px}
.E .via{margin:0 14px;padding-top:6px;border-top:2px dashed var(--c)}
.E u{bottom:10px}.E.fuerte .dentro{background:linear-gradient(160deg,#fff0bd,#edbf5c)}
.E .receta{position:absolute;right:-34px;top:96px;transform:rotate(38deg);background:#c22f2f;color:#fff;font:15px R;padding:3px 38px;border:3px solid #1e130f}
.mE{border-top:16px solid var(--c);border-radius:5px}.mE img{margin-top:2px;height:42px}.mE.fuerte{background:#f3cf7a}

.F .dentro{overflow:visible;background:#f3e3b8;border:4px solid #1e130f;border-radius:4px;padding:26px 16px 0}
.F .clip{position:absolute;left:50%;top:-12px;width:74px;height:28px;margin-left:-37px;background:#9aa0ad;border:4px solid #1e130f;border-radius:9px 9px 3px 3px}
.F .cab{display:block;font:15px R;border-bottom:3px solid var(--c);color:var(--c);padding-bottom:2px}
.F .arte{height:120px;margin:10px 8px 10px;border:7px solid #fff;outline:3px solid #1e130f;transform:rotate(2deg)}
.F p{margin:6px 0 6px}.F small{border-top:2px dotted #8a6a4a;padding-top:4px}.F u{text-align:left;left:16px;bottom:10px}
.F .sello{position:absolute;right:-12px;top:128px;transform:rotate(-13deg);font:25px/1 R;color:#fff;background:var(--c);padding:6px 12px;border:3px solid #fff;outline:3px solid var(--c);border-radius:5px}
.F.fuerte .dentro{background:linear-gradient(160deg,#fff0bd,#e9b64e)}.F.fuerte .sello{background:#1e130f;outline-color:#1e130f;color:#f8d978}
.mF{background:#f3e3b8;border-radius:3px;border-bottom:9px solid var(--c)}.mF.fuerte{background:#f3cf7a}

.G .dentro{background:linear-gradient(#cfe7f2,#fff4dc 62%);border:5px solid #1e130f;border-radius:14px;box-shadow:inset 0 0 0 5px var(--c),inset 0 0 0 8px #f8e7a4;padding:20px 18px 0}
.G.fuerte .dentro{background:linear-gradient(#ffe9a8,#f0bd55)}
.G .rayos{position:absolute;left:-60px;top:-88px;width:360px;height:360px;background:repeating-conic-gradient(#f6cf5c88 0 7deg,#0000 7deg 15deg);border-radius:50%;-webkit-mask:radial-gradient(#000 35%,#0000 68%);mask:radial-gradient(#000 35%,#0000 68%)}
.G .halo{position:absolute;left:50%;top:17px;width:78px;height:20px;margin-left:-39px;border:6px solid #f6c945;border-radius:50%;z-index:2;filter:drop-shadow(0 0 0 #1e130f) drop-shadow(0 2px 0 #1e130f)}
.G .arte{position:relative;width:148px;height:140px;margin:8px auto 0;border:4px solid #1e130f;outline:5px solid #f6c945;border-radius:50%}
.G .cinta{position:relative;margin:-14px -6px 6px;background:var(--c);color:#fff;border:3px solid #1e130f;border-radius:5px;padding:5px 4px 6px}.G .cinta h3{font-size:22px}
.G small,.G p{position:relative}.G small{color:var(--c);font-size:14px}.G.fuerte small{color:#5a3210}.G p{margin-top:6px}.G u{bottom:17px}
.mG{background:#fff4dc;border-radius:14px;box-shadow:inset 0 0 0 3px #f6c945}.mG img{width:58px;object-fit:cover;border-radius:50%}.mG.fuerte{background:#f3cf7a}`;

writeFileSync(
  new URL('../cartas-aspecto-2.html', import.meta.url),
  `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Boceto: cartas, segunda tanda</title><style>${CSS}</style><main><h1>Cartas, segunda tanda</h1>
<p class="ex">Mira el marco, no el dibujo de dentro: las ilustraciones son las provisionales. La última carta de cada fila es una de las fuertes. Las bromas pequeñas son propuestas, para que las cambies.</p>
${seccion('D', 'D. Papel del váter', 'Cada carta es un trozo arrancado del rollo, con su cerco sospechoso, distinto en cada camino. Las normales son de una capa; las fuertes, de triple capa y doradas.')}
${seccion('E', 'E. La botica de Pansin', 'Cajas de medicina sin ninguna garantía, para un panadero con diarrea explosiva. Nombre comercial, vía de administración y efectos secundarios. Las fuertes, con receta.')}
${seccion('F', 'F. Expediente de Sanidad', 'Cada carta es una prueba contra la panadería, con su foto y su sello. El sello dice el camino: Tolerado, Sobornado o Clausurado. Las fuertes, Evacuado.')}
${seccion('G', 'G. Estampitas', 'Los santos de la panadería, con su aureola y su patronazgo. Las fuertes piden limosna.')}
</main></html>`,
);
