// Browser rehearsal on a private loopback server, no remote navigation or remote writes.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium }=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const port = 4800 + process.pid % 1000, origin = 'http://127.0.0.1:'+port;
const child = spawn(process.execPath,['preview/playoffs/serve-home.mjs',String(port)],{windowsHide:true,stdio:['ignore','pipe','inherit']});
const output = process.argv[2];
if(output) await mkdir(output,{recursive:true});
let browser;
try {
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('preview stopped')})]);
  browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
  const page = await browser.newPage({viewport:{width:1440,height:1060},hasTouch:true,reducedMotion:'reduce'});
  const errors=[], posts=[], calls=[];
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  page.on('response',r=>{ if(r.status()>=400) console.log(r.status(),r.url()); });
  await page.route('**/*',route=>{
    const req=route.request();
    if(new URL(req.url()).origin!==origin)return route.abort();
    if(req.method()!=='GET') posts.push(req.method());
    if(req.resourceType()==='document')calls.push(req.url());
    return route.continue();
  });
  const go = path=>page.goto(origin+path);
  const fit = async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+page.url());
  const pic = async(name,selector)=>{
    await page.evaluate(()=>document.fonts.ready);
    if(output)await page.locator(selector).screenshot({path:output+'/'+name+'.png',animations:'disabled'});
  };
  const widths=[1440,1280,1024,900,768,600,414,390,360,320];
  const size=async width=>{await page.setViewportSize({width,height:1100});await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await fit()};
  const start=Date.now();
  await go('/?fase=playoffs');
  await page.locator('.po-tree').waitFor();
  console.log('Home ms',Date.now()-start);
  assert.equal(await page.locator('#playoffsModel').inputValue(),'neutral');
  assert.equal(await page.locator('.po-slot.po-picked').count(),8);
  await page.locator('.po-suggest').click();
  await page.getByText(/todas as chaves completas/).waitFor();
  await page.getByText('Aplicar ao rascunho').click();
  assert.equal(posts.length,0);
  await page.locator('.po-save summary').click();
  await page.locator('#nick').fill('Participante local');
  await page.locator('#saveButton').click();
  await page.locator('.po-accept input').check();
  await page.locator('#confirmSave').click();
  await page.getByText(/Revisão 1 confirmada no servidor/).waitFor();
  const registered=async()=>page.evaluate(async()=> (await (await fetch('/api/cards?stage=sg26-playoffs')).json()).cards);
  const before = await registered();
  assert.equal(before.length,1); assert.equal(before[0].settings.model,'neutral');
  await page.locator('.po-bracket-link').click();
  await page.locator('.pa-axis').waitFor();
  await page.locator('.po-matches .agenda-row').first().waitFor();
  assert.equal(await page.locator('.po-matches .agenda-row').count(),4);
  const axis = page.locator('.pa-axis');
  const choose = async (k,i)=>axis.locator('[data-match="'+k+'"][data-slot="'+i+'"]').click();
  for(const [key,i] of Object.entries({q1:0,q2:1,q3:0,q4:0,s1:1,s2:1,final:1,bronze:1})) await choose(key,i);
  assert.match(await axis.locator('.pa-champion').getAttribute('aria-label'),/FURIA/);
  assert.match(await axis.innerText(),/Cartão registrado/);
  const freeze=axis.locator('[data-match="q1"][data-slot="0"]');
  await freeze.press('Shift+Enter');
  await axis.locator('.pa-q1[data-kind="fixed"]').waitFor();
  for(const width of widths){
    await size(width);
    if([1440,390].includes(width))await pic('partidas-'+width,'.pa-axis');
  }
  assert.deepEqual(await registered(),before);
  assert.equal(posts.length,1);
  const n=calls.length;
  await page.locator('header a[href*="/modelos"]').click();
  await page.locator('.po-duel').waitFor();
  assert.match(await page.locator('.po-duel-result').innerText(),/50%/);
  await page.locator('.po-duel select').last().selectOption('5');
  for(const w of [320,390,1280])await size(w);
  await pic('modelos-1280','.po-models');
  await page.locator('header a[href*="/partidas"]').click();
  await axis.locator('.pa-q1[data-kind="fixed"]').waitFor();
  for(const k of ['stage-3','stage-2','stage-1','playoffs']){
    await page.locator('.matches-hero .phase-picker [href*="'+k+'"]').click();
    if(k!=='playoffs'){
      await page.locator('.bracket-panel:visible').waitFor();
      assert.equal(await page.locator('.pa-axis').count(),0);
      const img=page.locator('.bracket-panel img').first();
      await img.waitFor(); await page.waitForFunction(()=>{const imgs=[...document.querySelectorAll('.bracket-panel img')];return imgs.length>=16 && imgs.every(i=>getComputedStyle(i).backgroundColor==='rgba(0, 0, 0, 0)')});
    }else await axis.locator('.pa-q1[data-kind="fixed"]').waitFor();
  }
  assert.equal(calls.length,n);
  // A synthetic settlement replaces a contrary pinned pick. No data is submitted.
  const responseUrl=origin+'/api/results?stage=sg26-playoffs';
  await page.route(responseUrl,async route=>{
    const res=await route.fetch(), payload=await res.json();
    Object.assign(payload.schedule[0],{status:'end',series:[1,2]});
    payload.winners={q1:'ninjas_in_pyjamas'};
    await route.fulfill({json:payload});
  });
  await page.evaluate(()=>document.querySelector('.po-matches .phase-agenda').refreshAgenda());
  await axis.locator('.pa-q1[data-kind="official"]').waitFor();
  assert(await freeze.isDisabled());
  assert.equal(await axis.locator('.pa-q1 [aria-pressed=true]').getAttribute('data-team'),'ninjas_in_pyjamas');
  assert.equal(await axis.locator('.pa-q3').getAttribute('data-kind'),'choice');
  await size(1280);
  await pic('partidas-resultado-de-ensaio','.pa-axis');
  await page.unroute(responseUrl);
  await page.evaluate(()=>document.querySelector('.po-matches .phase-agenda').refreshAgenda());
  assert.equal(await axis.locator('.pa-q1').getAttribute('data-kind'),'official');
  assert.deepEqual(await registered(),before);
  await go('/ranking');
  await page.locator('#standings .rank-nick').first().click();
  await page.locator('a[data-ranking-card][href*="playoffs"]').first().click();
  await page.locator('.po-standings details[open]').waitFor();
  assert.equal(await page.locator('.po-pick-grid > div').count(),8);
  assert.match(await page.locator('.po-standings').innerText(),/0 \/ 15 pts/);
  const shared=await page.locator('.po-actions a').first().getAttribute('href');
  for (const width of widths){await size(width);if(width===390)await pic('ranking-390','.po-standings')}
  await go(shared);
  await page.locator('.po-standings details[open]').waitFor();
  await page.getByText('Editar cartão',{exact:true}).click();
  await page.locator('.po-tree').waitFor();
  assert.equal(await page.locator('.po-slot.po-picked').count(),8);
  assert.deepEqual(await registered(),before);
  assert.deepEqual(errors,[]);
  console.log('PASS: 4 pages, 4 phases, '+widths.length+' widths, 8 positions, official schedule, saved card, link + edit. Writes:',posts);
} finally {
  await browser?.close();child.kill();
}
