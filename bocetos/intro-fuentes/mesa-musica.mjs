// Mesa de música de la intro: la película con temas candidatos por bloque, para elegir viéndola.
// Uso, desde esta carpeta: node mesa-musica.mjs   (lee ../intro-pelicula.html y escribe ../intro-mesa-musica.html)
// No descarga nada: los temas suenan desde la web de su autor, Kevin MacLeod (incompetech.com), CC BY 4.0.
import { readFileSync as r, writeFileSync as w } from 'node:fs';
const aqui = new URL('.', import.meta.url);
let h = r(new URL('../intro-pelicula.html', aqui), 'utf8');
const una = (a, b) => { if (h.split(a).length !== 2) throw Error('No encuentro: ' + a); h = h.replace(a, () => b); };
const panel = `<style>
body.mesa canvas{width:min(calc(100vw - 400px),177.78vh)}body.mesa #m{margin-right:400px}body.mesa nav{right:400px}
#mu{position:fixed;top:0;right:0;bottom:0;width:400px;box-sizing:border-box;padding:14px 16px 24px;overflow:auto;background:#1a1210;color:#f0dcc0;font:15px/1.35 Ba;z-index:5}
#mu h1{font:26px R;margin:0 0 4px;color:#f6c667}#mu h2{font:20px R;margin:0;color:#f6c667}#mu p{margin:4px 0 8px;color:#c9b094}
#mu section{border-top:2px solid #4a3024;padding:12px 0 10px;margin-top:10px}#mu section.suena{border-color:#8bd450}
#mu label{display:block;padding:5px 6px;border-radius:8px;cursor:pointer}#mu label:hover{background:#2c1e18}#mu label:has(:checked){background:#3a271d}#mu small{display:block;margin-left:24px;color:#b89c80}
#mu .aj{display:flex;gap:10px;align-items:center;margin-top:8px;flex-wrap:wrap}#mu input[type=number]{width:62px;font:15px Ba;background:#2c1e18;color:#fff;border:1px solid #6a4a36;border-radius:6px;padding:3px 5px}#mu input[type=range]{width:110px}
#mu button{padding:5px 12px;font-size:15px}#mu .av{color:#ff9b7a;font-size:14px}#ver{position:fixed;right:12px;top:10px;z-index:6}body.mesa #ver{right:412px}
</style><aside id="mu"></aside><button id="ver">Ocultar mesa</button><script>
const BLOQUES=[
 {id:'b1',n:'1. La envidia y el laboratorio',a:'La calle',z:'La visita',d:'De la calle tranquila al plan malvado, hasta que entra en la tienda.',t:[
  ["Dance of Deception","Dance of Deception.mp3",0,"Mi favorito. Órgano de tubos con una czarda húngara: villano de castillo, y enlaza con la polka que viene después."],
  ["Professor and the Plant","Professor and the Plant.mp3",0,"Arpa, fagot y trompeta, como un mecanismo de relojería: muy de laboratorio."],
  ["Guess Who","Guess Who.mp3",0,"Clavecín y fagotes contra guitarra eléctrica y batería: el más raro."],
  ["Krampus Workshop","Krampus Workshop.mp3",0,"Orquesta torcida, de película de plastilina siniestra."],
  ["Supernatural Radio A","Supernatural Radio A.mp3",0,"Órgano Hammond de radionovela de misterio de los años 50."],
  ["Comic Plodding","Comic Plodding.mp3",0,"Piano solo, torpón y oscuro, casi de cine mudo."]]},
 {id:'b2',n:'2. La visita y el atracón',a:'La visita',z:'Demasiado tarde',d:'Todo parece una fiesta. Cuanto más alegre, más gracia hace lo que viene.',t:[
  ['Meanwhile in Bavaria','Meanwhile in Bavaria.mp3',0,'Mi favorito. Acordeón y tuba de fiesta de la cerveza: gula pura.'],
  ['Merry Go','Merry Go.mp3',0,'Ragtime de piano, de cine mudo.'],
  ['Dvorak Polka','Dvorak Polka.mp3',0,'Polka de tuba y acordeón, con un punto oscuro.'],
  ['Happy Boy End Theme','Happy Boy End Theme.mp3',0,'Clarinete y tuba, simplón y feliz.']]},
 {id:'b3',n:'3. El malestar y la hinchazón',a:'Demasiado tarde',z:['EL PEDO',3.05],d:'Va creciendo y se corta en seco en el instante negro, justo antes del pedo.',t:[
  ["Sergio's Magic Dustbin","Sergio's Magic Dustbin.mp3",88,'Mi favorito. Crece como un bolero y se vuelve loco en el 1:48.'],
  ['Moonlight Hall','Moonlight Hall.mp3',160,'Celesta, tuba y coro: empieza fino y acaba frenético.'],
  ['Hidden Agenda','Hidden Agenda.mp3',0,'Sigiloso y con muchas pausas: más contenido.'],
  ['Impending Boom','Impending Boom.mp3',0,'Tensión de desactivar una bomba, sin humor.']]},
 {id:'b4',n:'4. El pedo y el vórtice',a:['EL PEDO',3.35],z:['El vórtice',8.45],d:'Entra con el estallido y se calla al cerrarse el vórtice, para dejar solo el ¡CLINK!',t:[
  ['Black Vortex','Black Vortex.mp3',60,'Mi favorito. Metales a toda máquina, en un compás cojo.'],
  ['Exciting Trailer','Exciting Trailer.mp3',52,'Tráiler de película, serio y exagerado.'],
  ['Call to Adventure','Call to Adventure.mp3',0,'Orquesta enorme, épica pero con humor.'],
  ['Volatile Reaction','Volatile Reaction.mp3',0,'Trombones y percusión, muy agresivo.']]},
 {id:'b5',n:'5. La otra dimensión',a:'Entre dimensiones',z:null,d:'Del túnel a flotar entre panes gigantes.',t:[
  ['Jellyfish in Space','Jellyfish in Space.mp3',0,'Mi favorito. Ocarina y sintes acuáticos, relajado y absurdo.'],
  ['Dreamy Flashback','Dreamy Flashback.mp3',0,'Arpa y campanas: entrada en un sueño.'],
  ['Arcadia','Arcadia.mp3',0,'Coros lentos y celesta: asombro.'],
  ['Comfortable Mystery','Comfortable Mystery.mp3',0,'Piano eléctrico solo: surrealista y tranquilo.']]}];
const WEB='https://incompetech.com/music/royalty-free/mp3-royaltyfree/',CLAVE='pansin-intro-musica';
const seg=(x,f)=>{if(x===null)return TOTAL;const [n,k]=Array.isArray(x)?x:[x,0],p=PLANOS.find(p=>p.n===n);if(!p)throw Error('Plano '+n);return p.i+k;};
for(const b of BLOQUES){b.ini=seg(b.a);b.fin=seg(b.z);}
let E={};try{E=JSON.parse(localStorage.getItem(CLAVE))||{};}catch{}
E.efectos??=.9;E.acordes??=false;for(const b of BLOQUES){const e=E[b.id]??={};e.i??={b1:3,b2:2,b3:1,b4:0,b5:1}[b.id];e.vol??=.5;e.desde??={};}
const guarda=()=>{try{localStorage.setItem(CLAVE,JSON.stringify(E));}catch{}};
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const tema=b=>b.t[E[b.id].i],desde=b=>E[b.id].desde[E[b.id].i]??tema(b)?.[2]??0;
musicaPuesta=false;acorde=(...a)=>{if(E.acordes)acordeViejo(...a);};// aquí suena la de la mesa, no la ya montada
const mu=document.querySelector('#mu');let hasta=null;
mu.innerHTML='<h1>Música de la intro</h1><p>Elige un tema por bloque y dale a «Ver el bloque». «Empieza en» es el segundo del tema por el que entra. Los temas suenan desde incompetech.com, así que hace falta internet.</p><div class="aj">Efectos <input type="range" id="ef" min="0" max="1.4" step=".05"> <label style="padding:0"><input type="checkbox" id="ac"> Acordes de relleno antiguos</label></div>'+
 BLOQUES.map(b=>'<section id="'+b.id+'"><h2>'+b.n+'</h2><p>'+mmss(b.ini)+' a '+mmss(b.fin)+'. '+b.d+'</p>'+b.t.map((t,i)=>'<label><input type="radio" name="'+b.id+'" value="'+i+'"> '+t[0]+'<small>'+t[3]+'</small></label>').join('')+'<label><input type="radio" name="'+b.id+'" value="-1"> Sin música</label><div class="aj"><button class="ve">Ver el bloque</button> Empieza en <input type="number" min="0" step="1" class="de"> s</div><div class="aj">Volumen <input type="range" class="vo" min="0" max="1" step=".02"> <span class="av"></span></div></section>').join('')+
 '<section><button id="co">Copiar mi selección</button> <span id="ok"></span><p>Pégala en el chat y la monto.</p></section>';
const q=(s,e=document)=>e.querySelector(s);
q('#ef').value=E.efectos;q('#ef').oninput=e=>{E.efectos=+e.target.value;guarda();};q('#ac').checked=E.acordes;q('#ac').onchange=e=>{E.acordes=e.target.checked;guarda();};
const carga=b=>{const t=tema(b);b.au?.pause();b.au=null;q('.av',b.el).textContent='';if(!t)return;const a=b.au=new Audio();a.preload='auto';a.src=WEB+encodeURIComponent(t[1]);a.onerror=()=>{if(b.au===a)q('.av',b.el).textContent='No se ha podido cargar';};a.onwaiting=()=>{if(b.au===a)q('.av',b.el).textContent='Cargando…';};a.onplaying=()=>{if(b.au===a)q('.av',b.el).textContent='';};a.addEventListener('loadedmetadata',()=>{a.currentTime=desde(b);},{once:true});};
for(const b of BLOQUES){const el=b.el=q('#'+b.id),e=E[b.id];
 const refresca=()=>{for(const x of el.querySelectorAll('[type=radio]'))x.checked=+x.value===e.i;q('.de',el).value=desde(b);q('.vo',el).value=e.vol;};
 for(const x of el.querySelectorAll('[type=radio]'))x.onchange=()=>{e.i=+x.value;guarda();refresca();carga(b);ver(b);};
 q('.de',el).onchange=x=>{e.desde[e.i]=Math.max(0,+x.target.value||0);guarda();if(b.au)b.au.currentTime=desde(b);ver(b);};
 q('.vo',el).oninput=x=>{e.vol=+x.target.value;guarda();};q('.ve',el).onclick=()=>ver(b);refresca();carga(b);}
function ver(b){va=false;if(b.au&&b.au.readyState)b.au.currentTime=desde(b);ir(Math.max(0,b.ini-1));play();hasta=Math.min(TOTAL-.05,b.fin+1.2);}
// Una pausa o mover la barra a mano cancelan el «ver solo este bloque»
for(const s of['#pl','#de','#pos','#tapa'])q(s).addEventListener('pointerdown',()=>{hasta=null;});
// La música sigue a la película: si se separan más de un cuarto de segundo, se recoloca
(function sigue(){if(out)out.gain.value=E.efectos;if(hasta&&va&&T>=hasta){va=false;calla();bot();hasta=null;}
 for(const b of BLOQUES){const a=b.au,den=va&&T>=b.ini&&T<b.fin;b.el.classList.toggle('suena',den);if(!a)continue;
  if(!den){if(!a.paused)a.pause();continue;}
  const s=desde(b)+T-b.ini;if(a.readyState&&Math.abs(a.currentTime-s)>.25&&!a.seeking)a.currentTime=s;
  const corte=b.id==='b3'||b.id==='b4'?.05:.6;a.volume=Math.max(0,Math.min(1,E[b.id].vol*Math.min(1,(T-b.ini)/(b.id==='b4'?.03:.4))*Math.min(1,(b.fin-T)/corte)));if(a.paused)a.play().catch(()=>{});}
 requestAnimationFrame(sigue);})();
q('#co').onclick=async()=>{const x='Música de la intro\\n'+BLOQUES.map(b=>{const t=tema(b);return b.n+': '+(t?t[0]+', desde el segundo '+desde(b)+', volumen '+E[b.id].vol:'sin música');}).join('\\n')+'\\nEfectos: '+E.efectos+(E.acordes?', con los acordes antiguos':'');try{await navigator.clipboard.writeText(x);q('#ok').textContent='Copiada';}catch{const a=document.createElement('textarea');a.value=x;a.style.cssText='width:100%;height:150px';q('#co').parentElement.append(a);a.select();}};
document.body.classList.add('mesa');q('#ver').onclick=()=>{const v=document.body.classList.toggle('mesa');mu.hidden=!v;q('#ver').textContent=v?'Ocultar mesa':'Mostrar mesa';};
<\/script></html>`.replace('<\\/script>', '</script>');
una('</script></html>', '</script>' + panel);
w(new URL('../intro-mesa-musica.html', aqui), h);
