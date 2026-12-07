// Run from the isolated project root with Node and Playwright. No external requests.
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {homeFixture} from '../home-fixture.mjs';
import {parseFutureAgenda} from '../../../server/future-agenda.js';
import pgl from '../fontes/pgl.json' with {type:'json'};
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const folder=import.meta.dirname;
const {edition,db,teamIds}=homeFixture();
const {games,teams}=parseFutureAgenda(edition.id,pgl);
const matches=games.map((g,i)=>({...g,position:['q1','q2','q3','q4','s1','s2','bronze','final'][i],
 teamIds:[teams[g.a]?.id,teams[g.b]?.id]}));
const [a,,c,,e,,g]=teamIds;
const picks={q1:a,q2:c,q3:e,q4:g,s1:a,s2:g,final:g,bronze:c};
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
 const page=await browser.newPage({viewport:{width:1440,height:980},hasTouch:true,reducedMotion:'reduce'});
 const host='http://127.0.0.1:4100',files=new URL('../../../dist/',import.meta.url);
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.route('**/*',async route=>{
   const req=route.request(), url=new URL(req.url());
   if(req.method()!=='GET'||url.origin!==host){errors.push(req.url());return route.abort()}
   if(url.pathname==='/')return route.fulfill({contentType:'text/html; charset=utf-8',body:
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><main class="wrap"></main>'});
   const file=new URL(url.pathname.slice(1),files);
   assert(file.href.startsWith(files.href));
   await route.fulfill({body:await readFile(file),contentType:({'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'})[extname(file.pathname)]});
 });
 await page.goto(host);
 await page.evaluate(async ({edition,picks,matches})=>{
   const {mountPlayoffAxis}=await import('/js/playoff-axis.js');
   window.axis=mountPlayoffAxis(document.querySelector('main'),{edition,matches,card:{nick:'Participante local',picks},onChange:p=>window.p=p});
 },{edition,picks,matches});
 const panel=page.locator('.pa-axis');
 const wait=()=>page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));});
 for(const [key,id] of Object.entries(picks))await page.locator('.pa-'+key+' [data-team="'+id+'"]').click();
 await page.locator('.pa-final [data-slot="0"]').click();
 await page.getByText('Desfazer',{exact:true}).click();
 await page.mouse.move(0,0);
 const original=await readFile(resolve(folder,'../podio-centro.css'),'utf8');
 const above=await readFile(resolve(folder,'acima.css'),'utf8');
 await page.addStyleTag({content:original.split('@container pa (max-width:830px)')[0]});
 const overlay=await page.addStyleTag({content:'/* preview */'});
 async function render(newLayout){
   await overlay.evaluate((el,css)=>el.textContent=css,newLayout?above:'');
   // Recalculate paths after moving the center column without resizing the board.
   await page.evaluate(async()=>{
     const board=document.querySelector('.pa-board');
     board.style.height=(board.offsetHeight+1)+'px';
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
     board.style.removeProperty('height');
   });
   await wait();
   // With the final level with the semifinals, take the bronze paths out
   // through the bottom edges. This keeps them clear of the two title paths.
   if(newLayout) await page.evaluate(()=>{
     const board=document.querySelector('.pa-board');
     if(board.offsetWidth<=830)return;
     const origin=board.getBoundingClientRect();
     const rect=selector=>board.querySelector(selector).getBoundingClientRect();
     for(const i of [1,2]){
       const semi=rect('.pa-s'+i);
       const left=i===1;
       const entry=(key)=>rect('.pa-'+key+' [data-slot="'+(i-1)+'"]');
       const path=(key)=>board.querySelector('[data-edge="s'+i+'-'+key+'"]');
       const x=(left?semi.right:semi.left)-origin.left;
       const corner=x+(left?-1:1)*semi.width*.25;
       const dest=key=>(left?entry(key).left:entry(key).right)-origin.left;
       const mid=key=>entry(key).top+entry(key).height/2-origin.top;
       const y=mid('final');
       const start=Math.min(y,semi.bottom-origin.top-12);
       path('final').setAttribute('d','M'+x+' '+start+'H'+((x+dest('final'))/2)+'V'+y+'H'+dest('final'));
       path('bronze').setAttribute('d','M'+corner+' '+(semi.bottom-origin.top)+'V'+mid('bronze')+'H'+dest('bronze'));
     }
   });
 }
 const snapshot=()=>page.evaluate(()=>{
   const board=document.querySelector('.pa-board').getBoundingClientRect();
   const boxes={};
   for(const key of ['q1','q2','q3','q4','s1','s2','final','bronze','podium']){
     const el=document.querySelector('.pa-'+key), r=el.getBoundingClientRect();
     const details=[el,...el.querySelectorAll('*')].map(n=>{
       const style=getComputedStyle(n);
       return [n.className,n.getAttribute('src'),n.textContent,n.clientWidth,n.clientHeight,style.font,style.color,style.background,style.border,style.boxShadow,style.filter];
     });
     boxes[key]={x:r.left-board.left,y:r.top-board.top,w:r.width,h:r.height,details};
   }
   return {boxes,picks:window.p,paths:[...document.querySelectorAll('.pa-links path')].map(p=>p.getAttribute('d'))};
 });
 for(const width of [1440,1280,1366,1920,2560,1100,940,881,880,820,690,430,390,360,320]){
   await page.setViewportSize({width,height:980});
   await render(false);
   const ref=await snapshot();
   const mobile=width<=880;
   const before=mobile?await panel.screenshot():null;
   if(width===1440)await panel.screenshot({path:resolve(folder,'atual.png')});
   await render(true);
   const candidate=await snapshot();
   assert.deepEqual(candidate.picks,picks);
   const {final,bronze,podium,s1,s2}=candidate.boxes;
   if(mobile){
     assert.deepEqual(ref,candidate);
     assert(before.equals(await panel.screenshot()));
   }else{
     assert.equal(final.y+final.h/2,s1.y+s1.h/2);
     assert.equal(final.y+final.h/2,s2.y+s2.h/2);
     assert(podium.y>0&&podium.y+podium.h<final.y&&final.y+final.h<bronze.y&&bronze.y+bronze.h<518);
     assert.equal(candidate.paths.length,8);
     assert.notDeepEqual(candidate.paths,ref.paths);
     for(const key of Object.keys(candidate.boxes)){
       const {y,...rest}=candidate.boxes[key],{y:oldY,...old}=ref.boxes[key];
       assert.deepEqual(rest,old);
       if(!['podium','final','bronze'].includes(key))assert.equal(y,oldY);
     }
     if(width===1440)await panel.screenshot({path:resolve(folder,'acima.png')});
   }
   console.log(width,mobile?'mobile intact':'desktop geometry OK');
 }
 assert.deepEqual(errors,[]);
 const gallery=await browser.newPage({viewport:{width:2460,height:965}});
 await gallery.goto(pathToFileURL(resolve(folder,'index.html')).href);
 await gallery.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));
 const rects=await gallery.locator('img').evaluateAll(els=>els.map(i=>[i.clientWidth,i.clientHeight,i.offsetTop]));
 assert.deepEqual(rects[0],rects[1]);
 await gallery.screenshot({path:resolve(folder,'lado-a-lado.png'),fullPage:true});
 for(const mode of ['a','b','ambas']){
   await gallery.locator('button[data-view='+mode+']').click();
   assert.equal(await gallery.locator('figure:visible').count(),mode==='ambas'?2:1);
 }
 console.log('Comparison OK',rects);
}finally{await browser.close();db.sqlite.close()}
