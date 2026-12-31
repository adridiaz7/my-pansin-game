// Boceto jugable del guía gaseoso: el abrazo, el gas mudo, los tres bocatas y la despedida.
const W=1280,H=720,cv=document.querySelector('canvas'),X=cv.getContext('2d'),K='#1e130f',PI=Math.PI;
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),se=(t,a,b)=>{const u=cl((t-a)/(b-a));return u*u*(3-2*u);},mx=(a,b,u)=>a+(b-a)*u,rnd=i=>{const s=Math.sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s);};
const con=f=>{X.save();f();X.restore();},off=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const glow=(x,y,r,col,a=1)=>con(()=>{const g=X.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#0000');X.globalAlpha*=a;X.globalCompositeOperation='lighter';X.fillStyle=g;X.fillRect(x-r,y-r,r*2,r*2);});
const letras=(s,x,y,f,c='#fff6d8',rot=0,al='center')=>con(()=>{X.translate(x,y);X.rotate(rot);X.font=f+'px R';X.textAlign=al;X.textBaseline='middle';X.lineJoin='round';X.lineWidth=f*.2;X.strokeStyle=K;X.strokeText(s,0,0);X.fillStyle=c;X.fillText(s,0,0);});
const caja=(x,y,w,h,r,f,l=5)=>{X.beginPath();X.roundRect(x,y,w,h,r);if(f){X.fillStyle=f;X.fill();}if(l){X.lineWidth=l;X.strokeStyle=K;X.stroke();}};
const I={},V={};let ac,T=0,ult=0;
const img=(im,x,y,h,{rot=0,sx=1,sy=1,a=1,ay=1,flip=1}={})=>con(()=>{X.globalAlpha*=a;X.translate(x,y);X.rotate(rot);X.scale(flip*sx,sy);const w=h*im.width/im.height;X.drawImage(im,-w/2,-h*ay,w,h);});
/** Pansin por franjas: `bar` le aprieta o hincha la barriga. */
function pansin(im,x,y,h,bar,{rot=0,sy=1,verde=0}={}){con(()=>{X.translate(x,y);X.rotate(rot);X.scale(1,sy);const k=h/im.height;for(const [s,a] of[[im,1],[verdoso(im),verde]]){if(!a)continue;X.globalAlpha=a;for(let r=0;r<im.height;r+=4){const v=(r/im.height-.55)/.2,q=1+bar*Math.exp(-v*v*1.6),w=im.width*q*k;X.drawImage(s,0,r,im.width,4,-w/2,(r-im.height)*k,w,4*k+1);}}});}
const VER=new Map();function verdoso(im){let c=VER.get(im);if(!c){c=off(im.width,im.height);const x=c.getContext('2d');x.filter='sepia(1) hue-rotate(52deg) saturate(3.6) brightness(1.1)';x.drawImage(im,0,0);VER.set(im,c);}return c;}
function trozo(im,pts,filtro){const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),o=off(Math.max(...xs)-x,Math.max(...ys)-y),c=o.getContext('2d');c.beginPath();pts.forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](a-x,b-y));c.closePath();c.clip();if(filtro)c.filter=filtro;c.drawImage(im,-x,-y);return o;}
// --- Sonido ---
const suena=(k,vol=1,{v=1,de=0,du}={})=>{if(!ac||!V[k])return 0;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=V[k];s.playbackRate.value=v;g.gain.value=vol;s.connect(g).connect(ac.destination);const l=Math.min(du??99,(s.buffer.duration-de)/v);g.gain.setValueAtTime(vol,ac.currentTime+Math.max(0,l-.06));g.gain.linearRampToValueAtTime(0,ac.currentTime+l);s.start(0,de);s.stop(ac.currentTime+l+.02);return l;};
const nota=(f,d=.25,vol=.12,at=0)=>{if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d);};
// --- Estado y guion ---
let S,turno=0;const nuevo=()=>({panel:1,escena:'bronca',cliente:null,cola:[],bocatas:0,frag:0,oro:0,etapa:-1,gas:{x:560,y:430,tx:560,ty:430,h:0,sus:0},dice:null,aprieta:0,pulsa:false,abrazos:0,puffs:[],gritos:[],temblor:0,pedo:0,pide:'',flash:0,fin:false,golpe:0,eloise:1,vuela:null});
class Corte extends Error{}
const vivo=n=>{if(n!==turno)throw new Corte();};
const espera=async(s,n)=>{const f=T+s;while(T<f){await new Promise(requestAnimationFrame);vivo(n);}};
const hasta=async(f,n)=>{while(!f()){await new Promise(requestAnimationFrame);vivo(n);}};
let toque=0;const TEX=Object.fromEntries(FRASES.map(f=>[f.id,f]));
/** Una frase: bocadillo y voz. Se pasa sola, o tocando. */
async function di(id,n,mas=.75){const f=TEX[id];S.dice={...f,desde:T};const d=Math.max(suena('voz-'+id,f.quien==='gas'?.62:.5),f.t.length*.042)+mas,t0=toque,fin=T+d;while(T<fin&&(toque===t0||T-S.dice.desde<.25)){await new Promise(requestAnimationFrame);vivo(n);}S.dice=null;await espera(.12,n);}
const grito=(t,x,y,f,c)=>S.gritos.push({t,x,y,f,c,desde:T,rot:(rnd(T*9)-.5)*.2});
function nubes(x,y,k,fu=1,dir=-1){for(let i=0;i<k;i++)S.puffs.push({x,y,vx:dir*(60+rnd(i+T)*230)*fu,vy:(-30-rnd(i+T+4)*110)*fu,h:(26+rnd(i+T+8)*52)*fu,im:['humoV1','humoM1','humoV2','humoM2'][Math.floor(rnd(i+T+2)*4)],desde:T,du:.8+rnd(i+T+6)*.9,r:rnd(i)*6});}
const GUION={
 async abrazo(n){S=nuevo();S.cola=['hamster'];await espera(.7,n);await di('e1',n);await di('p1',n);await di('e2',n);S.escena='abrazo';S.pide='abrazo';grito('¡ESTRUJA!',560,236,84,'#ffd86a');
  while(S.abrazos<3){await hasta(()=>S.pulsa,n);let reventado=false;while(S.pulsa&&S.aprieta<1.12){S.aprieta+=.011*(1-.12*S.abrazos);await new Promise(requestAnimationFrame);vivo(n);}
   const a=S.aprieta;if(a>=1.12){reventado=true;grito('¡QUE ME PARTES!',560,250,56,'#ff9b7a');S.temblor=8;nota(180,.3);}else if(a>=.62){const k=++S.abrazos;S.temblor=8+k*7;nubes(430,560,5+k*5,.8+k*.35);grito(['¡PFFF!','¡PRRRT!','¡PRRROOOF!'][k-1],330,400-k*18,54+k*20,'#a5e055');suena(k<3?'pedo1':'pedo2',.6+k*.2,{v:[1.15,.85,.5][k-1]});}else{grito('Más fuerte...',560,250,44,'#cdd8ff');}
   const p0=S.aprieta;for(let i=0;i<14;i++){S.aprieta=p0*(1-i/13);await new Promise(requestAnimationFrame);vivo(n);}S.aprieta=0;if(reventado)await hasta(()=>!S.pulsa,n);await espera(.25,n);}
  S.pide='';S.etapa=0;S.gas={x:400,y:540,tx:560,ty:330,h:0,sus:0};await espera(1.8,n);await di('e3',n);await di('p2',n);S.panel=0;S.escena='tienda';await espera(.8,n);await GUION.mudo(n,true);},
 async mudo(n,sigue){if(!sigue){S=nuevo();S.panel=0;S.escena='tienda';S.etapa=0;}Object.assign(S.gas,{tx:700,ty:360});S.cola=['abuela','monja','caballero'];
  await cliente('hamster','barra',n,'h1');S.gas.tx=430;S.gas.ty=300;await cliente('abuela','cafe',n,'a1');await GUION.primero(n,true);},
 async primero(n,sigue){if(!sigue){S=nuevo();S.panel=0;S.escena='tienda';S.etapa=0;S.gas={x:700,y:360,tx:700,ty:360,h:0,sus:0};S.oro=20;}S.cola=['monja','luchador'];
  await cliente('caballero','bocata',n,null,async()=>{S.gas.sus=T;S.temblor=5;await espera(.6,n);S.gas.tx=560;S.gas.ty=420;S.etapa=1;nota(392);nota(523,.3,.12,.1);await espera(.5,n);await di('g1',n);await di('g2',n);});
  await di('g3',n);await GUION.segundo(n,true);},
 async segundo(n,sigue){if(!sigue){S=nuevo();S.panel=0;S.escena='tienda';S.etapa=1;S.bocatas=1;S.oro=45;S.gas={x:560,y:420,tx:560,ty:420,h:150,sus:0};}S.cola=['gallina','luchador'];
  await espera(.5,n);S.vuela={im:'frag',x:640,y:-40,tx:640,ty:330,desde:T};nota(880,.5);await espera(1.2,n);await di('g4',n);S.vuela={im:'frag',x:640,y:330,tx:1195,ty:376,desde:T};await espera(.7,n);S.vuela=null;S.frag=1;nota(1046,.4);
  await cliente('monja','bocata',n);S.etapa=2;grito('¡PLOP!',560,300,50,'#a5e055');suena('pop',.8,{v:.7});await espera(.7,n);await di('g5',n);await GUION.tercero(n,true);},
 async tercero(n,sigue){if(!sigue){S=nuevo();S.panel=0;S.escena='tienda';S.etapa=2;S.bocatas=2;S.frag=1;S.oro=70;S.gas={x:560,y:420,tx:560,ty:420,h:230,sus:0};}S.cola=['gallina'];
  await cliente('luchador','bocata',n);S.temblor=16;S.etapa=3;S.gas.tx=560;S.gas.ty=440;suena('pedo2',.8,{v:.42});nubes(560,520,16,1.3,1);nubes(560,520,16,1.3,-1);await espera(1.5,n);await di('g6',n);await di('g7',n,.3);S.pide='pedo';
  while(S.pedo<1){S.pedo=cl(S.pedo+(S.pulsa==='boton'||S.pulsa==='tecla'?.022:-.04));await new Promise(requestAnimationFrame);vivo(n);}
  S.pide='';S.escena='adios';await di('g8',n,.1);const t0=T;suena('pedo2',1,{v:.35});suena('cisterna',.7,{v:.7});S.temblor=26;S.gas.tx=1196;S.gas.ty=285;S.gas.sorbe=T;while(T-t0<1.5){await new Promise(requestAnimationFrame);vivo(n);}S.etapa=-1;S.pedo=0;S.bocatas=0;nubes(1196,285,26,2.4,-1);S.flash=T;await espera(1.6,n);S.fin=true;}
};
/** Un cliente que llega, pide, y se atiende tocando su pedido. */
async function cliente(quien,pide,n,frase,alPedir){S.cliente={quien,pide:null,desde:T,sale:0};await espera(.7,n);S.cliente.pide=pide;nota(660,.15);if(frase)await di(frase,n,.4);if(alPedir)await alPedir();S.pide='servir';await hasta(()=>S.servido,n);S.servido=false;S.pide='';S.cliente.sale=T;S.oro+=10;nota(988,.2);nota(1318,.35,.12,.08);
 if(pide==='bocata'){S.vuela={im:'bocata',x:330,y:140,tx:1195,ty:190,desde:T};await espera(.65,n);S.vuela=null;S.bocatas++;S.golpe=T;nota(523,.3);}else await espera(.55,n);S.cliente=null;await espera(.35,n);}
