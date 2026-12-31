// Mesa de textos y voces de la intro: se edita cada frase, se elige la voz del rival y se oye sobre la película.
// Uso, desde esta carpeta: node mesa-voces.mjs   (lee ../intro-pelicula.html y escribe ../intro-mesa-voces.html)
import { readFileSync as r, writeFileSync as w } from 'node:fs';
import { RIVALES, generador } from './voces.mjs';
const aqui = new URL('.', import.meta.url), VOZ = await generador();
let h = r(new URL('../intro-pelicula.html', aqui), 'utf8');
const seguro = x => JSON.stringify(x).replace(/<\//g, '<\\/');
const panel = `<style>
body.mesa canvas{width:min(calc(100vw - 440px),177.78vh)}body.mesa #m{margin-right:440px}body.mesa nav{right:440px}
#mu{position:fixed;top:0;right:0;bottom:0;width:440px;box-sizing:border-box;padding:14px 16px 24px;overflow:auto;background:#1a1210;color:#f0dcc0;font:15px/1.35 Ba;z-index:5}
#mu h1{font:26px R;margin:0 0 4px;color:#f6c667}#mu h2{font:20px R;margin:14px 0 0;color:#f6c667}#mu p{margin:4px 0 6px;color:#c9b094}
#mu section{border-top:2px solid #4a3024;padding:10px 0;margin-top:8px}#mu label{display:block;padding:5px 6px;border-radius:8px;cursor:pointer}#mu label:hover{background:#2c1e18}#mu label:has(:checked){background:#3a271d}#mu small{display:block;margin-left:24px;color:#b89c80}
#mu textarea,#mu select{width:100%;box-sizing:border-box;font:16px Ba;background:#2c1e18;color:#fff;border:1px solid #6a4a36;border-radius:8px;padding:6px 8px;resize:vertical}#mu select{width:auto}
#mu .aj{display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap}#mu input[type=range]{width:110px}#mu button{padding:4px 10px;font-size:14px}#mu .es{color:#a8d98a;font-size:14px}
#ver{position:fixed;right:12px;top:10px;z-index:6}body.mesa #ver{right:452px}
</style><aside id="mu"></aside><button id="ver">Ocultar mesa</button><script>{
vocesPuestas=false;const CODIGO=${seguro(VOZ)},RIVALES=${seguro(RIVALES)},CLAVE='pansin-intro-voces-2',HZ=44100;
const QUIENES={rival:'El rival',pansin:'Pansin',eloise:'Eloise',hamster:'El hámster',nadie:'Nadie (sin voz)'},ANIMOS={tranquilo:'tranquilo',alterado:'alterado',enfadado:'enfadado'};
const ORIG=TEXTOS.map(x=>({...x}));let E={};try{E=JSON.parse(localStorage.getItem(CLAVE))||{};}catch{}
E.rival??='estirado';E.tono??=.75;E.vel??=1;E.vol??=.25;E.cartela??='';E.f??={};for(const x of TEXTOS){const f=E.f[x.id]??={};f.t??=x.t;f.q??=x.quien;f.m??=x.animo||(/¡/.test(x.t)?'alterado':'tranquilo');x.t=f.t;}
const guarda=()=>{try{localStorage.setItem(CLAVE,JSON.stringify(E));}catch{}};
// El sonido se calcula en otro hilo: tarda alrededor de un segundo por frase
const obrero=new Worker(URL.createObjectURL(new Blob([CODIGO+';onmessage=({data:{n,estilo,quien,t,m,aj}})=>{try{const s=quien?(quien==="eloise"?VOZ.SPEECH_STYLES.opera:VOZ.SPEECH_STYLES[quien]):estilo,a=quien?VOZ.VOICE_SETTINGS[quien]:aj,x=VOZ.speakText(s,"A",t,m,a),y=VOZ.renderLayers(x.sound,'+HZ+');postMessage({n,y,dura:x.totalS},[y.buffer]);}catch(e){postMessage({n,error:String(e)});}};'],{type:'text/javascript'})));
let num=0;const pide=new Map(),listas=new Map();obrero.onmessage=({data:d})=>{const f=pide.get(d.n);pide.delete(d.n);f?.(d);};obrero.onerror=e=>console.error('voz',e.message);
const clave=f=>f.q==='rival'?['rival',E.rival,E.tono,E.vel,f.m,f.t].join('|'):[f.q,f.m,f.t].join('|');
// Los gritos lejanos alargan las sílabas, como la amada en «Anoche»
function voz(f,lejos){if(f.q==='nadie'||!/[a-záéíóúñü]/i.test(f.t))return Promise.resolve(null);const k=clave(f)+(lejos?"|lejos":"");if(!listas.has(k))listas.set(k,new Promise(ok=>{const n=++num;pide.set(n,d=>{if(d.error||!d.y.length){console.error('voz',d.error);return ok(null);}const b=new AudioBuffer({length:d.y.length,sampleRate:HZ,numberOfChannels:1});b.copyToChannel(d.y,0);ok({b,dura:d.dura});});const e=RIVALES.find(x=>x.id===E.rival);obrero.postMessage({n,quien:f.q==='rival'?null:f.q,estilo:{voice:e.voice,rate:e.rate*(lejos?.36:1),tono:e.tono,mouth:e.mouth},t:f.t,m:f.m,aj:{velocidad:E.vel,tono:E.tono}});}));return listas.get(k);}
const lista={};const prepara=async x=>{const f=E.f[x.id],k=clave(f),es=document.querySelector('#f-'+x.id+' .es');if(es)es.textContent='Calculando la voz…';const v=await voz(f,x.lejos);if(clave(E.f[x.id])!==k)return;lista[x.id]=v;if(es){const sitio=x.z-x.a;es.textContent=v?v.dura.toFixed(1)+' s de voz'+(v.dura>sitio+.4?', y el texto dura '+sitio.toFixed(1)+': alargo el plano si te gusta':''):'';}};
const todas=()=>Promise.all(TEXTOS.map(prepara));
function dice(x){const v=lista[x.id];if(!v||!out)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=v.b;g.gain.value=1.5*E.vol*(x.lejos?.45:1);let n=s;if(x.lejos){const b=ac.createBiquadFilter();b.type='lowpass';b.frequency.value=1500;s.playbackRate.setValueAtTime(1,ac.currentTime);s.playbackRate.linearRampToValueAtTime(.8,ac.currentTime+v.dura);n=s.connect(b);}n.connect(g).connect(out);s.start();}
const en=n=>PLANOS.find(p=>p.n===n).i;for(const x of TEXTOS)CUES.push([en(x.p)+x.a,()=>dice(x)]);CUES.sort((a,b)=>a[0]-b[0]);
const q=(s,e=document)=>e.querySelector(s),mu=q('#mu'),op=(o,v)=>Object.entries(o).map(([k,t])=>'<option value="'+k+'"'+(k===v?' selected':'')+'>'+t+'</option>').join(''),mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');let hasta=null;
mu.innerHTML='<h1>Textos y voces</h1><p>Edita las frases: la voz se rehace con lo que escribas. «¡!» suena a gritos y los puntos suspensivos hacen pausa.</p><h2>La voz del rival</h2>'+RIVALES.map(v=>'<label><input type="radio" name="rival" value="'+v.id+'"> '+v.nombre+'<small>'+v.descripcion+'</small></label>').join('')+'<div class="aj">Tono <input type="range" id="to" min=".7" max="1.4" step=".05"> Velocidad <input type="range" id="ve" min=".6" max="1.5" step=".05"></div><div class="aj">Volumen de las voces <input type="range" id="vo" min="0" max="2" step=".05"></div><h2>Las frases</h2>'+
 TEXTOS.map(x=>'<section id="f-'+x.id+'"><p>'+mmss(en(x.p)+x.a)+' · '+x.p+'</p><textarea rows="2"></textarea><div class="aj"><select class="qu">'+op(QUIENES,E.f[x.id].q)+'</select><select class="an">'+op(ANIMOS,E.f[x.id].m)+'</select><button>Ver</button> <span class="es"></span></div></section>').join('')+
 '<section><h2>Cartela inicial (opcional)</h2><p>Un texto antes de empezar, de cine mudo. Aún no se ve en la película: si escribes algo, la monto.</p><textarea id="ca" rows="2"></textarea></section><section><button id="co">Copiar todo</button> <span id="ok"></span></section>';
for(const x of mu.querySelectorAll('[name=rival]')){x.checked=x.value===E.rival;x.onchange=async()=>{E.rival=x.value;guarda();await todas();ver(TEXTOS[0]);};}
const desl=(s,k,re)=>{const e=q(s);e.value=E[k];e.oninput=()=>{E[k]=+e.value;guarda();};if(re)e.onchange=async()=>{await todas();ver(TEXTOS[0]);};};desl('#to','tono',1);desl('#ve','vel',1);desl('#vo','vol');
q('#ca').value=E.cartela;q('#ca').oninput=e=>{E.cartela=e.target.value;guarda();};
for(const x of TEXTOS){const el=q('#f-'+x.id),f=E.f[x.id],a=q('textarea',el);let r;a.value=f.t;a.oninput=()=>{f.t=x.t=a.value.trim();guarda();clearTimeout(r);r=setTimeout(()=>prepara(x),500);if(!va)pinta();};q('.qu',el).onchange=e=>{f.q=e.target.value;guarda();prepara(x);};q('.an',el).onchange=e=>{f.m=e.target.value;guarda();prepara(x);};q('button',el).onclick=async()=>{clearTimeout(r);await prepara(x);ver(x);};}
function ver(x){va=false;ir(Math.max(0,en(x.p)+x.a-1));play();hasta=Math.min(TOTAL-.05,en(x.p)+Math.max(x.z,x.a+(lista[x.id]?.dura||0))+.6);}
for(const s of['#pl','#de','#pos','#tapa'])q(s).addEventListener('pointerdown',()=>{hasta=null;});
(function sigue(){if(hasta&&va&&T>=hasta){va=false;calla();bot();hasta=null;}requestAnimationFrame(sigue);})();
q('#co').onclick=async()=>{const v=RIVALES.find(v=>v.id===E.rival),t='Textos y voces de la intro\\nVoz del rival: '+v.nombre+', tono '+E.tono+', velocidad '+E.vel+'\\nVolumen de las voces: '+E.vol+'\\n'+TEXTOS.map(x=>{const f=E.f[x.id];return mmss(en(x.p)+x.a)+' '+x.id+' ('+QUIENES[f.q]+', '+f.m+'): '+(f.t||'(nada)');}).join('\\n')+'\\nCartela: '+(E.cartela||'(ninguna)');try{await navigator.clipboard.writeText(t);q('#ok').textContent='Copiado';}catch{const a=document.createElement('textarea');a.value=t;a.rows=12;q('#co').parentElement.append(a);a.select();}};
document.body.classList.add('mesa');q('#ver').onclick=()=>{const v=document.body.classList.toggle('mesa');mu.hidden=!v;q('#ver').textContent=v?'Ocultar mesa':'Mostrar mesa';};
todas().then(()=>{window.VOCES_LISTAS=true;});window.MESA={E,lista,RIVALES,voz};
}</script></html>`;
if (h.split('</script></html>').length !== 2) throw Error('Película sin el final esperado');
w(new URL('../intro-mesa-voces.html', aqui), h.replace('</script></html>', () => '</script>' + panel));
