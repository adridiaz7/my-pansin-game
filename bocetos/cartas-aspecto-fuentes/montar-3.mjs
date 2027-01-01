// Las cartas, tarot y bollería industrial a la vez: las nueve, su reverso y cómo se ven en la partida.
// Uso, desde la raíz: node bocetos/cartas-aspecto-fuentes/montar-3.mjs   (escribe bocetos/cartas-aspecto-3.html)
// Las ilustraciones son las provisionales del juego. No tiene sonido.
import { readFileSync, writeFileSync } from 'node:fs';
const u = (p, m = 'image/webp') =>
  `data:${m};base64,` + readFileSync(new URL('../../' + p, import.meta.url)).toString('base64');

// x: qué parte de la ilustración, que es apaisada, cae dentro del redondel.
const CARTAS = [
  { id: 'mano', p: 'calma', num: 'I', x: 62, n: 'Mano sospechosa', t: 'Cada vez que sirves a alguien, algo consuela al más desesperado. No preguntes dónde ha estado.' },
  { id: 'buche', p: 'calma', num: 'II', x: 50, n: 'Pa\'dentro', t: 'Cuando alguien se pone rojo, algo se lo traga. Lo escupe a los 5 segundos, babeado e igual de harto.' },
  { id: 'salpicadura', p: 'calma', num: 'III', x: 50, fuerte: 1, n: 'Salpicadura', t: 'Cuando alguien cae al váter, salpica. Durante 5 segundos nadie se atreve ni a respirar.' },
  { id: 'estornudo', p: 'dinero', num: 'IV', x: 62, n: 'Fiebre del oro', t: 'Si sirves a alguien que está rojo, estornuda el doble de monedas.' },
  { id: 'ojo', p: 'dinero', num: 'V', x: 50, n: 'Ojete al plato', t: 'Cada cliente nuevo deja propina nada más llegar. Alguien lo está mirando.' },
  { id: 'fontanero', p: 'dinero', num: 'VI', x: 50, fuerte: 1, n: 'Sin factura', t: 'Cuando juntas 120 monedas, se las cobra y saca un zurullo del váter.' },
  { id: 'calcetin', p: 'chapuza', num: 'VII', x: 62, n: '¡Quieto ahí!', t: 'El primer fallo de cada pedido no cuenta. El cliente no lo ha visto. Lo ha olido.' },
  { id: 'arte', p: 'chapuza', num: 'VIII', x: 50, n: 'Manda narices', t: 'Cada vez que fallas, alguien te compra el desastre por unas monedas.' },
  { id: 'llevar', p: 'chapuza', num: 'IX', x: 50, fuerte: 1, n: 'Para llevar', t: 'El primer fallo de cada pedido se lo come el más desesperado. Paga la mitad y se va.' },
];
const arte = (c) => u(`bocetos/cartas-aspecto-fuentes/img/${c.id}.webp`);
const clase = (c) => `${c.p} ${c.fuerte ? 'fuerte' : ''}`;

// Un sol de tarot que, en el centro, tiene un cruasán con un ojo.
const SOL = `<svg viewBox="-100 -100 200 200">${Array.from({ length: 16 }, (_, i) => `<path transform="rotate(${i * 22.5})" d="M-7 -62 L0 ${i % 2 ? -82 : -97} L7 -62 Z" fill="#f2cf6b"/>`).join('')}
<circle r="59" fill="#150f2c" stroke="#f2cf6b" stroke-width="5"/>
<path d="M-46 24 C-50 -14 -24 -38 0 -38 C24 -38 50 -14 46 24 C36 30 27 24 24 14 C14 4 -14 4 -24 14 C-27 24 -36 30 -46 24 Z" fill="#d98c3a" stroke="#1e130f" stroke-width="5" stroke-linejoin="round"/>
<path d="M-27 -26 L-20 10 M27 -26 L20 10 M-43 -4 L-27 14 M43 -4 L27 14" stroke="#8a4a1c" stroke-width="4" stroke-linecap="round"/>
<ellipse cy="-14" rx="17" ry="12" fill="#fff6d8" stroke="#1e130f" stroke-width="4"/><circle cy="-14" r="6.5" fill="#1e130f"/></svg>`;