function lanza(k){turno++;const n=turno;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('puesto',b.dataset.k===k));GUION[k](n).catch(e=>{if(!(e instanceof Corte))throw e;});}
// --- El gas ---
/** Etapas: 0 nube muda, 1 ojos y bigote, 2 manos, 3 genio con gorra. */
function gas(){const g=S.gas,e=S.etapa;if(e<0)return;const meta=[88,190,280,430][e];g.h+=(meta-g.h)*.07;const v=.045;g.x+=(g.tx-g.x)*v;g.y+=(g.ty-g.y)*v;let h=g.h,x=g.x+Math.sin(T*1.1)*14,y=g.y+Math.sin(T*1.7)*10,a=1,rot=Math.sin(T*.9)*.05;
 if(g.sorbe){const q=cl((T-g.sorbe)/1.45),p=q*q;h*=1-p*.96;rot=p*9;x=mx(g.x,1196,p);y=mx(g.y,285,p);}
 const s=T-g.sus<.5?Math.sin((T-g.sus)*60)*5:0;x+=s;glow(x,y,h*.95,'#6bff3a',.28+.06*Math.sin(T*4));
 con(()=>{X.translate(x,y);X.rotate(rot);X.scale(h/300,h/300);
  // La cola y el cuerpo, con las nubes de la intro
  const nub=(k,dx,dy,t,al=.95,ph=0)=>{const b=1+.045*Math.sin(T*2.3+ph);img(I[k],dx+Math.sin(T*1.6+ph)*6,dy+Math.cos(T*1.3+ph)*5,t*b,{ay:.5,a:al,rot:Math.sin(T*.8+ph)*.14});};
  if(e>=1){nub('humoM2',18,150,150,.85,1);nub('humoV2',-6,100,190,.95,2);}
  nub('humoM1',-62,18,190,.92,3);nub('humoM1',66,30,176,.9,4);nub('humoV1',0,-8,270,1,5);
  if(e>=3){nub('humoM1',-120,70,130,.9,6);nub('humoV1',122,74,124,.95,7);}
  if(e>=2)for(const k of[-1,1]){const an=Math.sin(T*2.4+k)*14;nub('humoV1',k*168,34+an-(S.dice?.quien==='gas'?26:0),104,1,8+k);}
  if(e>=1){const habla=S.dice?.quien==='gas',ab=habla?Math.abs(Math.sin((T-S.dice.desde)*15))*.9+.1:0,pes=(T%3.7)<.13?.1:1,mira=cl((S.cliente?-1:0)+(S.vuela?1:0),-1,1);
   for(const k of[-1,1]){con(()=>{X.translate(k*38,-40);X.scale(1,pes);X.beginPath();X.ellipse(0,0,24,30,0,0,7);X.fillStyle='#fffdf0';X.fill();X.lineWidth=7;X.strokeStyle=K;X.stroke();X.beginPath();X.arc(mira*9,4,9,0,7);X.fillStyle=K;X.fill();});X.beginPath();X.moveTo(k*14,-84-(habla?6:0));X.lineTo(k*62,-90+(e===3?-6:4));X.lineWidth=13;X.lineCap='round';X.strokeStyle='#3c2412';X.stroke();}
   if(ab){X.beginPath();X.ellipse(0,54,26,6+24*ab,0,0,7);X.fillStyle='#24400f';X.fill();X.lineWidth=6;X.strokeStyle=K;X.stroke();}
   // El bigote: es hijo de quien es
   const b=new Path2D('M0 14 C-22 -4 -58 4 -76 30 C-88 44 -106 38 -104 20 C-116 52 -88 70 -62 58 C-36 48 -16 44 0 34 C16 44 36 48 62 58 C88 70 116 52 104 20 C106 38 88 44 76 30 C58 4 22 -4 0 14 Z');X.save();X.translate(0,-ab*5);X.fillStyle='#2c1709';X.fill(b);X.lineWidth=5;X.strokeStyle=K;X.stroke(b);X.restore();}
  if(e>=3)con(()=>{X.translate(4,-128+Math.sin(T*2.3+5)*5);X.rotate(.03);X.beginPath();X.ellipse(0,18,112,24,0,0,7);X.fillStyle='#2a3a12';X.fill();X.drawImage(I.gorra,-128,-62,256,116);});
 });}
