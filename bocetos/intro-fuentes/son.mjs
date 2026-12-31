import { createRequire } from 'node:module';
const { chromium } = createRequire('C:/Users/adrid/Desktop/pansin-game/package.json')('@playwright/test');
const D=process.argv[2],b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:800}});let n=0;p.on('pageerror',e=>{n++;console.log('ERROR',e.message);});
await p.goto('file:///'+D+'/intro.html');await p.waitForFunction('window.LISTO');await p.click('#tapa');await p.waitForTimeout(1500);console.log('avanza hasta',(await p.evaluate('T')).toFixed(1));
console.log('sonidos',await p.evaluate(()=>{let m=0;for(const c of CUES){try{c[1]();}catch(e){m++;console.log(e);}}return CUES.length+', con error: '+m;}));
console.log('fps',await p.evaluate(()=>{const r=[];for(const t of [24]){ir(t);const a=performance.now();for(let i=0;i<8;i++)pinta();r.push(t+'s: '+((performance.now()-a)/8).toFixed(0)+' ms');}return r.join(', ');}));
await p.evaluate(()=>{va=true;ir(TOTAL-.5);});await p.waitForTimeout(900);console.log('al acabar:',await p.textContent('#pl'),'· errores',n);await b.close();
