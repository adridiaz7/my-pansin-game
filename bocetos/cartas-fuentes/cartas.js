// Boceto jugable de las cartas. Calma: la mano, el buche y la salpicadura. Dinero: el estornudo, el ojo al platillo y el fontanero (y la moneda con hilo, en la reserva). Chapuza: el calcetín, el arte moderno y para llevar. Con con la cola a su tamaño real y las cartas en grande.
const W=1280,H=720,cv=document.querySelector('canvas'),X=cv.getContext('2d'),K='#1e130f',PI=Math.PI,ROSA='#f58fb0',ROSA2='#d9648c',CACA='#7b4a1f',CACA2='#a56a31';
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),se=(t,a,b)=>{const u=cl((t-a)/(b-a));return u*u*(3-2*u);},mx=(a,b,u)=>a+(b-a)*u,rnd=i=>{const s=Math.sin(i*127.1+3.7)*43758.5453;return s-Math.floor(s);};
const con=f=>{X.save();f();X.restore();};
const letras=(s,x,y,f,c='#fff6d8',rot=0)=>con(()=>{X.translate(x,y);X.rotate(rot);X.font=f+'px R';X.textAlign='center';X.textBaseline='middle';X.lineJoin='round';X.lineWidth=f*.2;X.strokeStyle=K;X.strokeText(s,0,0);X.fillStyle=c;X.fillText(s,0,0);});
const caja=(x,y,w,h,r,f,l=5,s=K)=>{X.beginPath();X.roundRect(x,y,w,h,r);if(f){X.fillStyle=f;X.fill();}if(l){X.lineWidth=l;X.strokeStyle=s;X.stroke();}};
const bola=(x,y,a,b=a,f=null,l=0,r=0)=>{X.beginPath();X.ellipse(x,y,Math.max(0,a),Math.max(0,b),r,0,7);if(f){X.fillStyle=f;X.fill();}if(l){X.lineWidth=l;X.strokeStyle=K;X.stroke();}};
const trazo=(p,w,c)=>{X.lineWidth=w;X.strokeStyle=c;X.lineCap=X.lineJoin='round';X.stroke(p);};
const I={};let T=0,ult=0,ac;
// --- Sonido: sintético y dos grabaciones del juego ---
const V={},suena=(k,vol=.6,v=1)=>{if(!ac||!V[k])return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=V[k];s.playbackRate.value=v;g.gain.value=vol;s.connect(g).connect(ac.destination);s.start();s.stop(ac.currentTime+1.6);};
const nota=(f,d=.2,vol=.08,at=0,f2)=>{if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d);};
const plaf=(vol=.35)=>{if(!ac)return;const n=ac.sampleRate*.09,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(rnd(i)*2-1)*Math.exp(-i/n*7);const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=vol;s.connect(g).connect(ac.destination);s.start();};
// --- Clientes. Medidas del dibujo original (264×216): dónde tienen la cara y los ojos ---
const CARA={abuela:[119,115,107],monja:[134,84,73],luchador:[132,82,77],caballero:[128,89,75],hamster:[136,108,93],gallina:[119,95,80],alien:[119,99,80],momia:[123,82,79]},QUIENES=Object.keys(CARA);
const animo=p=>p>.6?'tranquilo':p>.3?'alterado':'enfadado';
/** El ente: solo una mano. `f` = 0 en alto, 1 dando en la cara. */
function mano(){const dedos=[[-20,-10,-34,-44],[-7,-16,-13,-58],[8,-16,9,-58],[21,-10,29,-46],[-22,8,-48,-6]];
 for(const [w,c] of[[30,K],[20,ROSA]]){for(const [a,b,x,y] of dedos){const p=new Path2D();p.moveTo(a,b);p.lineTo(x,y);trazo(p,w,c);}bola(0,4,w===30?34:29,w===30?33:28,c);}
 for(const [x,y,r] of[[-34,-44,8],[-13,-58,8],[9,-58,8],[29,-46,8]])bola(x,y-2,r,r+1,CACA);bola(3,6,15,11,CACA,0,.4);bola(-7,-4,5,5,CACA);
 for(const [x,y] of[[-18,14],[18,-6],[14,20]]){bola(x,y,4,4,ROSA2);bola(x-1,y-1,1.6,1.6,'#ffd3e0');}}
const dm=.95;
function brazo(c,t,by){if(t<0||t>dm)return;const [fx,fy]=c.cara,sube=se(t,0,.2)*(1-se(t,.68,dm)),pega=se(t,.2,.29)*(1-.55*(se(t,.38,.44)-se(t,.48,.53)))*(1-se(t,.66,.8)),x0=112,x=mx(fx+92,fx+27,pega),y=mx(by+60,mx(fy-34,fy+10,pega),sube);
 const p=new Path2D();p.moveTo(x0,by+70);p.bezierCurveTo(x0+34,by-30,x+66,y+74,x+6,y+20);trazo(p,40,K);trazo(p,28,ROSA);
 con(()=>{X.clip((()=>{const q=new Path2D();q.rect(-400,-900,900,900+by);return q;})());for(let i=0;i<3;i++)bola(x0+8+i*3,by-14-i*26*sube,4,4,ROSA2);});
 con(()=>{X.translate(x,y);X.rotate(mx(.15,-.95,pega));
  // Papel higiénico pegado a la muñeca
  const w=Math.sin(T*13)*8,q=new Path2D();q.moveTo(8,30);q.bezierCurveTo(40,34,34+w,62,60+w,72);q.lineTo(48+w,90);q.bezierCurveTo(24+w,80,24,56,-2,50);q.closePath();X.fillStyle='#fffdf0';X.fill(q);trazo(q,5,K);mano();});}
function mancha(x,y){con(()=>{X.translate(x,y);X.rotate(-.9);for(const [g,c] of[[4,K],[0,CACA]]){bola(0,6,15+g,13+g,c);for(const [a,b] of[[-15,-18],[-5,-25],[6,-25],[16,-17]])bola(a,b,5.5+g,9+g,c);}bola(-4,2,4,3,CACA2);});}
function lengua(c,t,by,ly){const g=se(t,0,.2),[fx,fy]=c.cara,s=Math.sin(T*5)*3,p=new Path2D();p.moveTo(-116,by+34);p.bezierCurveTo(-168+s,by-40,-150,ly-66,-84,ly-70);p.bezierCurveTo(-24,ly-34,40,ly-34,84,ly-70+s);p.bezierCurveTo(130,ly-108,104,fy-26,fx+44,fy+14+s);
 X.setLineDash([760*g,2000]);trazo(p,42,K);trazo(p,31,'#e8506f');trazo(p,17,'#f27a90');trazo(p,4,'#b32f50');X.setLineDash([]);
 if(g===1){for(const [x,y] of[[-40,ly-50],[10,ly-42],[56,ly-54]])bola(x,y,3.5,3.5,'#ffc2cc');for(let i=0;i<2;i++){const q=(T*.7+i*.5)%1;bola(fx+48+i*34,fy+34+i*22+q*46,4*(1-q*.4),7*(1-q*.4),'#cfeeff',3);}}}