const carta = (c) => `<button class="carta ${clase(c)}" aria-label="${c.n}"><span class="giro">
  <span class="cara frente"><span class="bolsa"><span class="noche">
    <span class="num">${c.num}</span><span class="arte"><img src="${arte(c)}" style="object-position:${c.x}% 50%"></span>
    <span class="nombre">${c.n}</span><span class="texto">${c.t}</span></span><span class="brillo"></span></span>
    <span class="precio">${c.fuerte ? '100' : 'Gratis'}</span></span>
  <span class="cara reverso"><span class="bolsa"><span class="noche"><span class="marca">Bollería<br>del Más Allá</span>${SOL}
    <span class="texto">Abrir con cuidado.<br>O no abrir.</span></span><span class="brillo"></span></span></span>
</span></button>`;
const mini = (c) =>
  `<div class="mini ${clase(c)}"><span><img src="${arte(c)}" style="object-position:${c.x}% 50%"></span><b>${c.n}</b></div>`;

// El borde de sierra de la bolsa, arriba y abajo.
const N = 24;
const punta = (i) => `${((i * 100) / N).toFixed(2)}%`;
const sierra = [
  ...Array.from({ length: N + 1 }, (_, i) => `${punta(i)} ${i % 2 ? 8 : 0}px`),
  ...Array.from({ length: N + 1 }, (_, i) => `${punta(N - i)} calc(100% - ${i % 2 ? 8 : 0}px)`),
].join(',');

const CSS = `
@font-face{font-family:R;src:url(${u('assets/fonts/ranchers.woff2', 'font/woff2')})}
@font-face{font-family:B;src:url(${u('assets/fonts/baloo2-bold.woff2', 'font/woff2')})}
*{box-sizing:border-box}
body{margin:0;background:#2b2f5c;color:#fff3da;font:16px/1.35 B;padding:20px 16px 60px}
main{max-width:1180px;margin:auto}h1{font:40px R;color:#e0c060;margin:0}h2{font:30px R;color:#e0c060;margin:0}
section{background:#1f2248;border:3px solid #14152e;border-radius:18px;padding:18px 20px 24px;margin-top:18px}
.ex{margin:2px 0 18px;max-width:900px}
.calma{--c:#3f9a9c;--o:#1f5b66}.dinero{--c:#d09a22;--o:#7a5410}.chapuza{--c:#c04c36;--o:#75261f}
.fila{display:flex;flex-wrap:wrap;gap:26px 34px;justify-content:center}
.carta{all:unset;box-sizing:border-box;width:256px;height:418px;cursor:pointer;perspective:1100px;transition:transform .2s}
.carta:hover{transform:translateY(-8px) rotate(-1deg) scale(1.03)}.carta:focus-visible{outline:4px solid #fff;outline-offset:6px}
.carta span{display:block}.carta .giro{height:100%;position:relative;transform-style:preserve-3d;transition:transform .55s cubic-bezier(.3,1.4,.5,1)}
.carta.vuelta .giro{transform:rotateY(180deg)}
.carta .cara{position:absolute;inset:0;backface-visibility:hidden;filter:drop-shadow(3px 0 0 #1e130f) drop-shadow(-3px 0 0 #1e130f) drop-shadow(0 3px 0 #1e130f) drop-shadow(0 -3px 0 #1e130f) drop-shadow(0 6px 0 #0006)}
.carta .reverso{transform:rotateY(180deg)}
.bolsa{height:100%;position:relative;clip-path:polygon(${sierra});padding:30px 11px;
 background:repeating-linear-gradient(90deg,#0003 0 2px,#0000 2px 7px) 0 8px/100% 14px no-repeat,repeating-linear-gradient(90deg,#0003 0 2px,#0000 2px 7px) 0 calc(100% - 8px)/100% 14px no-repeat,linear-gradient(90deg,var(--o),var(--c) 12%,var(--c) 88%,var(--o))}
.fuerte .bolsa{background:repeating-linear-gradient(90deg,#0003 0 2px,#0000 2px 7px) 0 8px/100% 14px no-repeat,repeating-linear-gradient(90deg,#0003 0 2px,#0000 2px 7px) 0 calc(100% - 8px)/100% 14px no-repeat,linear-gradient(115deg,#9a661a,#f8e7a4 22%,#c98f2c 42%,#fff3c0 60%,#b97a1e 80%,#f4d98a)}
.noche{height:100%;position:relative;text-align:center;border:3px solid #f2cf6b;border-radius:12px;outline:3px solid #1e130f;
 background:radial-gradient(circle at 50% 27%,var(--c),#0000 66%),radial-gradient(1.6px 1.6px at 12% 60%,#fff,#0000),radial-gradient(1.6px 1.6px at 90% 54%,#fff,#0000),radial-gradient(1.6px 1.6px at 82% 82%,#fff,#0000),radial-gradient(1.6px 1.6px at 8% 86%,#fff,#0000),#150f2c}
.num{position:absolute;left:9px;top:3px;font:24px R;color:#f8e7a4}
.arte{width:146px;height:146px;margin:13px auto 0;border-radius:50%;border:4px solid #f2cf6b;outline:4px solid #1e130f;overflow:hidden;background:#23265a}
.arte img{display:block;width:100%;height:100%;object-fit:cover}
.nombre{position:relative;display:flex!important;align-items:center;justify-content:center;height:56px;margin:-8px -6px 0;font:30px/.88 R;color:#fff6d8;-webkit-text-stroke:8px #1e130f;paint-order:stroke fill;transform:rotate(-4deg)}
.texto{margin:4px 9px 0;font-size:14.5px;line-height:1.2;color:#fff3da}
.precio{position:absolute;right:-9px;bottom:20px;width:80px;height:58px;border-radius:50%;background:#ffe14a;border:4px solid #1e130f;color:#1e130f;font:21px/48px R;text-align:center;transform:rotate(9deg)}
.brillo{position:absolute;inset:0;background:linear-gradient(102deg,#fff0 14%,#ffffff3d 21%,#fff0 30%,#fff0 72%,#ffffff26 79%,#fff0 87%);pointer-events:none}
.carta:hover .brillo{animation:paso .8s}@keyframes paso{from{transform:translateX(-90%)}to{transform:none}}
.reverso .noche{padding:16px 8px}.reverso svg{width:186px;display:block;margin:6px auto 4px}
.marca{font:28px/.95 R;color:#fff6d8;-webkit-text-stroke:8px #1e130f;paint-order:stroke fill;transform:rotate(-4deg)}
.acciones{text-align:center;margin:0 0 20px}.acciones button{font:20px R;padding:7px 20px;border-radius:12px;border:4px solid #1e130f;background:#ffe14a;color:#1e130f;cursor:pointer}
.mesa{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;padding:14px;border-radius:12px;background:#4a5088}
.mini{width:150px;height:92px;border:4px solid #1e130f;border-radius:10px;background:var(--c);padding:4px;text-align:center}
.mini.fuerte{border:5px solid #f8e7a4;outline:4px solid #1e130f;box-shadow:0 0 16px 4px #f2cf6b}
.mini span{display:block;height:50px;border:2px solid #f2cf6b;border-radius:6px;overflow:hidden;background:#23265a}.mini img{width:100%;height:100%;object-fit:contain}
.mini b{display:block;font:16px/1 R;margin-top:5px;color:#fff6d8;-webkit-text-stroke:4px #1e130f;paint-order:stroke fill;white-space:nowrap}
@media(prefers-reduced-motion:reduce){.carta,.carta .giro{transition:none}.carta:hover .brillo{animation:none}}`;