// --- Pantalla ---
function bocadillo(f){const P={eloise:[720,250,1],pansin:[405,300,-1],gas:[S.gas.x,S.gas.y-S.gas.h*.5-16,0],hamster:[330,214,2],abuela:[330,214,2]}[f.quien],q=1-Math.exp(-(T-f.desde)*16)*Math.cos((T-f.desde)*22);X.font='27px Ba';const an=430,l=[];let s='';for(const p of f.t.split(' ')){const n=s?s+' '+p:p;if(X.measureText(n).width>an&&s){l.push(s);s=p;}else s=n;}l.push(s);const w=Math.max(...l.map(t=>X.measureText(t).width))+52,h=l.length*34+30;let [x,y,lado]=P;
 con(()=>{let bx,by,cx=x,cy=y;if(lado===2){bx=430;by=182;cx=392;cy=150;}else if(lado===0){bx=cl(x-w/2,30,1090-w);by=Math.max(172,y-h-26);if(by+h>y-6){bx=cl(x+S.gas.h*.55,30,1100-w);by=cl(S.gas.y-S.gas.h*.45,176,560);cx=bx-34;cy=by+h/2+16;}}else{bx=lado>0?cl(x,30,1080-w):Math.max(120,x-w+40);by=y-h-26;}
  X.translate(bx+w/2,by+h/2);X.scale(q,q);X.translate(-bx-w/2,-by-h/2);const c=f.quien==='gas'?'#e4ffc4':'#fff6e0',mxx=cl(cx,bx+30,bx+w-30);const cola=()=>{X.beginPath();if(cx<bx){X.moveTo(bx+4,by+h/2-13);X.lineTo(cx,cy);X.lineTo(bx+4,by+h/2+13);}else if(cy<by){X.moveTo(bx+26,by+4);X.lineTo(cx,cy);X.lineTo(bx+58,by+4);}else{X.moveTo(mxx-15,by+h-4);X.lineTo(cx,cy);X.lineTo(mxx+15,by+h-4);}};
  cola();X.lineWidth=10;X.strokeStyle=K;X.lineJoin='round';X.stroke();caja(bx,by,w,h,18,c,5);cola();X.fillStyle=c;X.fill();X.fillStyle=K;X.font='27px Ba';X.textAlign='center';X.textBaseline='middle';l.forEach((t,i)=>X.fillText(t,bx+w/2,by+17+34*(i+.5)));});}