const DENTRO=5,TRAGA=.62,ROJO=.3;
/** Lo único que asoma mientras mastica: unos morros. `sale` de 0 a 1 y `abre` al escupir. */
function morros(by,sale,abre){if(sale<=0)return;con(()=>{X.translate(0,by-52+150*(1-sale));const m=Math.sin(T*9),q=Math.sin(T*4.5);X.scale(1+.03*m,1-.03*m);
 bola(0,30,98,104,ROSA,7);for(const k of[-1,1])bola(k*62,-14+k*q*5,30+k*q*7,26+k*q*7,ROSA,6);bola(0,-6,72,44,ROSA);for(const [x,y] of[[-70,-34],[-22,-60],[34,-58],[78,-26]]){bola(x,y,5,5,ROSA2);bola(x-1,y-2,2,2,'#ffd3e0');}
 if(abre>0){bola(0,-22,44,12+26*abre,'#d13c62',7);bola(0,-20,28,4+18*abre,'#2a0b2c',4);}
 else{const g=new Path2D();g.moveTo(-46,-20);g.bezierCurveTo(-30,-44+m*3,-12,-40,0,-32+m*2);g.bezierCurveTo(12,-40,30,-44-m*3,46,-20);g.bezierCurveTo(26,6+m*3,-26,6-m*3,-46,-20);X.fillStyle='#e8506f';X.fill(g);trazo(g,6,K);const l=new Path2D();l.moveTo(-40,-20);l.quadraticCurveTo(-14,-25+m*4,0,-19);l.quadraticCurveTo(14,-25-m*4,40,-20);trazo(l,5,K);bola(-17,-31,7,3,'#ffb3c4',0,-.3);}});}
/** La baba con la que vuelve: un casquete por la cabeza, y goterones. */
function baba(c){const [fx,fy]=c.cara,r=c.r,y=fy-r*.72;for(const [g,k] of[[4,K],[0,'#c9f2e2']]){X.beginPath();X.ellipse(fx,y,r*.86+g,r*.42+g,0,0,7);X.fillStyle=k;X.fill();[[-.7,.95],[-.32,.5],[.16,.7],[.66,1.25]].forEach(([a,l],i)=>{const d=new Path2D();d.moveTo(fx+a*r,y);d.lineTo(fx+a*r,y+r*(l+.12*Math.sin(T*2+i*2)));trazo(d,13+g*2,k);});}
 bola(fx-r*.35,y-r*.14,r*.2,r*.08,'#fff',0,-.25);for(let i=0;i<2;i++){const q=(T*.8+i*.5)%1;bola(fx+(i?-.7:.66)*r,fy+r*(.55+q*1.3),5*(1-q*.5),8*(1-q*.5),'#c9f2e2',3);}}
/** Cuánto se lo han tragado (0 a 1), según el tiempo desde el lengüetazo. */
const tragado=t=>se(t,.26,TRAGA);
/** El pegote: bolas de distinto tamaño que forman una sola mancha. */
const BOLAS=[[0,0,.8],[-.72,-.3,.36],[-.55,.42,.42],[.7,-.38,.4],[.74,.25,.32],[.1,-.74,.36],[-1.12,.12,.15],[1.12,-.62,.14],[-.5,-.95,.13]];
function pegote(c,t,du){const [fx,fy,ojos]=[...c.cara,c.ojos],q=1-Math.exp(-t*16)*Math.cos(t*22),cae=se(t,du-.45,du)*150,r=c.r*1.12;con(()=>{X.globalAlpha=1-se(t,du-.25,du);X.translate(fx,fy+cae);X.scale(q,q);
 const go=[[-r*.5,.9],[r*.08,1.3],[r*.55,.7]];for(const [w,k] of[[24,K],[14,CACA]])for(const [x,l] of go){const d=new Path2D();d.moveTo(x,r*.4);d.lineTo(x,r*(.62+l*.5*cl(t/2.5)));trazo(d,w,k);}
 for(const [g,k] of[[5.5,K],[0,CACA]])for(const [x,y,q] of BOLAS)bola(x*r,y*r,q*r+g,q*r+g,k);for(const [x] of go){const d=new Path2D();d.moveTo(x,r*.3);d.lineTo(x,r*.62);trazo(d,14,CACA);}
 bola(-r*.42,-r*.42,r*.2,r*.1,CACA2,0,-.6);bola(r*.5,r*.18,r*.1,r*.07,CACA2);
 // Ojos como platos: iguales para todos
 const pes=(t%1.7)>1.58?.1:1;for(const k of[-1,1])con(()=>{X.translate(k*r*.33,ojos-fy);X.scale(1,pes);bola(0,0,r*.27,r*.31,'#fffdf0',5);bola(Math.sin(T*3)*r*.07,0,r*.07,r*.07,K);});});}
// --- Dinero ---
const ACHIS=.75,ADIOS=1.15,HILO=3,FONT=1.7,PRECIO=12,FACTURA=120,MOCO='#9fd04a',PELO='#8a2f5c';
const moneda=(x,y,r,g=0)=>{const a=Math.max(.25,Math.abs(Math.cos(g)));bola(x,y,r*a,r,'#e0b83c',r*.28);bola(x-r*.2*a,y-r*.2,r*.35*a,r*.45,'#fbe68a');};
const billete=(x,y,k,rot)=>con(()=>{X.translate(x,y);X.rotate(rot);X.scale(k,k);for(const d of[8,0]){caja(-26+d*.4,-14+d,52,28,4,'#8fbf6a',4);}bola(0,0,8,8,'#d9efb8',3);});
/** Una cola peluda que hace cosquillas en la nariz. */
function cola(c,t,by){const [fx,fy]=c.cara,sube=se(t,0,.22)*(1-se(t,ACHIS,ACHIS+.22)),w=Math.sin(T*24)*9,x=mx(118,fx+26+w,sube),y=mx(by+90,fy+16+Math.cos(T*24)*5,sube),q=new Path2D();q.moveTo(118,by+80);q.bezierCurveTo(168,by-50,fx+120,y+70,x+12,y+6);trazo(q,30,K);trazo(q,19,ROSA);
 for(const [w2,k] of[[11,K],[5.5,PELO]])for(let i=0;i<9;i++){const a=-2.9+i*.36,l=26+rnd(i)*13,d=new Path2D();d.moveTo(x+10,y+4);d.quadraticCurveTo(x+Math.cos(a)*l*.6,y+Math.sin(a)*l*.6+4,x+Math.cos(a+w*.02)*l-6,y+Math.sin(a+w*.02)*l);trazo(d,w2,k);}}
/** El estornudo: monedas y mocos que salen de la nariz. */
function chorro(c,t){if(t<0||t>.9)return;const [fx,fy]=c.cara;for(let i=0;i<15;i++){const vx=-(120+rnd(i)*330),vy=-(210+rnd(i+20)*190)*(i%3?1:.5),x=fx-10+vx*t,y=fy+14+vy*t+620*t*t,r=i%3===0?9+rnd(i)*7:0;con(()=>{X.globalAlpha=cl((.9-t)*6);if(r)bola(x,y,r*1.25,r,MOCO,4,.5);else moneda(x,y,12,T*9+i);});}
 if(t<.28)for(const l of[-.35,-.05,.25]){const d=new Path2D();d.moveTo(fx-50,fy+20+l*60);d.lineTo(fx-95-t*160,fy+20+l*150);trazo(d,8,'#fff6d8');}
 const g=new Path2D();g.moveTo(fx-4,fy+14);g.quadraticCurveTo(fx-10,fy+34,fx-6,fy+40+30*cl(t*3));trazo(g,14,K);trazo(g,7,MOCO);}
/** Un dedo larguísimo hace de caña, con la moneda colgando de un pelo. */
function cana(c,t,by){const sube=se(t,0,.25)*(1-se(t,HILO-.25,HILO)),x=c.cebo*sube,y=-88-Math.abs(Math.sin(T*6.4))*34+(1-sube)*200,px=mx(140,x*.55+44,sube),py=mx(by+60,-206,sube),q=new Path2D();q.moveTo(148,by+70);q.bezierCurveTo(196,-90,150,-214,px,py);trazo(q,34,K);trazo(q,22,ROSA);const u=new Path2D();u.moveTo(px+13,py-3);u.lineTo(px-9,py+4);trazo(u,19,K);trazo(u,10,'#e9dca0');
 for(let i=0;i<2;i++){bola(156+i*8,by-24-i*40*sube,4,4,ROSA2);}const h=new Path2D();h.moveTo(px-8,py+4);h.quadraticCurveTo((px+x)/2-14,(py+y)/2,x,y-16);trazo(h,4,K);if(t<HILO-.2){moneda(x,y,19,T*5);const b=new Path2D();b.moveTo(x-10,y-24);b.lineTo(x-20,y-32);b.moveTo(x+10,y-24);b.lineTo(x+20,y-32);trazo(b,4,'#fff6d8');}}
