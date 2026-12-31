import { createRequire } from 'node:module'; import { writeFileSync as w } from 'node:fs';
const { chromium } = createRequire('C:/Users/adrid/Desktop/pansin-game/package.json')('@playwright/test');
const D=process.argv[2],b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>console.log('ERROR',e.message));
await p.goto('file:///'+D+'/intro.html');await p.waitForFunction('window.LISTO');console.log('duración',await p.evaluate('TOTAL'),await p.evaluate('PLANOS.map(p=>p.i.toFixed(1)).join(" ")'));
const ts=process.argv[3].split(',').map(Number),o=[];if(ts.length===1){const n=await p.evaluate('PLANOS.map(p=>[p.i,p.d])');ts.length=0;for(const [i,d] of n)for(const f of d>5.5?[.12,.35,.62,.86]:[.3,.8])ts.push(i+d*f);}for(const t of ts)o.push(await p.evaluate(t=>{ir(t);pinta();return cv.toDataURL('image/jpeg',.8);},t));
await p.setViewportSize({width:1920,height:Math.ceil(ts.length/3)*360});await p.setContent('<body style="margin:0;display:grid;grid-template-columns:repeat(3,640px)">'+o.map(s=>`<img width=640 src="${s}">`).join(''));await p.waitForTimeout(200);await p.screenshot({path:D+'/hoja.png'});await b.close();