function tiendaPanel(){con(()=>{const x=96,y=182,w=1000,h=516;X.save();caja(x,y,w,h,20,'#201626',0);X.clip();X.filter='brightness(.92)';X.drawImage(I.tienda,-20,60,1240,698);X.filter='none';X.globalCompositeOperation='multiply';X.fillStyle='#a9b2f2';X.fillRect(x,y,w,h);X.globalCompositeOperation='source-over';
  const ab=S.escena==='abrazo',a=S.aprieta,b=Math.sin(T*2.6)*.006;
  for(let i=0;i<6;i++)con(()=>{X.translate(170+i*172+Math.sin(T*.7+i)*16,262+rnd(i)*150+Math.cos(T*.9+i*2)*18);X.rotate(T*.3*(i%2?1:-1)+i);X.globalAlpha=.9;X.drawImage([I.barra,I.magdalena,I.cafe][i%3],-36,-25,72,50);});
  if(!ab){const g=S.dice?.quien==='eloise';img(I.eloise,745+(g?Math.sin(T*34)*3:0),702,430*(1+b),{rot:g?-.03:0});pansin(I.drama,430,704,400*(1+b),0,{rot:Math.sin(T*1.7)*.015,verde:.12});}
  else{const px=560,py=716+a*4,te=a>.55?Math.sin(T*70)*a*4:0;img(I.eloise,px+62+te,py-34,478,{sx:1-a*.03,rot:-.05-a*.05});const v=S.abrazos<3?.12+a*.5:.05;pansin(I.barriga,px-14+te,py+10-a*26,418,-.03-a*.34,{verde:v,sy:1+a*.06});
   // Sus brazos, por delante: le rodean la barriga
   con(()=>{X.translate(px-6+te,py-206-a*16);X.rotate(-.03);X.scale(1.13-a*.27,1.02);X.drawImage(I.brazos,-I.brazos.width*.5,-I.brazos.height*.5);});
   if(a>.6)for(let i=0;i<5;i++){const an=-2.6+i*.52;X.beginPath();X.moveTo(px-30+Math.cos(an)*150,320+Math.sin(an)*70);X.lineTo(px-30+Math.cos(an)*190,320+Math.sin(an)*96);X.lineWidth=7;X.lineCap='round';X.strokeStyle='#ffe9a0';X.stroke();}}
  X.restore();caja(x,y,w,h,20,null,8);
  if(ab&&S.pide==='abrazo'){const gx=946,gy=262,gh=330;caja(gx,gy,54,gh,27,'#2a1c14');X.save();X.beginPath();X.roundRect(gx+7,gy+7,40,gh-14,20);X.clip();const y1=v=>gy+gh-7-(gh-14)*v/1.12;X.fillStyle='#7fd62c';X.fillRect(gx,y1(1.1),54,y1(.62)-y1(1.1));X.globalAlpha=.45;X.fillStyle='#b04a34';X.fillRect(gx,y1(.62),54,gh);X.globalAlpha=1;X.fillStyle='#fff6d8';X.fillRect(gx,y1(a)-4,54,9);X.fillStyle='#ffe9a077';X.fillRect(gx,y1(a),54,gh);X.restore();caja(gx,gy,54,gh,27,null,6);
   const ya=a>=.62;letras(ya?'¡SUELTA!':'MANTÉN PULSADO',560,664,ya?58+Math.sin(T*30)*4:38,ya?'#b8ff5a':'#fff6d8');for(let i=0;i<3;i++){X.beginPath();X.arc(934+i*38,620,13,0,7);X.fillStyle=i<S.abrazos?'#7fd62c':'#2a1c14';X.fill();X.lineWidth=5;X.strokeStyle=K;X.stroke();}}});}