/** El fontanero, alrededor del váter (que está en 0,0): pinzas, guante y ni rastro de factura. */
function fontanero(t){if(t<0||t>FONT)return;const P=[[0,-70,130],[.4,-6,-96],[.65,0,-22],[.8,0,-24],[1.1,-10,-104],[1.6,-72,120]];let x=P[0][1],y=P[0][2];for(let i=1;i<P.length;i++)if(t>=P[i-1][0]){const q=se(t,P[i-1][0],P[i][0]);x=mx(P[i-1][1],P[i][1],q);y=mx(P[i-1][2],P[i][2],q);}
 const lleva=t>.72,gx=x-6,gy=y-52;con(()=>{const clip=new Path2D();clip.rect(-400,-500,800,500+112);X.clip(clip);const q=new Path2D();q.moveTo(-76,130);q.bezierCurveTo(-112,20,-104,gy-40,gx-4,gy);trazo(q,34,K);trazo(q,23,ROSA);
  if(lleva)zurullo(x,y+20+Math.sin(T*30)*2,.62,Math.sin(T*18)*.14);
  // Las pinzas de cocina
  const ab=t<.66?12:7;for(const k of[-1,1]){const z=new Path2D();z.moveTo(gx+k*3,gy+4);z.quadraticCurveTo(gx+k*(ab+14),gy+26,x+k*ab,y+16);trazo(z,11,K);trazo(z,5,'#cfd6e6');}
  // El guante de fregar
  bola(gx,gy,19,17,'#ffd23f',5);for(const [a,b] of[[-15,9],[-5,14],[6,14],[15,8]])bola(gx+a,gy+b,6.5,8,'#ffd23f',4);const m=new Path2D();m.moveTo(gx-22,gy-10);m.lineTo(gx-6,gy-22);trazo(m,17,K);trazo(m,9,'#ffe37d');});}
const OJO=1.25,PAGA=.55,PROPINA=4;
/** Un ojo con legañas que no parpadea hasta que le pagan. */
function ojo(c,t,by){if(t<0||t>OJO)return;const [fx,fy]=c.cara,sube=se(t,0,.2)*(1-se(t,1,OJO)),x=118+Math.sin(T*3)*2,y=mx(by+80,Math.min(fy-6,by-92),sube),harto=t<PAGA+.12,cerca=harto?1+.1*se(t,.2,PAGA):1,q=new Path2D();q.moveTo(122,by+90);q.bezierCurveTo(168,by-10,150,y+80,x+6,y+38);trazo(q,34,K);trazo(q,22,ROSA);bola(143,by-22,4,4,ROSA2);bola(146,by-46,3.5,3.5,ROSA2);
 // El platillo, con lo que haya caído
 con(()=>{X.translate(34,by-9+60*(1-sube));bola(0,4,46,13,'#c9d3ea',5);bola(0,0,46,13,'#fffdf0',5);bola(0,1,27,7,null,2.5);if(t>PAGA+.2)for(const [a,b] of[[-13,-5],[9,-4],[-1,-11]])bola(a,b,12,7,'#e0b83c',3.5);});
 if(t>PAGA-.02&&t<PAGA+.24)for(let i=0;i<3;i++){const u=cl((t-PAGA-i*.03)/.18);moneda(mx(fx+6,24+i*10,u),mx(fy+44,by-14,u)-Math.sin(u*PI)*26,11,T*9+i);}
 con(()=>{X.translate(x,y);X.scale(cerca,cerca);bola(0,0,43,43,'#fffbe8',6);
  for(const a of[.5,1.25,2.1,2.8,3.7,5.6]){const v=new Path2D();v.moveTo(Math.cos(a)*39,Math.sin(a)*39);v.quadraticCurveTo(Math.cos(a+.3)*30,Math.sin(a+.3)*30,Math.cos(a)*23,Math.sin(a)*23);trazo(v,2.6,'#d8433f');}
  const mira=harto?-13:-9,baja=harto?3:15;bola(mira,baja,20,20,'#b8c92e',4.5);bola(mira-2,baja,harto?6:11,harto?15:12,K);bola(mira+5,baja-7,4,4,'#fff');
  // El párpado cae cuando ya ha cobrado
  const cae=harto?-.34:.12,pa=new Path2D();pa.arc(0,0,44,PI+cae*-1*0+.0-(cae+.3)*.5,(cae+.3)*.5);pa.quadraticCurveTo(0,mx(-46,6,(cae+.34)/.46),Math.cos(PI-(cae+.3)*-.5)*44,Math.sin((cae+.3)*.5)*44);pa.closePath();X.fillStyle=ROSA;X.fill(pa);trazo(pa,5,K);
  for(const [a,l] of[[-2.35,15],[-1.9,18],[-1.45,18],[-1,15]]){const h=new Path2D();h.moveTo(Math.cos(a)*45,Math.sin(a)*45);h.quadraticCurveTo(Math.cos(a)*(45+l*.6),Math.sin(a)*(45+l*.6),Math.cos(a+.16)*(45+l),Math.sin(a+.16)*(45+l));trazo(h,5,K);}
  for(const [a,b,r] of[[34,24,8],[24,34,6],[-37,19,6]])bola(a,b,r,r*.8,'#e6cf5a',3.5);});}
// --- Chapuza: todo empieza con un fallo, que deja un pegote quemado en el mostrador ---
const DESASTRE=[62,-20],LANZA=.42,ARTE=3,CASTIGO=.15,cuando=f=>f.arte?1.05:.25,acaba=f=>f.llevar?cuando(f)+.8:1.15;
const quemado=(x,y,k=1,rot=0)=>con(()=>{X.translate(x,y);X.rotate(rot);X.scale(k,k);for(const [g,c] of[[5,K],[0,'#4a2c1c']]){bola(0,8,24+g,17+g,c);bola(-13,-7,14+g,13+g,c);bola(12,-9,15+g,14+g,c);bola(0,-16,13+g,12+g,c);}
 for(const d of['M-20 4 L-8 -2 L-2 8 L10 2','M6 -18 L12 -8 L22 -6'])trazo(new Path2D(d),4,'#ff8a2b');bola(-8,-16,4,2.5,'#7d5238',0,-.5);});
const humo=(x,y)=>{for(let i=0;i<3;i++){const u=(T*.9+i/3)%1;con(()=>{X.globalAlpha=(1-u)*.75;bola(x+Math.sin(u*7+i*2)*9,y-24-u*62,7+u*13,7+u*12,'#6f6a7c');});}};
/** El calcetín, encasquetado hasta la barbilla. `y` es la altura de la boca. */
function calcetin(x,y,r){con(()=>{X.translate(x,y);const w=r*1.06,h=r*1.95,q=new Path2D();q.moveTo(-w,0);q.bezierCurveTo(-w*1.12,-h*.5,-w*.9,-h*.9,-w*.35,-h*1.04);q.bezierCurveTo(w*.1,-h*1.3,w*1.1,-h*1.32,w*1.62,-h*1.02);q.bezierCurveTo(w*2.05,-h*.8,w*1.75,-h*.58,w*1.35,-h*.66);q.bezierCurveTo(w*1.05,-h*.7,w*1.06,-h*.5,w,0);q.quadraticCurveTo(0,r*.3,-w,0);q.closePath();
 trazo(q,11,K);X.fillStyle='#efe6cf';X.fill(q);con(()=>{X.clip(q);for(const [y0,k] of[[.42,'#c8473a'],[.58,'#3f7f86'],[.74,'#c8473a']]){X.fillStyle=k;X.fillRect(-w*1.4,-h*y0,w*2.5,h*.085);}bola(w*1.72,-h*.84,r*.62,r*.62,'#c8473a',5);bola(-w*.5,-h*1.02,r*.5,r*.4,'#c8473a',5,-.5);X.fillStyle='#e0d4b4';X.fillRect(-w*1.4,-h*.2,w*2.8,h*.4);for(let i=-4;i<5;i++)trazo(new Path2D(`M${i*w*.24} ${-h*.18}V${h*.2}`),3.5,'#b9a980');bola(w*.45,-h*.3,r*.24,r*.1,'#cdb97f');trazo(q,5.5,K);});
 // La nariz, que se marca por dentro, y un tomate con el dedo que ya no está
 bola(-r*.08,-r*.95,r*.17,r*.21,'#efe6cf',3.5);bola(w*1.62,-h*.95,r*.14,r*.11,'#4a1c22',3.5);});
 for(let i=0;i<3;i++){const u=(T*.6+i/3)%1,z=new Path2D();con(()=>{X.globalAlpha=Math.sin(u*PI)*.95;const a=x-r*1.25+i*r*1.25,b=y-r*2.5-u*26;z.moveTo(a,b);z.quadraticCurveTo(a+9,b-8,a,b-16);z.quadraticCurveTo(a-9,b-24,a,b-32);trazo(z,8,K);trazo(z,4,'#a9d84f');});}}
