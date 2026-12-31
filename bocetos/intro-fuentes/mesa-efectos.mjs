// Mesa de efectos de la intro: cada efecto, sobre la película y con su música, en versión sintética, grabada o con un archivo que se suelte.
// Uso, desde esta carpeta: node mesa-efectos.mjs   (lee ../intro-pelicula.html y escribe ../intro-mesa-efectos.html)
// Las grabaciones son las del juego, CC0 (CREDITOS.md). Los archivos soltados no salen del navegador.
import { readFileSync as r, readdirSync, writeFileSync as w } from 'node:fs';
const aqui = new URL('.', import.meta.url), SFX = new URL('../../assets/audio/sfx/', aqui);
const ids = { campanilla: '494565', pasos: '119914', zapato: '411198', portazo: '217787', papel: '426816', pagina: '257702', madera: '391961', crujido: '590147', tripas: '695997', pop: '245645', correr: '316924', pedo1: '518699', pedo2: '555418', cisterna: '274448', grillos: '467097' };
const lista = readdirSync(SFX), GRAB = Object.fromEntries(Object.entries(ids).map(([k, id]) => { const f = lista.find(f => f.startsWith(id)); if (!f) throw Error('Falta ' + id); return [k, r(new URL(f, SFX)).toString('base64')]; }));
let h = r(new URL('../intro-pelicula.html', aqui), 'utf8');
const panel = `<style>
body.mesa canvas{width:min(calc(100vw - 430px),177.78vh)}body.mesa #m{margin-right:430px}body.mesa nav{right:430px}
#mu{position:fixed;top:0;right:0;bottom:0;width:430px;box-sizing:border-box;padding:14px 16px 24px;overflow:auto;background:#1a1210;color:#f0dcc0;font:15px/1.35 Ba;z-index:5}
#mu h1{font:26px R;margin:0 0 4px;color:#f6c667}#mu h2{font:20px R;margin:0;color:#f6c667}#mu p{margin:4px 0 6px;color:#c9b094}
#mu section{border-top:2px solid #4a3024;padding:12px 0 10px;margin-top:10px}#mu section.cae{background:#2f4a1c}
#mu label{display:block;padding:5px 6px;border-radius:8px;cursor:pointer}#mu label:hover{background:#2c1e18}#mu label:has(:checked){background:#3a271d}#mu small{display:block;margin-left:24px;color:#b89c80}
#mu .aj{display:flex;gap:8px;align-items:center;margin-top:8px;flex-wrap:wrap}#mu input[type=range]{width:100px}#mu button{padding:4px 10px;font-size:14px}#mu a{color:#9fd4ff}
#ver{position:fixed;right:12px;top:10px;z-index:6}body.mesa #ver{right:442px}
</style><aside id="mu"></aside><button id="ver">Ocultar mesa</button><script>{
efectosPuestos=false;const GRAB=${JSON.stringify(GRAB)};
// calla: efectos sintéticos que sustituye [plano, segundo]. toca: capas grabadas [cuál, plano, segundo, volumen, {v: velocidad, de: desde, du: cuánto, fi: filtro de graves}]. archivo: dónde suena el que sueltes.
const n=(k,f)=>Array.from({length:k},(_,i)=>f(i)),P1='Los pasos',P2='Cruza la calle',LAB='El laboratorio',CAR='La carcajada',VIS='La visita',DUL='Los dulces',COM='Se los come',TAR='Demasiado tarde',CAL='La calma',RUG='El rugido',HUI='La huida',PED='EL PEDO',VOR='El vórtice',FIN='¿Está abierto?';
const EFECTOS=[
 {id:'trueno',n:'Truenos del laboratorio',calla:[[LAB,.35],[LAB,1.9],[LAB,3.1],[CAR,.9],[CAR,2.1]],g:'Un portazo muy ralentizado, solo los graves.',rec:0,toca:[[LAB,.4,1],[LAB,1.9,.8],[LAB,3.1,1.1],[CAR,.9,.9],[CAR,2.1,1]].map(([p,a,v])=>['portazo',p,a,v*1.4,{v:.32,de:1.2,fi:900}]),archivo:[[LAB,.4],[LAB,1.9],[LAB,3.1],[CAR,.9],[CAR,2.1]],busca:'thunder clap'},
 {id:'risa',n:'Risa malvada del rival',calla:[[CAR,1],['La risa',0],[VOR,0]],archivo:[[CAR,1.1],['La risa',.05],[VOR,.05]],busca:'evil laugh man',webs:[['Evil Laugh','https://opengameart.org/content/evil-laugh'],['Sinister Laugh','https://opengameart.org/content/sinister-laugh'],['Evil laughter','https://opengameart.org/content/evil-laughter'],['Maniacal Laughter Pack','https://opengameart.org/content/maniacal-laughter-pack-1']]},
 {id:'pasos',n:'Pasos del rival',calla:[[P1,0],[P2,0]],g:'Un zapato que cae: pesado en el primer plano, ligero al cruzar.',rec:1,toca:[...n(4,i=>['zapato',P1,i*.7,1.6,{v:.62}]),...n(12,i=>['zapato',P2,.15+i*.38,.55,{v:.9+(i%2)*.08}])],archivo:[[P1,0],[P2,.1]],busca:'heavy footsteps stone'},
 {id:'entrada',n:'Campanilla de la puerta',calla:[[VIS,.1],[FIN,3.6]],g:'La campanilla real de la tienda y pasos en madera. También en el «¿Está abierto?».',rec:1,toca:[['campanilla',VIS,.1,.7,{du:1.6}],['pasos',VIS,.5,.8,{}],['campanilla',FIN,3.6,.8,{du:1.7}]],archivo:[[VIS,.1],[FIN,3.6]],busca:'shop door bell'},
 {id:'caja',n:'Abrir la caja',calla:[[DUL,.18],[DUL,.42],[DUL,.68],[DUL,1.7],[DUL,2.6]],g:'Papel de regalo, la tapa al volar y su golpe al caer.',rec:1,toca:[['papel',DUL,.16,.7,{du:.2}],['papel',DUL,.4,.7,{de:.3,du:.22}],['papel',DUL,.68,.8,{v:.85}],['pagina',DUL,1.7,1.2,{v:.9}],['zapato',DUL,2.6,.9,{v:1.2}]],archivo:[[DUL,.16]],busca:'opening gift box cardboard'},
 {id:'comer',n:'Mordiscos',calla:[[COM,1.15],[COM,1.75],[COM,2.3],[COM,1.3]],g:'Tablones rompiéndose, acelerados: muerde como una trituradora.',rec:0,toca:[1.15,1.75,2.3].flatMap((a,i)=>[['madera',COM,a,.5,{v:1.7+i*.12,du:.5}],['pedo2',COM,a+.12,.22,{v:1.9,du:.4}]]),archivo:[[COM,1.15],[COM,1.75],[COM,2.3]],busca:'crunch bite eating',webs:[['7 Eating Crunches','https://opengameart.org/content/7-eating-crunches']]},
 {id:'eructo',n:'Eructo',calla:[[COM,3.45],[COM,3.75]],g:'Las tripas de Pansin en su parte más bestia.',rec:0,toca:[['tripas',COM,3.72,1,{de:4,du:.9,v:.9}]],archivo:[[COM,3.72]],busca:'burp'},
 {id:'tripas',n:'Retortijones',calla:[[TAR,2.75],[TAR,4.35],[CAL,1.9],[CAL,2.1]],g:'Tripas de verdad, las del juego.',rec:1,toca:[['tripas',TAR,2.75,.9,{de:.5,du:1.1}],['tripas',TAR,4.35,1.2,{de:4,du:1.6,v:.85}],['tripas',CAL,1.8,.8,{de:2.2,du:1}]],archivo:[[TAR,2.75],[TAR,4.35],[CAL,1.8]],busca:'stomach growl'},
 {id:'boton',n:'El botón que revienta',calla:[[CAL,3],[CAL,3.95]],g:'Madera que cruje al límite, y ¡pop!',rec:1,toca:[['crujido',CAL,3,.9,{v:1.1,du:.95}],['pop',CAL,3.95,1.6,{v:.8}]],archivo:[[CAL,3.95]],busca:'button pop'},
 {id:'hincha',n:'La hinchazón',calla:[[RUG,.2]],g:'Un crujido por cada empujón de barriga, cada vez más grave, con las tripas de fondo.',rec:1,toca:[...[.75,1.55,2.5,3.4,4.2,4.9,5.5].map((a,i)=>['crujido',RUG,a,.55+i*.07,{v:1.25-i*.1,du:.9}]),['tripas',RUG,.1,.55,{v:.8,de:.5,du:6.2}]],archivo:[[RUG,.2]],busca:'balloon stretch rubber'},
 {id:'huida',n:'Los clientes huyen',calla:[[HUI,.45],[HUI,.8]],g:'Carreras de verdad, dobladas para que parezcan muchos.',rec:1,toca:[['correr',HUI,.75,1.3,{}],['correr',HUI,.88,1,{v:1.18}],['correr',HUI,1,.9,{v:.87}]],archivo:[[HUI,.6]],busca:'crowd panic scream'},
 {id:'latido',n:'Latidos en la cara verde',calla:[['Primer plano',0]],archivo:[['Primer plano',0]],busca:'heartbeat fast'},
 {id:'carga',n:'La panadería se carga',calla:[[PED,0],[PED,2.6]],g:'Las tripas a cámara lenta, subiendo, como un motor bajo tierra.',rec:0,toca:[['tripas',PED,0,1.1,{v:.48,de:.6,du:2.5}],['crujido',PED,1.3,.8,{v:.55}],['crujido',PED,2.1,1,{v:.45,du:.9}]],archivo:[[PED,0]],busca:'energy charge up riser'},
 {id:'pedo',n:'EL PEDO',calla:[[PED,3.35]],g:'Los dos pedos del juego a cámara lenta, un portazo gigante y la panadería astillándose.',rec:1,toca:[['portazo',PED,3.35,2,{v:.3,de:1.2,fi:1400}],['pedo2',PED,3.35,1.7,{v:.32}],['pedo1',PED,3.4,1.7,{v:.28}],['pedo2',PED,4.6,1.1,{v:.24}],['madera',PED,3.4,1,{v:.5}]],archivo:[[PED,3.35]],busca:'huge explosion',webs:[['Muffled Distant Explosion','https://opengameart.org/content/muffled-distant-explosion'],['Synthesized explosion','https://opengameart.org/content/synthesized-explosion']]},
 {id:'grieta',n:'La grieta: ¡CRAC!',calla:[[VOR,.9],[VOR,1.55],[VOR,2.15],[VOR,3.82]],g:'Madera partida, cada vez más grave y más fuerte.',rec:0,toca:[[.9,1.5,.7],[1.55,1.2,.9],[2.15,.95,1.1],[3.82,.6,1.5]].map(([a,v,o])=>['madera',VOR,a,o,{v}]),archivo:[[VOR,.9],[VOR,1.55],[VOR,2.15],[VOR,3.82]],busca:'glass shatter',webs:[['Glass Break','https://opengameart.org/content/glass-break'],['Ice breaking','https://opengameart.org/content/ice-breakingshattering']]},
 {id:'vortice',n:'El vórtice se lo traga todo',calla:[[VOR,.95],[VOR,2.9],[VOR,4],[VOR,7.1],[VOR,8.3]],g:'La cisterna del váter de Pansin, a lo grande. Mi favorita.',rec:1,toca:[['cisterna',VOR,2.9,1.5,{v:.62}],['cisterna',VOR,4.6,.9,{v:.45,fi:1200,du:3.9}],['pop',VOR,8.35,1.5,{v:.45}]],archivo:[[VOR,2.9]],busca:'wind vortex portal suction',webs:[['Wind Whoosh Loop','https://opengameart.org/content/wind-whoosh-loop']]},
 {id:'grillos',n:'Extra: grillos en el hueco',nuevo:true,calla:[],g:'Tras el ¡CLINK!, silencio incómodo con grillos.',rec:1,toca:[['grillos',VOR,9.3,.22,{de:1.2,du:2.6}]],archivo:[[VOR,9.3]],busca:'crickets night'},
 {id:'delantal',n:'Cae el delantal',calla:[[VOR,11.15]],g:'Un roce de papel, muy suave.',rec:1,toca:[['papel',VOR,10.95,.35,{v:.75,du:.8}]],archivo:[[VOR,11.1]],busca:'cloth drop'}];
// Para que ninguna versión gane solo por sonar más fuerte: medido contra la sintética y la música
const NIVEL={trueno:.26,caja:.5,eructo:.65,tripas:.65,carga:.7,grieta:.85,vortice:.6,comer:.8,boton:.8,delantal:.7};
for(const e of EFECTOS)for(const x of e.toca||[])x[3]*=NIVEL[e.id]??1;
const CLAVE='pansin-intro-efectos',ini=x=>{const p=PLANOS.find(p=>p.n===x);if(!p)throw Error('Plano '+x);return p.i;};
let E={};try{E=JSON.parse(localStorage.getItem(CLAVE))||{};}catch{}
E.musica??=1;for(const e of EFECTOS){const g=E[e.id]??={};g.o??=e.toca&&e.rec?'g':'s';g.vol??=1;g.vel??=1;if(g.o==='a')g.o=e.toca&&e.rec?'g':'s';}
const guarda=()=>{try{localStorage.setItem(CLAVE,JSON.stringify(E));}catch{}};
const BUF={};const bufs=Promise.all(Object.entries(GRAB).map(async([k,u])=>{while(!ac)await new Promise(r=>setTimeout(r,50));BUF[k]=await ac.decodeAudioData(Uint8Array.from(atob(u),c=>c.charCodeAt(0)).buffer);}));bufs.then(()=>{window.EFECTOS_LISTOS=true;});
function suena(buf,vol,{v=1,de=0,du,fi}={}){if(!buf||!out)return;const s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime,l=Math.min(du??99,(buf.duration-de)/v);s.buffer=buf;s.playbackRate.value=v;g.gain.setValueAtTime(vol,t);g.gain.setValueAtTime(vol,t+Math.max(0,l-.08));g.gain.linearRampToValueAtTime(0,t+l);let x=s;if(fi){const b=ac.createBiquadFilter();b.type='lowpass';b.frequency.value=fi;x=s.connect(b);}x.connect(g).connect(out);s.start(t,de);s.stop(t+l+.02);}
// Se cuela en la lista de sonidos de la película: calla los sintéticos sustituidos y añade los otros
for(const e of EFECTOS){for(const [p,a] of e.calla){const t=ini(p)+a,c=CUES.find(c=>Math.abs(c[0]-t)<.004&&!c.mesa&&!c.nuevo);if(!c)throw Error('Sin sonido en '+p+' '+a);c.mesa=e.id;const f=c[1];c[1]=()=>{if(E[e.id].o==='s')f();};}}
for(const e of EFECTOS){const g=E[e.id];for(const [k,p,a,v,o] of e.toca||[])CUES.push([ini(p)+a,()=>{if(g.o==='g')suena(BUF[k],v*g.vol,{...o,v:(o.v||1)*g.vel});}]);for(const [p,a] of e.archivo)CUES.push([ini(p)+a,()=>{if(g.o==='a')suena(e.buf,g.vol,{v:g.vel});}]);}
CUES.sort((a,b)=>a[0]-b[0]);
const q=(s,e=document)=>e.querySelector(s),mu=q('#mu');let hasta=null;
const fs=x=>'https://freesound.org/search/?q='+encodeURIComponent(x)+'&f='+encodeURIComponent('license:"Creative Commons 0"');
mu.innerHTML='<h1>Efectos de la intro</h1><p>Elige una versión de cada efecto y míralo en su escena. Para probar uno tuyo, <b>suelta el archivo</b> sobre su recuadro.</p><div class="aj">Música <input type="range" id="mus" min="0" max="1" step=".05"></div>'+EFECTOS.map(e=>'<section id="e-'+e.id+'"><h2>'+e.n+'</h2>'+(e.toca?'<label><input type="radio" name="'+e.id+'" value="g"> Grabado<small>'+e.g+'</small></label>':'')+'<label><input type="radio" name="'+e.id+'" value="s"> '+(e.nuevo?'Nada':'El de ahora, sintético')+'</label><label><input type="radio" name="'+e.id+'" value="a"> <span class="no">Un archivo mío (suéltalo aquí)</span></label><div class="aj">'+[...new Set(e.archivo.map(x=>x[0]))].map(p=>'<button data-p="'+p+'">Ver: '+p+'</button>').join('')+'</div><div class="aj">Volumen <input type="range" class="vo" min="0" max="2.5" step=".05"> Velocidad <input type="range" class="ve" min=".4" max="2" step=".05"></div><p>Buscar: <a target="_blank" rel="noreferrer" href="'+fs(e.busca)+'">Freesound, solo CC0</a>'+(e.webs||[]).map(w=>' · <a target="_blank" rel="noreferrer" href="'+w[1]+'">'+w[0]+'</a>').join('')+'</p></section>').join('')+'<section><button id="co">Copiar mi selección</button> <span id="ok"></span></section>';
q('#mus').value=E.musica;q('#mus').oninput=x=>{E.musica=+x.target.value;guarda();};
for(const e of EFECTOS){const el=q('#e-'+e.id),g=E[e.id],pinta1=()=>{for(const x of el.querySelectorAll('[type=radio]'))x.checked=x.value===g.o;q('.vo',el).value=g.vol;q('.ve',el).value=g.vel;};
 for(const x of el.querySelectorAll('[type=radio]'))x.onchange=()=>{if(x.value==='a'&&!e.buf){pinta1();q('.no',el).textContent='Suelta antes un archivo aquí';return;}g.o=x.value;guarda();ver(e);};
 q('.vo',el).oninput=x=>{g.vol=+x.target.value;guarda();};q('.ve',el).oninput=x=>{g.vel=+x.target.value;guarda();};
 for(const b of el.querySelectorAll('[data-p]'))b.onclick=()=>ver(e,b.dataset.p);
 el.ondragover=x=>{x.preventDefault();el.classList.add('cae');};el.ondragleave=()=>el.classList.remove('cae');
 el.ondrop=async x=>{x.preventDefault();el.classList.remove('cae');const f=x.dataTransfer.files[0];if(!f)return;try{e.buf=await ac.decodeAudioData(await f.arrayBuffer());e.nombre=f.name;q('.no',el).textContent=f.name+' ('+e.buf.duration.toFixed(1)+' s)';g.o='a';pinta1();ver(e);}catch{q('.no',el).textContent='No puedo abrir ese archivo';}};pinta1();}
addEventListener('dragover',x=>x.preventDefault());addEventListener('drop',x=>x.preventDefault());
function ver(e,p=e.archivo[0][0]){const l=e.archivo.filter(x=>x[0]===p).map(x=>ini(p)+x[1]);va=false;ir(Math.max(0,l[0]-1.2));play();hasta=Math.min(TOTAL-.05,Math.max(l.at(-1)+2.8,p===VOR&&e.id==='vortice'?ini(p)+8.9:0,p===RUG?ini(p)+6.4:0));}
for(const s of['#pl','#de','#pos','#tapa'])q(s).addEventListener('pointerdown',()=>{hasta=null;});
(function sigue(){if(hasta&&va&&T>=hasta){va=false;calla();bot();hasta=null;}if(window.gMus)gMus.gain.value=E.musica;requestAnimationFrame(sigue);})();
q('#co').onclick=async()=>{const x='Efectos de la intro\\n'+EFECTOS.map(e=>{const g=E[e.id];return e.n+': '+(g.o==='g'?'grabado':g.o==='a'?'archivo «'+e.nombre+'»':e.nuevo?'nada':'sintético')+(g.o==='s'?'':', volumen '+g.vol+', velocidad '+g.vel);}).join('\\n')+'\\nMúsica: '+E.musica;try{await navigator.clipboard.writeText(x);q('#ok').textContent='Copiada';}catch{const a=document.createElement('textarea');a.value=x;a.style.cssText='width:100%;height:220px';q('#co').parentElement.append(a);a.select();}};
document.body.classList.add('mesa');q('#ver').onclick=()=>{const v=document.body.classList.toggle('mesa');mu.hidden=!v;q('#ver').textContent=v?'Ocultar mesa':'Mostrar mesa';};
window.MESA={EFECTOS,E,BUF,suena,ini};// para las pruebas
}</script></html>`;
const una = (a, b) => { if (h.split(a).length !== 2) throw Error('No encuentro: ' + a); h = h.replace(a, () => b); };
// Un volumen aparte para la música, solo en la mesa
una('g.connect(l).connect(salida());}else g.connect(salida());', 'g.connect(l).connect(musMesa());}else g.connect(musMesa());');
una('let musicaPuesta=true,', "const musMesa=()=>{if(window.gMus?.context!==ac){window.gMus=ac.createGain();gMus.connect(salida());}return gMus;};\nlet musicaPuesta=true,");
una('</script></html>', '</script>' + panel);
w(new URL('../intro-mesa-efectos.html', aqui), h);
