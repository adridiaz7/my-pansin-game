import { writeFileSync as w, existsSync as x } from 'node:fs';
import { generarFondo, generarObjeto } from './comic.mjs';
const R='C:/Users/adrid/Desktop/pansin-game/',busca=(d,n)=>[`${R}ref/${d}/${n}.jpeg`,`${R}gemini_temporal/${n}.jpeg`].find(x);
const F=['intro_calle','intro_pan_perfecto','intro_calle_agujero','intro_laboratorio','intro_dimension'];
const O=[['rival','personajes',185,1],['rival_caja','personajes',205,1],['rival_rie','personajes',200,1],['rival_colgado','personajes',170,1],['rival_cara','personajes',360,0],['pansin_gula','personajes',420,0],['pansin_come','personajes',420,0],['pansin_hinchado','personajes',320,1]];
const L=[['caja',[0,0,.5,.5]],['tapa',[.5,0,.5,.5]],['pastel',[0,.5,.5,.5]],['pastel_vivo',[.5,.5,.5,.5]]];
const que=process.argv[2];
if(que==='f')for(const n of F)w(`img/${n}.webp`,await generarFondo({imagen:busca('fondos',n),tonos:20,estilo:'personaje',ajustes:{saturacion:1.02},ancho:640,alto:360,desde:0}));
else if(que==='o1'||que==='o2')for(const [n,d,ancho,h] of que==='o1'?O.slice(0,4):O.slice(4)){const r=await generarObjeto({imagen:busca(d,n),ancho,huecos:!!h,tonos:15});w(`img/${n}.webp`,r.imagen);console.log(n,'ampliado ×'+r.ampliado.toFixed(2));}
else for(const [n,recorte] of L){const r=await generarObjeto({imagen:busca('objetos','intro_caja_pasteles'),recorte,ancho:n==='caja'||n==='tapa'?190:150,huecos:false});w(`img/${n}.webp`,r.imagen);console.log(n,'ampliado ×'+r.ampliado.toFixed(2));}