function columna(){const x=1195,ic=(im,sx,sy,sw,sh,y,k,on)=>con(()=>{X.globalAlpha=on?1:.55;X.translate(x,y);X.scale(k,k);if(on&&im===I.boton)X.filter='brightness(2.1)';X.drawImage(im,sx,sy,sw,sh,-sw/2,-sh/2,sw,sh);});const g=1+.3*Math.exp(-(T-S.golpe)*6)*(S.golpe?1:0);
 ic(I.bocata,0,0,70,39,190,g,S.bocatas>0);letras(S.bocatas+'/3',x,228,28);const listo=S.bocatas>=3;if(listo)glow(x,287,90+12*Math.sin(T*8),'#7dff3a',.7);ic(I.boton,0,9,96,85,287,listo?1.06+.04*Math.sin(T*8):1,listo);if(S.pedo>0){X.beginPath();X.arc(x,287,52,-PI/2,-PI/2+PI*2*S.pedo);X.lineWidth=11;X.strokeStyle='#b8ff5a';X.stroke();}
 ic(I.frag,0,0,58,40,376,1,S.frag>0);letras(S.frag+'/3',x,414,28);ic(I.vater,0,0,92,106,492,1,true);}
function pinta(){X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;S.temblor*=.9;X.translate(Math.sin(T*71)*S.temblor,Math.cos(T*83)*S.temblor);X.drawImage(I.fondo,0,0);
 X.fillStyle='#f7dcc0';X.fillRect(1140,24,70,42);X.fillStyle=K;X.font='32px R';X.textAlign='center';X.textBaseline='middle';X.fillText(S.oro,1175,46);
 S.cola.forEach((c,i)=>{if(c!==S.cliente?.quien)img(I[c],600+i*190,178+Math.sin(T*2.2+i*2)*5,190,{a:.96});});
 if(S.cliente){const c=S.cliente,e=se(T,c.desde,c.desde+.6),s=c.sale?se(T,c.sale,c.sale+.5):0;img(I[c.quien],mx(-120,300,e)-s*20,186+Math.sin(T*2.4)*5-s*300,206,{rot:s*.5});if(c.pide&&!c.sale){const l=1+.05*Math.sin(T*7)*(S.pide==='servir'?1:0);con(()=>{X.translate(455,92);X.scale(l,l);X.beginPath();X.moveTo(-52,14);X.lineTo(-84,34);X.lineTo(-44,36);X.fillStyle='#fff6e0';X.lineWidth=9;X.strokeStyle=K;X.stroke();caja(-60,-52,120,104,20,'#fff6e0',5);X.beginPath();X.moveTo(-54,14);X.lineTo(-80,32);X.lineTo(-42,34);X.fill();if(c.pide==='bocata')X.drawImage(I.bocata,0,0,70,39,-46,-26,92,51);else X.drawImage(I[c.pide],-46,-32,92,64);});}}
 if(S.panel>0||S.escena==='bronca'||S.escena==='abrazo')tiendaPanel();columna();
 S.puffs=S.puffs.filter(p=>T-p.desde<p.du);for(const p of S.puffs){const t=T-p.desde,q=t/p.du;img(I[p.im],p.x+p.vx*t,p.y+p.vy*t,p.h*(1+q*1.4),{ay:.5,a:(1-q)*.95,rot:p.r+t});}
 gas();if(S.vuela){const v=S.vuela,q=se(T,v.desde,v.desde+.6);con(()=>{X.translate(mx(v.x,v.tx,q),mx(v.y,v.ty,q)-Math.sin(q*PI)*50+Math.sin(T*3)*4);X.scale(1.7-.7*(v.tx>1000?q:0),1.7-.7*(v.tx>1000?q:0));glow(0,0,60,'#ffe9a0',.5);if(v.im==='frag')X.drawImage(I.frag,0,0,58,40,-29,-20,58,40);else X.drawImage(I.bocata,0,0,70,39,-35,-20,70,39);});}
 S.gritos=S.gritos.filter(g=>T-g.desde<1.25);for(const g of S.gritos){const t=T-g.desde,e=1-Math.exp(-t*14)*Math.cos(t*24);con(()=>{X.globalAlpha=cl((1.25-t)*4);X.translate(g.x,g.y);X.scale(e,e);letras(g.t,0,0,g.f,g.c,g.rot);});}
 if(S.pide==='servir'&&S.cliente)con(()=>{X.fillStyle='#e4ebff';X.font='23px Ba';X.textAlign='center';X.fillText('Toca el pedido para servirlo',455,186);});if(S.pide==='pedo')letras('¡MANTÉN PULSADO!',1010,287+Math.sin(T*6)*4,38,'#b8ff5a');
 if(S.dice)bocadillo(S.dice);if(S.flash){const q=cl((T-S.flash)/1.5);X.setTransform(1,0,0,1,0,0);X.fillStyle=`rgba(214,255,150,${1-q*.35})`;X.fillRect(0,0,W,H);}
 if(S.fin){X.setTransform(1,0,0,1,0,0);X.fillStyle='#120c09f2';X.fillRect(0,0,W,H);letras('A OTRA DIMENSIÓN...',640,310,72,'#ffd86a');letras('El gas se ha gastado con el pedo. Toca para repetir.',640,400,32);}}