const fila = (p) => `<div class="fila">${CARTAS.filter((c) => c.p === p).map(carta).join('')}</div>`;
writeFileSync(
  new URL('../cartas-aspecto-3.html', import.meta.url),
  `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Boceto: cartas, tarot y bollería</title><style>${CSS}</style><main><h1>Bollería del Más Allá</h1>
<p class="ex">Tarot y bollería industrial a la vez. Pulsa una carta para darle la vuelta. Las ilustraciones son las provisionales.</p>
<p class="acciones"><button id="todas">Dar la vuelta a todas</button></p>
<section><h2>Calma</h2>${fila('calma')}</section><section><h2>Dinero</h2>${fila('dinero')}</section><section><h2>Chapuza</h2>${fila('chapuza')}</section>
<section><h2>En la partida</h2><p class="ex">En pequeño, el color de la bolsa dice el camino. Las fuertes llevan el marco dorado y brillan.</p><div class="mesa">${CARTAS.map(mini).join('')}</div></section>
</main><script>
const cartas=[...document.querySelectorAll('.carta')];
cartas.forEach((c)=>c.onclick=()=>c.classList.toggle('vuelta'));
document.getElementById('todas').onclick=()=>{const v=!cartas.every((c)=>c.classList.contains('vuelta'));cartas.forEach((c,i)=>setTimeout(()=>c.classList.toggle('vuelta',v),i*70));};
if(location.hash==='#reverso')cartas.forEach((c)=>c.classList.add('vuelta'));
</script></html>`,
);