/** El pie que trae el calcetín puesto y se va sin él. */
function pie(c,t,by){if(t>.85)return;const [fx,fy]=c.cara,r=c.r,sube=se(t,0,.22)*(1-se(t,.52,.85)),baja=se(t,.24,.38),x=mx(-112,fx-6,sube),y=mx(by+110,fy-r*1.5-(1-baja)*70,sube)-(t>.4?se(t,.4,.52)*46:0),q=new Path2D();q.moveTo(-122,by+90);q.bezierCurveTo(-190,by-90,x-80,y-84,x,y-18);trazo(q,38,K);trazo(q,26,ROSA);for(let i=0;i<4;i++){const a=new Path2D(),h=-60-i*22*sube;a.moveTo(-150-i*2,by+h);a.lineTo(-163-i*2,by+h-7);trazo(a,3.5,K);}
 if(t<.38)calcetin(x,y+r*1.5,r*.98);else{for(const [g,k] of[[5,K],[0,ROSA]]){bola(x+8,y+4,34+g,20+g,k);for(let i=0;i<5;i++)bola(x-22+i*14,y+21+(i===0?3:0),(i===0?9:7)+g,(i===0?11:9)+g,k);}for(let i=0;i<5;i++)bola(x-22+i*14,y+27,4,3,'#e9dca0');bola(x+22,y,4,4,ROSA2);}}
/** Una nariz con monóculo que entiende de arte. */
function nariz(c,t,by,traga){if(t<0||t>1.05)return;const sube=se(t,0,.2)*(1-se(t,.86,1.05)),huele=t>.22&&t<.62?Math.sin((t-.22)*48)*.5+.5:0,paga=se(t,.62,.68)*(1-se(t,.74,.84)),q=new Path2D(),x=122-paga*6,y=mx(by+110,by-62,sube);q.moveTo(136,by+90);q.bezierCurveTo(176,by,160,y-10,x+14,y-34);trazo(q,40,K);trazo(q,28,ROSA);
 if(huele>0)for(let i=0;i<3;i++){const u=(t*4+i/3)%1,l=new Path2D(),a=mx(70+i*8,x-16,u),b=mx(by-50-i*6,y+22,u);l.moveTo(a,b);l.quadraticCurveTo(a+8,b-9,a+17,b-6);trazo(l,4,'#fff6d8');}
 con(()=>{X.translate(x,y);X.rotate(-.24-paga*.25);X.scale(1+huele*.07+paga*.12,1-huele*.05+paga*.05);const n=new Path2D('M-16 -66 C-24 -30 -36 -14 -46 6 C-62 34 -34 48 -18 36 C-8 48 12 48 22 36 C42 46 62 28 46 4 C32 -16 24 -34 18 -66 C10 -78 -8 -78 -16 -66 Z');trazo(n,11,K);X.fillStyle=ROSA;X.fill(n);bola(-8,-16,6,16,'#ffc0d3',0,.1);
  for(const k of[-1,1]){const ab=1+huele*.35+paga*.6;bola(k*21,24,11*ab,8*ab,'#5b1730',4);for(let i=0;i<3;i++){const h=new Path2D();h.moveTo(k*21-6+i*6,28);h.lineTo(k*21-9+i*8+Math.sin(T*20+i)*2,42);trazo(h,3,K);}}
  bola(26,-8,6,6,ROSA2);bola(24,-10,2,2,'#ffd3e0');
  // Monóculo con cadenita
  const ca=new Path2D();ca.moveTo(-32,-38);ca.quadraticCurveTo(-60,-8,-40,14);trazo(ca,3.5,'#e0b83c');bola(-15,-46,19,19,'#cfe9ffb0');X.beginPath();X.arc(-15,-46,19,0,7);X.lineWidth=11;X.strokeStyle=K;X.stroke();X.lineWidth=5;X.strokeStyle='#e0b83c';X.stroke();const br=new Path2D('M-24 -50 L-14 -58');trazo(br,4,'#fff');});
 if(t>.64&&t<1)for(let i=0;i<3;i++){const u=(t-.64-i*.03)/.34;if(u>0&&u<1)moneda(x-30-u*(50+i*34),y+18-Math.sin(u*PI)*(48+i*12)+u*34,12,T*9+i);}}
/** Un culazo de los que hacen historia. */
function culo(t,by){if(t<0||t>.8)return;const sube=se(t,0,.18)*(1-se(t,.6,.8)),atras=se(t,.18,.34)*(1-se(t,.36,LANZA)),da=se(t,.36,LANZA)*(1-se(t,.5,.62)),x=-14-atras*34+da*44,y=mx(by+80,by-40,sube);con(()=>{X.translate(x,y);X.rotate(-.1-atras*.22+da*.3);X.scale(1+da*.12-atras*.06,1-da*.08+atras*.06);
  for(const [g,k] of[[5.5,K],[0,ROSA]]){bola(-25,0,33+g,36+g,k,0,.12);bola(25,0,33+g,36+g,k,0,-.12);bola(0,24,40+g,24+g,k);}
  const r=new Path2D('M0 -30 C-5 -10 5 8 0 30');trazo(r,6,K);bola(-34,-14,8,5,'#ffc0d3',0,-.6);bola(-14,14,4.5,4.5,ROSA2);bola(36,8,4.5,4.5,ROSA2);bola(30,-16,3.5,3.5,ROSA2);
  const w=Math.sin(T*15)*6,z=new Path2D();z.moveTo(-3,20);z.lineTo(9,18);z.quadraticCurveTo(20+w,38,10+w,58);z.lineTo(-4+w,56);z.quadraticCurveTo(6+w,38,-3,20);X.fillStyle='#fffdf0';X.fill(z);trazo(z,4,K);});
 if(t>.36&&t<.52)for(const a of[-.7,-.2,.3]){const l=new Path2D();l.moveTo(58+Math.cos(a)*22,by-28+Math.sin(a)*22);l.lineTo(58+Math.cos(a)*52,by-28+Math.sin(a)*52);trazo(l,8,'#fff6d8');}}
/** El fallo de un cliente: el pegote y lo que hagan con él las cartas de `fx`. */
function fallo(c,by){const t=T-c.falla,f=c.fx,tl=cuando(f);if(f.calc)pie(c,t,by);if(f.llevar)culo(t-tl,by);
 let [x,y]=DESASTRE,k=se(t,0,.12)*(1+.25*Math.sin(cl(t/.22)*PI)),r=0;y+=by;if(f.llevar){if(t>tl+LANZA)k=0;}else if(f.arte){const u=se(t,.78,.92);x=mx(x,104,u);y=mx(y,by-40,u);k*=1-u*.96;r=u*4;if(u>=1)k=0;}else k*=1-se(t,.9,1.15);
 if(k>0){humo(x,y);quemado(x,y,k,r);}if(f.arte)nariz(c,t-.1,by);}
