import { createRequire } from 'node:module';
const { chromium } = createRequire('C:/Users/adrid/Desktop/pansin-game/package.json')('@playwright/test');
const D=process.argv[2],b=await chromium.launch({args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu-rasterization']}),p=await b.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>console.log('ERROR',e.message));
await p.goto('file:///'+D+'/intro.html');await p.waitForFunction('window.LISTO');await p.click('#tapa');
for(const [n,t] of [['motivo',5],['gota',12.5],['paseo',23],['visita',28],['rugido',52],['explosión',69],['tierra',71.5],['vórtice',77],['túnel',84]]){await p.evaluate(t=>{ir(t);va=true;},t);await p.waitForTimeout(200);const r=await p.evaluate(()=>new Promise(k=>{let n=0,a=performance.now(),t0=T;const f=()=>{n++;performance.now()-a<900?requestAnimationFrame(f):k([n/.9,(T-t0)/((performance.now()-a)/1000)]);};f();}));console.log(n,r[0].toFixed(0)+' fps · ritmo ×'+r[1].toFixed(2));}
await b.close();
