import { writeFileSync as w, existsSync as x } from 'node:fs';
import { createRequire } from 'node:module';
import { generarFondo, generarObjeto } from './comic.mjs';
const sharp=createRequire('C:/Users/adrid/Desktop/pansin-game/package.json')('sharp');
const R='C:/Users/adrid/Desktop/pansin-game/',b=n=>['ref/fondos/','ref/personajes/','ref/objetos/','gemini_temporal/'].map(d=>`${R}${d}${n}.jpeg`).find(x),S='../peli2/img/';
const q=process.argv[2];
if(q==='f1'||q==='f2')for(const n of q==='f1'?['intro_barriga','pansin_ojos_verde','intro_tierra']:['intro_tunel','intro_taza','intro_escaparate'])w(`${S}${n}.webp`,await generarFondo({imagen:b(n),tonos:n==='intro_tunel'?26:20,estilo:'personaje',ajustes:{saturacion:1.02},ancho:640,alto:360,desde:0}));
const obj=async(n,o)=>{const r=await generarObjeto({tonos:16,...o});w(`${S}${n}.webp`,r.imagen);console.log(n,'×'+r.ampliado.toFixed(2));};
if(q==='o1'){await obj('pierna',{imagen:b('rival_pierna'),ancho:205});await obj('eloA',{imagen:b('amada_aplaude'),recorte:[0,0,.5,1],ancho:235,huecos:true});await obj('eloB',{imagen:b('amada_aplaude'),recorte:[.5,0,.5,1],ancho:255,huecos:true});await obj('explosion',{imagen:b('intro_explosion'),ancho:420,tonos:20});}
if(q==='o2'){const N=['delantal','periodico','gotero','gota','campana','pecera','boton','bidon','calzada'];for(let i=0;i<9;i++)await obj(N[i],{imagen:b('intro_objetos_2'),recorte:[(i%3)/3,Math.floor(i/3)/3,1/3,1/3],ancho:N[i]==='gota'?64:145,tolerancia:N[i]==='pecera'?3:12});}
if(q==='o3'){const N=['m_panes','m_mar','m_dulces','m_fantasma','m_selva','m_grieta'];for(let i=0;i<6;i++)await obj(N[i],{imagen:b('intro_mundos'),recorte:[(i%3)/3,Math.floor(i/3)/2,1/3,1/2],ancho:i===5?90:180});
 // El vórtice va sobre negro: la luz hace de transparencia
 const {data,info}=await sharp(b('intro_vortice')).ensureAlpha().raw().toBuffer({resolveWithObject:true});for(let i=0;i<data.length;i+=4){const m=Math.max(data[i],data[i+1],data[i+2]),px=(i/4)%info.width-info.width/2,py=Math.floor(i/4/info.width)-info.height/2,r=Math.hypot(px,py)/(info.width/2);const a=r<.42?255:Math.min(255,m*1.9);data[i+3]=r>.99?0:a;if(a&&r>=.42)for(let j=0;j<3;j++)data[i+j]=Math.min(255,data[i+j]*255/Math.max(a,60));}
 w(`${S}vortice.webp`,await sharp(data,{raw:info}).webp({quality:90}).toBuffer());}