const libre=c=>!c.buche&&!c.est&&!c.hilo&&!c.come;
/** Un cliente y lo que lleve encima, en medidas de su dibujo. El suelo es y=0 y `by` el borde del mostrador. */
function dibuja(c,by){const [q,o,j]=CARA[c.quien],ly=-c.sube,b=c.tieso?0:Math.sin(T*2.4+c.id)*3;c.r=c.quien==='hamster'?56:c.quien==='abuela'?50:42;c.cara=[q-132,o-216+ly+b];c.ojos=j-216+ly+b;
 const tm=c.mano?T-c.mano:9,gol=tm>.27&&tm<.6?Math.sin((tm-.27)*26)*.09:0,tb=c.buche?T-c.buche:-1,hun=c.buche?tragado(tb):0,sale=c.vuelve?T-c.vuelve:9,te=c.est?T-c.est:-1,th=c.hilo?T-c.hilo:-1,to=c.ojo?T-c.ojo:-1,susto=to>.18&&to<.95,bote=sale<.7?(1-se(sale,0,.12))*200-Math.sin(cl(sale/.5)*PI)*34:0;c.hun=hun;
 if(hun>=1){morros(by,se(tb,TRAGA,TRAGA+.18),se(tb,TRAGA+DENTRO-.22,TRAGA+DENTRO-.06));return;}
 con(()=>{X.translate(0,hun*240+bote);if(th>=0){const v=se(th,0,.2)*(1-se(th,HILO-.2,HILO));c.cebo=Math.sin(T*3.2+c.id)*92;c.va=Math.sin(T*3.2+c.id-.6)*56*v;c.agacha=v;}else c.va=c.agacha=0;X.scale(1-.35*hun,1+.12*hun);
 con(()=>{X.translate(c.va,ly+b+c.agacha*(34+Math.abs(Math.sin(T*9))*-12));X.rotate(-gol+(th>=0?(c.cebo-c.va)*.0035:0)+(susto?-.07+Math.sin(T*55)*.012:0)+(te>=0?(te<ACHIS?.16*se(te,.15,ACHIS)+Math.sin(T*60)*.012:-.34*Math.exp(-(te-ACHIS)*7)):0));if(c.p<.15&&!c.tieso&&!c.buche)X.translate(Math.sin(T*50)*2,0);X.drawImage(I[c.quien+'_'+(c.tieso||susto?'alterado':c.sale||c.hilo||c.come&&T>c.come||te>ACHIS?'contento':animo(c.p))],-132,-216);});
 if(c.calc&&(!c.falla||T-c.falla>.38||!c.fx.calc))calcetin(c.cara[0],c.cara[1]+c.r*.92,c.r);if(c.mancha)mancha(c.cara[0]+20,c.cara[1]+12);if(c.baba)baba(c);if(c.buche)lengua(c,tb,by,ly+b);if(c.pega)pegote(c,T-c.pega,c.dura);if(c.mano)brazo(c,tm,by);if(te>=0){if(te<ACHIS+.22)cola(c,te,by);chorro(c,te-ACHIS);}if(th>=0)cana(c,th,by);if(to>=0){if(susto)for(let i=0;i<3;i++){const u=(to*1.7+i*.33)%1;bola(c.cara[0]-46+i*14-u*16,c.cara[1]-44+u*40,5,8,'#a9dcff',3);}ojo(c,to,by);}if(c.falla)fallo(c,by);});
 if(sale<.35)morros(by,1-se(sale,.12,.35),1-se(sale,.05,.3));}
const grieta=(x,y,k,a,ky=1)=>{if(a<=0)return;con(()=>{X.translate(x,y);X.scale(k*a,k*ky*Math.min(1,a*1.4));const p=new Path2D('M-58 0 L-34 -9 L-14 -4 L6 -12 L28 -5 L60 1 L34 10 L10 6 L-12 13 L-36 6 Z');X.scale(1.1,1.35);trazo(p,17,K);trazo(p,9,'#ff6fd0');X.fillStyle='#2a0b2c';X.fill(p);});};
function grietas(c,x,y,k){const te=c.est?T-c.est:9,th=c.hilo?T-c.hilo:9;if(c.falla){const t=T-c.falla,f=c.fx,g=(a,z,dx,w,ky=1)=>{if(t>a&&t<z)grieta(x+dx*k,y+6*k,k*w,se(t,a,a+.08)*(1-se(t,z-.12,z)),ky);};if(f.calc)g(0,.85,-122,1);if(f.arte)g(.1,1.15,136,1);if(f.llevar)g(cuando(f),cuando(f)+.8,-10,1.35,.5);}const to=c.ojo?T-c.ojo:9;if(to>=0&&to<OJO)grieta(x+118*k,y+6*k,k,se(to,0,.08)*(1-se(to,OJO-.12,OJO)));if(te<ACHIS+.25)grieta(x+118*k,y+6*k,k,se(te,0,.08)*(1-se(te,ACHIS+.1,ACHIS+.25)));if(th<HILO)grieta(x+148*k,y+6*k,k,se(th,0,.08)*(1-se(th,HILO-.15,HILO)));const tm=c.mano?T-c.mano:9;if(tm<dm)grieta(x+112*k,y+6*k,k,se(tm,0,.08)*(1-se(tm,.85,dm)));const tb=c.buche?T-c.buche:0;if(tb&&tb<TRAGA)grieta(x-116*k,y+6*k,k,se(tb,0,.08)*(1-se(tb,.5,TRAGA)));if(tb>TRAGA*.6)grieta(x,y+8*k,k*1.75,se(tb,TRAGA*.6,TRAGA),.42);if(c.vuelve&&T-c.vuelve<.4)grieta(x,y+8*k,k*1.75,1-se(T-c.vuelve,.2,.4),.42);}
const zurullo=(x,y,k,rot)=>con(()=>{X.translate(x,y);X.rotate(rot);X.scale(k,k);for(const [g,c] of[[5,K],[0,CACA]]){bola(0,20,34+g,14+g,c);bola(0,2,24+g,13+g,c);bola(2,-14,13+g,12+g,c);}bola(-8,-2,3,3,CACA2);for(const s of[-1,1]){bola(s*9,2,6,7,'#fff',3);bola(s*9,3,2.4,2.4,K);}});
// --- La partida de mentira ---
const CARTAS=[{id:'mano',n:'Mano sin lavar',t:'Cada vez que sirves a alguien, algo consuela al más desesperado. No preguntes dónde ha estado.',tipo:'Sencilla',f:'#f7dcc0'},
 {id:'buche',n:'Al buche',t:'Cuando alguien se pone rojo, algo se lo traga. Lo escupe a los 5 segundos, babeado e igual de harto.',tipo:'Sencilla',f:'#f7dcc0'},
 {id:'salpica',n:'Salpicadura',t:'Cuando alguien cae al váter, salpica. Durante 5 segundos nadie se atreve ni a respirar.',tipo:'Fuerte',f:'#e9b45c'},
 {id:'estornudo',n:'Estornudo de oro',t:'Si sirves a alguien que está rojo, algo le hace cosquillas en la nariz y estornuda el doble de monedas.',tipo:'Sencilla',f:'#f7dcc0',c:'Dinero'},
 {id:'hilo',n:'Moneda con hilo',t:'Cada cliente nuevo se entretiene 3 segundos persiguiendo una moneda. Al final se la queda.',tipo:'Sencilla',f:'#f7dcc0',c:'Dinero'},
 {id:'ojo',n:'Ojo al platillo',t:'Cada cliente nuevo deja propina nada más llegar. Alguien lo está mirando.',tipo:'Sencilla',f:'#f7dcc0',c:'Dinero'},
 {id:'fontanero',n:'Fontanero en negro',t:'Cuando juntas '+FACTURA+' monedas, se las cobra y saca un zurullo del váter. Sin factura.',tipo:'Fuerte',f:'#e9b45c',c:'Dinero'},
 {id:'calcetin',n:'Calcetín en la cabeza',t:'El primer fallo de cada pedido no cuenta. El cliente no lo ha visto. Lo ha olido.',tipo:'Sencilla',f:'#f7dcc0',c:'Chapuza'},
 {id:'arte',n:'Arte moderno',t:'Cada vez que fallas, alguien te compra el desastre por unas monedas.',tipo:'Sencilla',f:'#f7dcc0',c:'Chapuza'},
 {id:'llevar',n:'Para llevar',t:'El primer fallo de cada pedido se lo come el más desesperado, de un culazo. Paga la mitad y se va.',tipo:'Fuerte',f:'#e9b45c',c:'Chapuza'}].filter(d=>VER.includes(d.id));
