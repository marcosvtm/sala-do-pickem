// Read-only local demo. All cards, scores, revisions and times are synthetic.
import { demonstration } from './arquivo-major-ensaio.js';
import { cardsApi } from '../server/api.js';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile,mkdir } from 'node:fs/promises';
import { resolve,sep,extname } from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist'), {db}=demonstration();
const clock=Date.parse('2026-12-14T12:00:00Z');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon'};
let origin,requests=0;
const server=createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,origin);
    if(url.origin!==origin||req.method!=='GET'||'http://'+req.headers.host!==origin)return res.writeHead(403).end();
    if(url.pathname.startsWith('/api/')||url.pathname==='/data/edition-s2.json'){
      if(url.searchParams.has('miniaturas')) requests++;
      const r=await cardsApi(new Request(url),db,clock,async()=>new Response(null,{status:503}));
      return res.writeHead(r.status,Object.fromEntries(r.headers)).end(await r.text());
    }
    const path=resolve(root,url.pathname==='/ranking'?'ranking.html':url.pathname.slice(1));
    if(!path.startsWith(root+sep)||path.startsWith(root+sep+'server'+sep)||!types[extname(path)])return res.writeHead(404).end();
    let bytes=await readFile(path);
    if(path.endsWith('ranking.html')) bytes=bytes.toString().replace('Geral do Major','Geral · Ensaio local');
    res.writeHead(200,{'content-type':types[extname(path)]}).end(bytes);
  }catch(e){if(e.code!=='ENOENT')console.error(e.message);res.writeHead(404).end();}
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
origin='http://127.0.0.1:'+server.address().port;
const url=origin+'/ranking';
assert.equal((await fetch(url)).status,200);
console.log('Local',url);
if (!process.argv.includes('--preview')) {
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
  await mkdir('preview/aceite-miniaturas',{recursive:true});
  const p=await browser.newPage({hasTouch:true,serviceWorkers:'block'});
  const errors=[],workers=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('worker',w=>workers.push(w.url()));
  await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  p.setDefaultTimeout(5000);
  await p.goto(url);
  const nick=i=>p.locator('.rank-nick').nth(i),board=p.locator('#overallBoard');
  await nick(0).waitFor();
  assert.equal(requests,0);
  const original=await p.locator('.rank-total').allTextContents();
  const t=Date.now();
  await nick(0).click();
  await p.locator('.mini-rails:visible .mini-pick').last().waitFor();
  console.log('First click to badges, ms including automation',Date.now()-t);
  assert.equal(await p.locator('.mini-rails:visible .mini-pick').count(),38);
  await nick(0).click();await nick(0).click();assert.equal(requests,1);
  await nick(1).click();
  await p.waitForFunction(()=>document.querySelectorAll('tr:not([hidden]) .mini-pick').length===76);
  assert.equal(requests,2);
  for(const width of [1280,960,768,741,660,390,360,320]) {
    await p.setViewportSize({width,height:900});
    await p.evaluate(()=>Promise.all([...document.querySelectorAll('.mini-pick img')].map(i=>i.decode())));
    const layout=await p.evaluate(()=>({
      overflow:document.documentElement.scrollWidth-innerWidth,
      rails:Math.max(...[...document.querySelectorAll('.mini-belt')].map(el=>el.scrollWidth-el.clientWidth)),
      logos:[...document.querySelectorAll('.mini-pick img')].every(i=>i.naturalWidth>0&&getComputedStyle(i).objectFit==='contain')
    }));
    console.log(width,layout);
    assert.equal(layout.overflow,0);assert(layout.logos);
    if(width>=360)assert(layout.rails<=1);
    if([1280,390,360,320].includes(width))await board.screenshot({path:'preview/aceite-miniaturas/geral-'+width+'.png'});
  }
  const first=p.locator('.mini-pick').first(),tip=p.locator('.mini-tip');
  await first.focus();await tip.waitFor();await p.keyboard.press('Escape');await tip.waitFor({state:'hidden'});
  await first.tap();await tip.waitFor();
  assert.match(await tip.innerText(),/3–0.*Acertou/);
  await nick(2).click(); await p.locator('.mini-unpicked.mini-pick').waitFor();
  assert.equal(await p.locator('.mini-pick.mini-unpicked img').count(),0);
  assert((await p.locator('.mini-rails:visible').last().innerText()).includes('Cartão não enviado'));
  assert.deepEqual(await p.locator('.rank-total').allTextContents(),original);
  assert.equal(workers.length,0);
  const id=await p.locator('.mini-link').first().getAttribute('id');
  await p.locator('.mini-link').first().click();
  await p.locator('.wall-summary[aria-expanded=true]').waitFor();
  assert.equal(workers.length,0);
  await p.locator('.wall-details:visible .wall-initial').click();
  await p.waitForFunction(()=>document.querySelector('.wall-details:not([hidden]) .wall-meta b')?.textContent.includes('%'));
  assert.equal(workers.length,1);
  await p.goBack();await p.waitForFunction(id=>document.activeElement.id===id,id);
  assert.equal(requests,3);
  assert.deepEqual(errors,[]);
  console.log('OK · três expansões, estado, reuso, foco, zero workers até solicitar a chance inicial.');
}finally {await browser.close();server.close();db.sqlite.close();}
}