function paso(n){T+=Math.min(.05,(n-ult)/1000);ult=n;if(S)pinta();requestAnimationFrame(paso);}
const punto=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];};
cv.onpointerdown=e=>{const [x,y]=punto(e);toque++;if(S.fin)return lanza('abrazo');S.pulsa=Math.hypot(x-1195,y-287)<75?'boton':'si';if(S.pide==='servir'&&x>330&&x<560&&y<200||S.pide==='servir'&&x>190&&x<420&&y<200)S.servido=true;cv.setPointerCapture(e.pointerId);};
cv.onpointerup=cv.onpointercancel=()=>{S.pulsa=false;};
onkeydown=e=>{if(e.code!=='Space')return;e.preventDefault();if(e.repeat)return;toque++;if(S.pide==='servir')S.servido=true;S.pulsa='tecla';};onkeyup=e=>{if(e.code==='Space')S.pulsa=false;};
const fit=()=>{const k=Math.min(innerWidth/W,(innerHeight-74)/H);cv.style.width=W*k+'px';};onresize=fit;fit();
Promise.all([...Object.entries(IMG).map(([k,s])=>new Promise(r=>{const i=new Image();i.onload=()=>{I[k]=i;r();};i.src=s;})),document.fonts.load('40px R'),document.fonts.load('30px Ba')]).then(()=>{
 const k=1/.969;I.brazos=trozo(I.eloise,[[0,200],[28,182],[70,182],[118,205],[170,200],[238,190],[268,215],[262,258],[220,286],[170,281],[120,263],[58,273],[14,264]].map(([x,y])=>[x*k,y*k]));
 I.gorra=trozo(I.gula,[[206,168],[214,124],[300,58],[430,8],[580,24],[678,78],[706,144],[692,200],[600,168],[460,140],[320,146],[230,178]],'sepia(.7) hue-rotate(30deg) saturate(1.9) brightness(1.9)');
 S=nuevo();window.LISTO=true;requestAnimationFrame(t=>{ult=t;paso(t);});});
document.querySelector('#tapa').onclick=async()=>{document.querySelector('#tapa').remove();ac=new AudioContext();await Promise.all(Object.entries(SON).map(async([k,u])=>{V[k]=await ac.decodeAudioData(Uint8Array.from(atob(u),c=>c.charCodeAt(0)).buffer);}));lanza('abrazo');};
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{if(ac)lanza(b.dataset.k);b.blur();});