const SITIO=[190,420,650,880],BASE=188,SUELO=160,ESC=.667,CONG=5;
const MODO={mano:{on:['mano'],dura:18,p:[.85,.75,.5,.6]},buche:{on:['buche'],dura:12,p:[.8,.6,.2,.5]},dos:{on:['mano','buche'],dura:8,p:[.9,.7,.5,.35]},salpica:{on:['salpica'],dura:12.5,p:[.8,.55,.6,.13]},todas:{on:['mano','buche','salpica'],dura:7,p:[.9,.7,.5,.35]},estornudo:{on:['estornudo'],dura:10,p:[.25,.5,.75,.6]},hilo:{on:['hilo'],dura:11,p:[.8,.6,.45]},fontanero:{on:['fontanero'],dura:8,p:[.8,.3,.2,.5],oro:96},ojo:{on:['ojo'],dura:12,p:[.85,.65]},dinero:{on:['estornudo','ojo','fontanero'],dura:9,p:[.4,.5,.2],oro:84},calcetin:{on:['calcetin'],dura:15,p:[.8,.9,.7],falla:1},arte:{on:['arte'],dura:15,p:[.9,.8,.7],falla:1},llevar:{on:['llevar'],dura:12,p:[.9,.6,.3,.7],falla:1},chapuza:{on:['calcetin','arte','llevar'],dura:11,p:[.9,.6,.3,.7],falla:1},nada:{falla:VER.includes('arte'),on:[],dura:7,p:[.9,.7,.5,.35]}};
let S,modo=INICIO,auto=true,ids=0;
const nuevoCliente=(p=1)=>{const libres=QUIENES.filter(q=>!S.cola.some(c=>c.quien===q)&&q!==S.ultimo),quien=libres[Math.floor(rnd(++ids*3.1)*libres.length)];S.ultimo=quien;return{id:ids,quien,p,x:1080,sube:(1-p)*50,nace:T};};
function empieza(m=modo){modo=m;const c=MODO[m];S={cola:[],fuera:[],vuelan:[],gritos:[],on:new Set(c.on),dura:c.dura,cong:0,vater:0,oro:c.oro??0,font:0,sirve:T+2.2,llega:0,salta:{},fin:0,golpe:-9,falla:c.falla,tiembla:0,servidos:0};c.p.forEach((p,i)=>{const n=nuevoCliente(p);n.x=SITIO[i];S.cola.push(n);});document.querySelectorAll('nav [data-m]').forEach(b=>b.classList.toggle('puesto',b.dataset.m===m));}
const grito=(t,x,y,f,c)=>S.gritos.push({t,x,y,f,c,desde:T,rot:(rnd(T*9)-.5)*.16});
function sirve(c){if(!libre(c))return;if(S.on.has('estornudo')&&c.p<ROJO){c.est=T;S.salta.estornudo=T;nota(700,.5,.05,.1,1500);return;}despide(c,PRECIO);}
const PLAN=[1,0,2,1,1];
function falla(c){if(c.falla&&T-c.falla<acaba(c.fx))return;const primero=!c.fallos;c.fallos=(c.fallos??0)+1;c.falla=T;c.lanzado=c.cobrado=0;const d=[...S.cola].filter(o=>o!==c&&libre(o)).sort((a,b)=>a.p-b.p)[0];c.fx={calc:primero&&S.on.has('calcetin'),arte:S.on.has('arte'),llevar:primero&&S.on.has('llevar')&&!!d};
 grito('¡FALLO!',c.x+30,196,42,'#ff8a6b');nota(260,.3,.1,0,90);if(c.fx.calc){c.calc=1;c.fallos=.5;S.salta.calcetin=T;setTimeout(()=>plaf(.25),380);}else c.p-=CASTIGO;if(c.fx.arte)S.salta.arte=T;if(c.fallos>=3)c.p=0;}
function despide(c,paga){c.falla=0;S.cola.splice(S.cola.indexOf(c),1);c.sale=T;c.pega=0;S.fuera.push(c);S.servidos++;S.oro+=paga;nota(988,.15);nota(1318,.25,.08,.07);S.llega=S.llega||T+.7;
 if(S.on.has('mano')){const d=S.cola.filter(libre).sort((a,b)=>a.p-b.p)[0];if(d){d.mano=T+.12;d.espera=1;S.salta.mano=T;}}}
function pierde(c){S.cola.splice(S.cola.indexOf(c),1);S.llega=S.llega||T+1.1;c.pega=0;S.vuelan.push({que:'caca',x:c.x,y:90,tx:1195,ty:300,desde:T,du:.75});nota(300,.5,.1,0,90);}
function cae(){S.vater++;S.golpe=T;S.tiembla=5;suena('plop',.8,.6);if(S.vater>=5){S.fin=T;grito('¡A LA MIERDA!',560,330,96,'#ffd86a');suena('cisterna',.7,.8);return;}
 if(S.on.has('salpica')){S.salta.salpica=T;S.tiembla=13;suena('pedo',.75,.7);grito('¡PLOOOF!',1010,215,62,'#e0a35a');S.cong=T+CONG+.4;S.cola.forEach((c,i)=>{if(c.buche)return;c.tieso=1;for(let j=0;j<4;j++)S.vuelan.push({que:'gota',r:[13,8,6,5][j],x:1195,y:290,tx:c.x+(j?rnd(i*7+j)*70-35:0),ty:80+(j?rnd(i+j*5)*50-25:0),desde:T+j*.03,du:.4+i*.02,da:j?0:c});});}}
function mueve(dt){if(S.fin){if(T-S.fin>2.6)empieza();return;}const hielo=T<S.cong;
 if(!hielo)for(const c of S.cola)if(c.tieso){c.tieso=0;}
 S.cola.forEach((c,i)=>{if(c.ojo&&T>c.ojo&&!c.mirado){c.mirado=1;S.salta.ojo=T;nota(130,.35,.1,0,95);}if(c.ojo&&T-c.ojo>PAGA+.15&&!c.dio){c.dio=1;S.oro+=PROPINA;grito('+'+PROPINA,c.x+26,196,40,'#ffd86a');for(let j=0;j<3;j++)nota(1700+j*240,.14,.06,j*.06);S.vuelan.push({que:'moneda',x:c.x+20,y:140,tx:1084,ty:41,desde:T+.3,du:.5});}c.x+=(SITIO[i]-c.x)*(1-Math.exp(-dt*7));if(c.buche){if(hielo&&T-c.buche>TRAGA+.3)c.buche+=dt;if(T-c.buche>=TRAGA+DENTRO){c.buche=0;c.vuelve=T;c.baba=1;grito('¡PTUÉ!',c.x+14,196,44,'#c9f2e2');suena('plop',.7,1.3);nota(500,.18,.12,0,140);}}else if(c.come){if(T-c.come>.42)c.ido=2;}else if(c.est){const t=T-c.est;if(t>ACHIS&&!c.achis){c.achis=1;S.tiembla=7;grito('¡ACHÍS!',c.x-6,200,50,'#d6f07a');plaf(.4);nota(900,.2,.12,0,160);for(let i=0;i<6;i++){nota(1200+i*160,.16,.05,.1+i*.06);S.vuelan.push({que:'moneda',x:c.x-20,y:80,tx:1084,ty:41,desde:T+.15+i*.07,du:.55});}}if(t>ADIOS){c.est=0;c.ido=1;}}else if(c.hilo){c.p=1;if(T-c.hilo>HILO){c.hilo=0;c.va=0;S.oro=Math.max(0,S.oro-3);grito('¡MÍA!',c.x,200,40,'#ffd86a');nota(1318,.2,.1);}}else if(!hielo)c.p-=dt/S.dura;
  if(c.espera&&T-c.mano>.28){c.espera=0;c.mancha=1;c.p=Math.min(1,Math.max(0,c.p)+.35);plaf();c.golpe=T;}
  if(c.p<ROJO&&!c.espera&&!hielo&&S.on.has('buche')&&!c.baba&&!S.cola.some(o=>o.buche)){c.buche=T;c.mano=0;S.salta.buche=T;grito('¡GLUP!',c.x+10,196,46,'#ff9db4');nota(200,.2,.14,0,700);nota(420,.22,.18,.4,90);}
  c.sube+=((1-cl(c.p))*50-c.sube)*(1-Math.exp(-dt*9));});
 for(const c of S.cola.filter(c=>c.ido))despide(c,c.ido===2?PRECIO/2:PRECIO*2);
 for(const c of S.cola)if(c.falla){const t=T-c.falla,f=c.fx;if(f.arte&&t>.76&&!c.cobrado){c.cobrado=1;S.oro+=ARTE;grito('¡ARTE! +'+ARTE,c.x+70,196,38,'#ffd86a');for(let j=0;j<3;j++)nota(1700+j*240,.14,.06,j*.06);S.vuelan.push({que:'moneda',x:c.x+70,y:110,tx:1084,ty:41,desde:T+.1,du:.6});}
  if(f.llevar&&t>cuando(f)+LANZA&&!c.lanzado){c.lanzado=1;const d=S.cola.filter(o=>o!==c&&libre(o)&&!(o.falla&&T-o.falla<1)).sort((a,b)=>a.p-b.p)[0];S.salta.llevar=T;S.tiembla=6;suena('pedo',.5,1.5);if(d){d.come=T+.45;d.p=Math.max(d.p,.05);grito('¡CULAZO!',c.x+20,196,46,'#ff9db4');S.vuelan.push({que:'quemado',x:c.x+42,y:140,tx:d.x+(d.cara?.[0]??0)*ESC,ty:BASE+((d.cara?.[1]??-100)+16)*ESC,desde:T,du:.45,boca:d});}}
  if(t>acaba(f))c.falla=0;}
 for(const c of S.cola.filter(c=>c.p<=0&&!c.espera&&!c.est&&!c.come&&!(c.falla&&T-c.falla<acaba(c.fx))))pierde(c);
 if(S.font&&T-S.font>.72&&!S.saca){S.saca=1;S.vater--;S.golpe=T;suena('plop',.7,1.1);}
 if(S.font&&T-S.font>FONT)S.font=0;
 if(!S.font&&!S.fin&&S.on.has('fontanero')&&S.vater>0&&S.oro>=FACTURA){S.font=T;S.saca=0;S.oro-=FACTURA;S.salta.fontanero=T;grito('−'+FACTURA,1175,138,46,'#b7e08a');for(let i=0;i<4;i++)S.vuelan.push({que:'billete',x:1150,y:50,tx:1125,ty:400,desde:T+.75+i*.12,du:.6});nota(240,.12,.12);nota(190,.2,.12,.14);}
 S.fuera=S.fuera.filter(c=>T-c.sale<.6);
 for(const v of S.vuelan)if(T-v.desde>=v.du&&!v.ya){v.ya=1;if(v.que==='caca')cae();else if(v.boca){plaf(.25);grito('¡ÑAM!',v.boca.x+8,196,42,'#fff6d8');}else if(v.da&&S.cola.includes(v.da)){v.da.pega=T;v.da.dura=S.cong-T;plaf(.2);}}
 S.vuelan=S.vuelan.filter(v=>!v.ya);
 if(S.llega&&T>S.llega&&!hielo){const n=nuevoCliente();S.cola.push(n);if(S.on.has('ojo'))n.ojo=T+.4;if(S.on.has('hilo')){n.x=SITIO[S.cola.length-1]+60;n.hilo=T;S.salta.hilo=T;nota(1568,.18,.06);nota(2093,.2,.05,.09);}S.llega=S.cola.length<4?T+.8:0;}
 if(auto&&S.falla&&T>S.sirve&&S.cola.some(libre)){const c=S.cola.find(libre);c.plan??=PLAN[S.servidos%PLAN.length];c.van??=0;if(c.van<c.plan){c.van++;falla(c);S.sirve=T+2.3;}else{sirve(c);S.sirve=T+1.7;}}
 else if(auto&&T>S.sirve&&S.cola.some(libre)){sirve(S.cola.find(c=>c.baba)??S.cola.find(libre));S.sirve=T+3.3;}}
// --- Las cartas, con su escena en bucle ---
const MUESTRA={mano:{quien:'abuela',id:1},buche:{quien:'caballero',id:2},salpica:{quien:'monja',id:3},estornudo:{quien:'luchador',id:4},hilo:{quien:'hamster',id:5},ojo:{quien:'monja',id:7},calcetin:{quien:'abuela',id:8},arte:{quien:'alien',id:9},llevar:{quien:'gallina',id:10},fontanero:{quien:'abuela',id:6}},CX=i=>556-(CARTAS.length*358-26)/2+i*358,CY=196,CW=332,CH=506;
function muestra(k){const c=MUESTRA[k],t=T%(k==='buche'?4.6:3.6),s=T-t;c.mano=c.buche=c.pega=c.vuelve=c.baba=c.est=c.hilo=c.ojo=c.falla=c.calc=0;c.mancha=0;c.tieso=0;c.p=.12;c.sube=50;
 if(k==='mano'){if(t>.5)c.mano=s+.5;if(t>.78){c.mancha=1;c.p=.7;c.sube=50-36*se(t,.78,1.1);}}
 if(k==='buche'){c.sube=44;if(t>.4&&t<2.6)c.buche=t<1.5?s+.4:s+2.6-TRAGA-DENTRO;if(t>=2.6){c.vuelve=s+2.6;c.baba=1;c.p=.25;c.sube=37;}}
 if(k==='estornudo'){c.sube=40;if(t>.4)c.est=s+.4;}
 if(k==='calcetin'||k==='arte'||k==='llevar'){c.p=.5;c.sube=8;c.fx={calc:k==='calcetin',arte:k==='arte',llevar:k==='llevar'};if(t>.5){c.falla=s+.5;c.calc=k==='calcetin';if(t-.5>acaba(c.fx)+.1)c.falla=0;}}
 if(k==='ojo'){c.p=1;c.sube=0;if(t>.6)c.ojo=t<1.45?s+.6:t<2.6?T-.86:s+2.6-.86;}
 if(k==='hilo'){c.p=1;c.sube=0;c.hilo=T-.5-t*.4;}
 if(k==='salpica'){c.p=.5;c.sube=26;if(t>.6){c.tieso=1;c.pega=s+.6;c.dura=2.8;}}return c;}
function carta(d,i){const on=S.on.has(d.id),sa=T-(S.salta[d.id]??-9),z=sa<.6?1+.06*Math.sin(sa/.6*PI):1;con(()=>{X.translate(CX(i)+CW/2,CY+CH/2);X.scale(z,z);X.translate(-CW/2,-CH/2);
 caja(0,0,CW,CH,20,d.f,6);if(sa<1)caja(-3,-3,CW+6,CH+6,23,null,8,`rgba(255,226,110,${1-sa})`);
 con(()=>{const p=new Path2D();p.roundRect(16,16,CW-32,258,12);X.clip(p);X.drawImage(I.fondo,480,0,300,160,16,16,CW-32,205);if(d.id==='fontanero'){const t=T%3.4-.6;X.drawImage(I.fondo,300,160,300,60,16,222,CW-32,60);con(()=>{X.translate(CW/2+22,190);X.scale(1.12,1.12);X.scale(1.25,1.25);X.drawImage(I.vater,-46,-53);X.scale(.8,.8);X.translate(-6,-4);grieta(-76,64,1.1,1,.6);con(()=>{const q=new Path2D();q.rect(-400,-500,800,566);X.clip(q);fontanero(t);});if(t>.7&&t<1.5)billete(mx(90,-76,se(t,.7,1.4)),mx(-120,50,se(t,.7,1.4)),1,t*3);});return;}const c=muestra(d.id),h={hilo:[.8,26],ojo:[.86,38],calcetin:[.8,-14],arte:[.84,34]}[d.id]??[.98,4],k=h[0],x=CW/2-h[1],y=284;
  if(d.id==='salpica'&&T%3.6<.6){const q=cl((T%3.6-.25)/.35);if(q>0){dib();bola(mx(330,x,q),mx(60,120,q)-Math.sin(q*PI)*40,20,17,CACA,6);}else dib();}else dib();
  function dib(){con(()=>{X.translate(x,y);X.scale(k,k);dibuja(c,(225-y)/k);});X.drawImage(I.fondo,300,160,300,60,16,222,CW-32,60);grietas(c,x,226,k);}});
 caja(16,16,CW-32,258,12,null,5);X.fillStyle=K;X.textAlign='center';X.textBaseline='middle';X.font=(d.n.length>16?33:37)+'px R';X.fillText(d.n,CW/2,310);X.font='20px Ba';const l=[];let s='';for(const p of d.t.split(' ')){const n=s?s+' '+p:p;if(X.measureText(n).width>CW-44&&s){l.push(s);s=p;}else s=n;}l.push(s);l.forEach((t,j)=>X.fillText(t,CW/2,352+j*25));
 caja(CW/2-96,CH-44,192,30,15,({Dinero:'#c98f1f',Chapuza:'#b5483a'})[d.c]??'#4fa3a5',4);X.fillStyle='#fff';X.font='18px Ba';X.fillText((d.c??'Calma')+' · '+d.tipo,CW/2,CH-28);if(!on){caja(0,0,CW,CH,20,'#12152fcc',0);letras('Apagada',CW/2,CH/2-20,40,'#cdd8ff');letras('Toca para ponerla',CW/2,CH/2+24,24,'#cdd8ff');}});}
function pinta(){X.setTransform(1,0,0,1,0,0);X.globalAlpha=1;S.tiembla*=.9;X.translate(Math.sin(T*71)*S.tiembla,Math.cos(T*83)*S.tiembla);X.drawImage(I.fondo,0,0);X.fillStyle='#f7dcc0';X.fillRect(1140,26,70,32);X.fillStyle=K;X.font='32px R';X.textAlign='center';X.textBaseline='middle';X.fillText(S.oro,1175,43);
 const uno=(c,dy=0)=>con(()=>{X.translate(c.x,BASE+dy);X.scale(ESC,ESC);dibuja(c,(SUELO-BASE)/ESC);});
 con(()=>{X.beginPath();X.rect(-20,-20,W+40,SUELO+20);X.clip();for(const c of S.fuera){const q=(T-c.sale)/.6;X.globalAlpha=1-q;uno(c,-q*130);X.globalAlpha=1;}
  // Quien esté con algo encima, el último: nadie lo tapa
  for(const c of [...S.cola].sort((a,b)=>(a.buche||a.est||a.hilo||a.ojo||a.falla||a.mano||0)-(b.buche||b.est||b.hilo||b.ojo||b.falla||b.mano||0)))uno(c);});
 for(const c of S.cola)grietas(c,c.x,SUELO,ESC);
 CARTAS.forEach(carta);
 const g=T-S.golpe,kv=1.25+.35*Math.exp(-g*7)*Math.cos(g*25);con(()=>{X.translate(1195,300);X.scale(kv,2.5-kv);X.drawImage(I.vater,-46,-53);});if(S.font){const t=T-S.font;con(()=>{X.translate(1195,300);grieta(-76,112,.7,se(t,0,.1)*(1-se(t,FONT-.12,FONT)),.7);fontanero(t);});}letras(S.vater+'/5',1195,392,36,S.vater>3?'#ff9b7a':'#fff6d8');
 for(const v of S.vuelan){const q=cl((T-v.desde)/v.du),x=mx(v.x,v.tx,q),y=mx(v.y,v.ty,q)-Math.sin(q*PI)*(v.que==='caca'?90:60);if(T<v.desde)continue;if(v.que==='caca')zurullo(x,y,1.1-.3*q,q*12);else if(v.que==='moneda')moneda(x,y,12,T*9);else if(v.que==='quemado')quemado(x,y,.8,q*14);else if(v.que==='billete')billete(x,y,.7,q*5);else bola(x,y,v.r*1.3,v.r,CACA,4);}
 S.gritos=S.gritos.filter(o=>T-o.desde<1.2);for(const o of S.gritos){const t=T-o.desde,e=1-Math.exp(-t*14)*Math.cos(t*24);con(()=>{X.globalAlpha=cl((1.2-t)*4);X.translate(o.x,o.y);X.scale(e,e);letras(o.t,0,0,o.f,o.c,o.rot);});}
 letras('Servidos',1195,470,26);letras(S.servidos,1195,508,44,'#ffd86a');}
function paso(n){const dt=Math.min(.05,(n-ult)/1000);T+=dt;ult=n;mueve(dt);pinta();requestAnimationFrame(paso);}
cv.onpointerdown=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;ac??=null;if(S.fin)return;
 if(y<170){const c=S.cola.find(c=>Math.abs(c.x-x)<95);if(c){sirve(c);S.sirve=T+3.3;}return;}
 CARTAS.forEach((d,i)=>{if(x>CX(i)&&x<CX(i)+CW&&y>CY){if(S.on.has(d.id))S.on.delete(d.id);else S.on.add(d.id);}});};
document.querySelectorAll('nav [data-m]').forEach(b=>b.onclick=()=>{empieza(b.dataset.m);b.blur();});
document.querySelector('#auto').onclick=e=>{auto=!auto;S.sirve=T+1;e.target.textContent=auto?'Se sirve solo: sí':'Se sirve solo: no';e.target.blur();};
const fit=()=>{const k=Math.min(innerWidth/W,(innerHeight-74)/H);cv.style.width=W*k+'px';};onresize=fit;fit();
Promise.all([...Object.entries(IMG).map(([k,s])=>new Promise(r=>{const i=new Image();i.onload=()=>{I[k]=i;r();};i.src=s;})),document.fonts.load('40px R'),document.fonts.load('30px Ba')]).then(()=>{empieza();window.LISTO=true;requestAnimationFrame(t=>{ult=t;paso(t);});});
document.querySelector('#tapa').onclick=async()=>{document.querySelector('#tapa').remove();empieza();ac=new AudioContext();await Promise.all(Object.entries(SON).map(async([k,u])=>{V[k]=await ac.decodeAudioData(Uint8Array.from(atob(u),c=>c.charCodeAt(0)).buffer);}));};
const bf=document.querySelector('#falla');if(bf)bf.onclick=()=>{const c=S.cola.find(libre);if(c&&!S.fin){falla(c);S.sirve=T+2.3;}bf.blur();};
