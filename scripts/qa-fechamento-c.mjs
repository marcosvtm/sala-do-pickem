// QA C + PL-11. Only the loopback test server and disposable SQLite. No production credentials.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { cpus } from 'node:os';
import assert from 'node:assert/strict';
import { cardsApi } from '../server/api.js';
import { storeFixture } from '../tests/fixtures/playoff-edition.js';
import { homeFixture } from '../preview/playoffs/home-fixture.mjs';
import { parseFutureAgenda } from '../server/future-agenda.js';
import pgl from '../preview/playoffs/fontes/pgl.json' with {type:'json'};
import {defaults,newDraft} from '../dist/js/state.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const {db,edition,now,picks}=homeFixture();
const study=JSON.parse(await readFile(process.env.STUDY_JSON||new URL('../../../Playoffs/entrega/estudo-playoffs.json',import.meta.url)));
edition.editionVersion='sg26-playoffs.v1';
storeFixture(db,{...edition,neutral:true,model:study});
const agenda=parseFutureAgenda(edition.id,pgl);
db.sqlite.prepare('INSERT INTO stage_results(stage,locks,schedule,checked,attempted) VALUES(?,?,?,?,?)')
  .run(edition.id,'[]',JSON.stringify({...agenda,checked:now}),now,now);
const count=10;
for(let n=0;n<count;n++) {
  const card=Array.from({length:10},(_,i)=>(i+n)%16);
  const settings=n===0?{...newDraft(),card}:defaults(card);
  db.sqlite.prepare('INSERT INTO cards(id,stage,nick,nick_key,submitted,settings) VALUES(?,?,?,?,?,?)')
    .run(crypto.randomUUID(),settings.stage,'QA '+n,'qa '+n,1000+n,JSON.stringify(settings));
}
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.json':'application/json','.ico':'image/x-icon'};
const baseFiles = new Map();
const git=(...args)=>execFileSync('git',args,{cwd:resolve(root,'..'),maxBuffer:8192*1024});
for(const path of git('diff','--name-only','--diff-filter=M','adaf17f','--','dist/').toString().trim().split('\n').filter(Boolean)){
  baseFiles.set(path.slice(5),git('show','adaf17f:'+path));
}
console.log('v64 → working tree', [...baseFiles.keys()]);
let baseline=false;
const assets=new Map(), host='127.0.0.1';
let origin;
const server=createServer(async(req,res)=>{
  try {
    if ('http://'+req.headers.host!==origin || req.headers.origin && req.headers.origin!==origin) return res.writeHead(403).end();
    const u=new URL(req.url,origin);
    if(u.origin!==origin) return res.writeHead(403).end();
    if(u.pathname.startsWith('/api/')||u.pathname==='/data/edition-s2.json') {
      const chunks=[];
      for await(const part of req)chunks.push(part);
      const start=performance.now();
      const response=await cardsApi(new Request(u,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined}),db,now,async()=>new Response(null,{status:503}));
      const body=await response.text();
      res.writeHead(response.status,{...Object.fromEntries(response.headers),'Server-Timing':'dbapi;dur='+(performance.now()-start).toFixed(2)}).end(body);
      return;
    }
    const name=({'/':'index.html','/partidas':'index.html','/modelos':'index.html','/ranking':'ranking.html'})[u.pathname]||decodeURIComponent(u.pathname.slice(1));
    const path=resolve(root,name);
    if(!path.startsWith(resolve(root)+sep)||!mime[extname(path)]||path.startsWith(resolve(root,'server')+sep))return res.writeHead(404).end();
    if(process.argv.includes('--preview') || !assets.has(name))assets.set(name,await readFile(path));
    res.writeHead(200,{'Content-Type':mime[extname(path)],'Cache-Control':'no-cache'}).end((baseline&&baseFiles.get(name))||assets.get(name));
  } catch(e){if(e.code!=='ENOENT')console.error(e.message);res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,host,r));
origin='http://'+host+':'+server.address().port;
if(process.argv.includes('--preview')) {
  const privacy=process.argv.includes('--sigilo');
  if (privacy) {
    const person=db.sqlite.prepare('SELECT id,nick FROM cards ORDER BY nick LIMIT 1').get();
    const response=await fetch(origin+'/api/cards?stage='+edition.id,{method:'POST',
      headers:{'Content-Type':'application/json','X-Card-Key':crypto.randomUUID()},
      body:JSON.stringify({id:crypto.randomUUID(),nick:person.nick,participantId:person.id,state:{
        stage:edition.id,picks,model:'manual',editionVersion:edition.editionVersion,rulesVersion:'D1',acceptedRulesVersion:'D1'}})});
    assert.equal(response.status,201);
  }
  const url = origin+(privacy?'/ranking':'/modelos?fase=playoffs');
  assert.equal((await fetch(url)).status,200);
  console.log('Local',url);
  await new Promise(resolve=>server.once('close',resolve));
  process.exit(0);
}
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
console.log('QA',cpus()[0].model,process.version,browser.version(),new Date().toISOString());
const errors=[];
async function open(width=390){
  const p=await browser.newPage({viewport:{width,height:844},hasTouch:width<500,serviceWorkers:'block'});
  p.setDefaultTimeout(7000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),new URL(r.url()).pathname)});
  await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  return p;
}
async function qa(width){
const p=await open(width);
const el=s=>p.locator(s), go=s=>p.goto(origin+s);
const tab=k=>el('.phase-picker:visible a[href$="='+k+'"]').click();
const data={width};
await go('/ranking');
const row=el('#standings .rank-nick').nth(7);
await row.click();
const link=el('[data-ranking-card]:visible').first(), from=await link.getAttribute('id');
for (const control of [el('.ranking-actions a'),el('#overallBoard a[href*="#historico"]')]) {
  await control.focus();
  const capture = () => p.evaluate(()=>[location.href, scrollY, JSON.stringify(localStorage)]);
  const before = await capture();
  const [page] = await Promise.all([p.waitForEvent('popup'),width<500?control.tap():p.keyboard.press('Enter')]);
  await page.waitForLoadState('domcontentloaded');
  assert.equal(page.url(),await control.evaluate(a=>a.href));
  assert(await page.evaluate(()=>!opener && Boolean(document.querySelector('h1'))));
  if (page.url().endsWith('#historico')) assert.equal(await page.locator('#historico').count(),1);
  await page.close();
  await p.bringToFront();
  assert.deepEqual(await capture(),before);
  assert.equal(await row.getAttribute('aria-expanded'),'true');
}
await link.click();
await el('.wall-summary[aria-expanded="true"]').waitFor();
await p.goBack();await row.waitFor();await p.waitForTimeout(160);
data.back=await p.evaluate(id=>({focus:document.activeElement.id===id,expanded:!!document.getElementById(id)?.offsetWidth,onscreen:document.getElementById(id)?.getBoundingClientRect().bottom<=innerHeight}),from);

await go('/partidas?fase=stage-1');
await el('#matches > *').first().waitFor();
if(width<500){
  data.jumps=[];
  for(let i=0;i<=5;i++){
    const b=el('#roundJumps button').nth(i);
    await b.focus();await p.keyboard.press(i%2?'Space':'Enter');
    data.jumps.push(await b.evaluate(b=>{
      const box=document.getElementById(b.getAttribute('aria-controls')).getBoundingClientRect();
      return [b.getAttribute('aria-pressed'),Math.round(box.left),Math.round(box.right),document.activeElement===b];
    }));
  }
}
await go('/modelos?fase=stage-1');
await el('button.strength-row').first().waitFor();
data.swissDuel=await el('#duel .duel-row').first().ariaSnapshot();
data.swissAX=(await el('button.strength-row').first().ariaSnapshot()).slice(0,260);
await tab('playoffs');await el('#tile-custom').click();await el('.po-editor').waitFor();
const duel=el('.po-duel-result').last();
await el('.po-duel select').last().selectOption('5');
data.duelAX=await duel.ariaSnapshot();
await el('.po-editor .mix-vrs input[type=number]').fill('77');
await el('.po-editor summary').first().click();
await el('.po-editor details input').nth(1).fill('9');
data.duelAfter=await duel.innerText();
await tab('stage-1'); await el('button.strength-row').first().waitFor();await tab('playoffs');await el('.po-editor').waitFor();
data.mixBack=await el('.po-editor .mix-vrs input[type=number]').inputValue();
if(width===390){
  await el('.po-editor form input').fill('Modelo QA');
  await el('.po-editor form button.outline').click();
  await el('.po-editor dialog .primary').click();
  await p.getByText(/salvo e conferido/).waitFor();
}
await el('.po-editor .po-actions .primary').click();await el('header .brand').click();await el('#playoffsModel').waitFor();
const model=el('#playoffsModel'),metric=el('.po-compact .big');
data.selected=await model.inputValue();
const pick=()=>el('.po-picked').count();
const suggest=async()=>{await el('.po-suggest').click();await p.getByText('Aplicar ao rascunho').waitFor()};
await suggest();data.before=await pick();
await p.getByText('Aplicar ao rascunho').click();data.after=await pick();
data.chances=[await metric.innerText()];
const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sg26-playoffs'))?.picks);
const before=await saved();assert.equal(Object.keys(before).length,8);
await model.selectOption('vrs');data.chances.push(await metric.innerText());assert.deepEqual(await saved(),before);
await model.selectOption('custom');data.chances.push(await metric.innerText());assert.deepEqual(await saved(),before);
await tab('stage-1');await el('#playoffsModel').waitFor({state:'hidden'});await tab('playoffs');await model.waitFor();
data.backHome=[await pick(),await model.inputValue()];assert.deepEqual(await saved(),before);
console.log(JSON.stringify(data));
assert.deepEqual(data.back,{focus:true,expanded:true,onscreen:true});
assert.match(data.swissDuel,/MD1.*FlyQuest.*Eternal Fire.*Neutro.*%/s);
assert.match(data.duelAX,/MD5.*G2 Esports.*Ninjas in Pyjamas.*personalizado.*%/s);
assert.equal(data.mixBack,'77');assert.equal(data.selected,'custom');
assert.equal(data.before,0);assert.equal(data.after,8);
assert.equal(data.chances[0],data.chances[2]);assert.notEqual(data.chances[0],data.chances[1]);
assert.deepEqual(data.backHome,[8,'custom']);
for(const [pressed,l,r,focus] of data.jumps||[])assert(pressed==='true'&&l>=0&&r<=width&&focus);
if(width===390){
  await el('.po-save summary').click();await el('#participantChoice').selectOption('new');
  await el('#nick').fill('Piloto QA');
  await el('#saveButton').click();await el('.po-accept input').check();await el('#confirmSave').click();
  await p.getByText(/Revisão 1 confirmada no servidor/).waitFor();
  await go('/ranking?fase=playoffs');await el('.po-standings summary').first().click();
  const shared=await p.getByText('Link do cartão').getAttribute('href');
  await p.getByText('Editar cartão').click();await model.waitFor();assert.equal(await model.inputValue(),'custom');
  await model.selectOption('hltv');
  if(!await el('#saveButton').isVisible())await el('.po-save summary').click();
  await el('#saveButton').click();await el('.po-accept input').check();await el('#confirmSave').click();
  await el('.po-standings summary').first().waitFor();
  await go(shared);await p.getByText(/Ranking HLTV · Revisão 2/).first().waitFor();
  console.log('PO modelo avulso, cartão custom r1, edição HLTV r2, link permanente OK');
}
await p.close();
}
async function perf(){
const p=await open();
await p.addInitScript(()=>{
  const times=window.qa={};
  window.Worker=class extends Worker{
    postMessage(...args){times.job=performance.now();
      this.addEventListener('message',()=>times.ready=performance.now(),{once:true});return super.postMessage(...args)}
  };
  const stamp=()=>{
    const now=performance.now(), qs=s=>document.querySelector(s);
    if(!times.rank&&qs('#standings .rank-nick'))times.rank=now;
    if(!times.rows&&qs('.wall-summary'))times.rows=now;
    if(!times.chances&&times.rows&&[...document.querySelectorAll('.wall-chance')].every(x=>x.innerText.includes('%')))times.chances=now;
    if(!times.agenda&&qs('.phase-agenda .game-time,.phase-agenda .phase-timeslot'))times.agenda=now;
    if(!times.expanded&&qs('.wall-summary[aria-expanded="true"]'))times.expanded=now;
    if(!times.calculated&&times.expanded&&qs('.wall-card .wall-meta b')?.textContent.includes('%'))times.calculated=now;
  };
  document.addEventListener('click',e=>{if(e.target.closest('.wall-summary'))times.clicked=performance.now()},true);
  new MutationObserver(stamp).observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-expanded']});
});
const out={};
const visit=async(path,name,needle)=>{
  await p.goto(origin+path);
  await p.waitForFunction(k=>window.qa[k],name);
  const data=await p.evaluate(([name,needle])=>{
    const r=performance.getEntriesByType('resource').filter(x=>x.name.includes(needle)).at(-1);
    return [window.qa[name],r?.serverTiming[0]?.duration,r?.duration,window.qa[name]-r?.responseEnd];
  },[name,needle]);
  out[name]=data.map(n=>Math.round(n*10)/10);
};
for(let n=1;n<=2;n++) {
  await visit('/ranking','rank','/api/ranking/geral');
  await visit('/ranking?fase=stage-1','chances','/api/cards?');
  await p.locator('.wall-summary').first().click();
  if (!baseline) {
    await p.locator('.wall-initial').first().click();
  }
  await p.waitForFunction(()=>window.qa.calculated,undefined,{timeout:20000});
  out.expand=await p.evaluate(()=>[qa.expanded-qa.clicked,qa.calculated-qa.clicked,qa.ready-qa.job].map(n=>Math.round(n*10)/10));
  await visit('/?fase=playoffs','agenda','/api/results?stage=sg26-playoffs');
  assert.equal(out.chances.length,4);
  console.log(baseline?'base':'candidate',n,JSON.stringify(out));
}
await p.close();
}
async function liquid(){
const p=await open();
await p.goto(origin+'/partidas?fase=stage-1');await p.locator('#roundJumps button').first().waitFor();
const data=await p.evaluate(async()=>{
  const row=document.createElement('div');row.className='scheduled-teams';
  row.innerHTML='<span class="losing-team"><img src="/assets/liquid.svg"></span>';
  document.querySelector('.panel').append(row);
  const img=row.querySelector('img');await img.decode();
  const c=document.createElement('canvas'); c.width=100; c.height=100;
  const ctx=c.getContext('2d'),s=getComputedStyle(img),bg=getComputedStyle(row.closest('.panel')).backgroundColor;
  ctx.fillStyle=bg;ctx.fillRect(0,0,100,100);
  ctx.filter=s.filter;ctx.globalAlpha=s.opacity;ctx.drawImage(img,0,0,100,100);
  const rgb=ctx.getImageData(0,0,100,100).data;
  const l=a=>a.slice(0,3).reduce((v,x,i)=>{x/=255;return v+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)},.05);
  const bgL=l([...rgb.slice(0,3)]);
  let ratio=1;
  for(let i=0;i<rgb.length;i+=4){const v=l([...rgb.slice(i,i+3)]);ratio=Math.max(ratio,v/bgL,bgL/v)}
  return [s.filter,s.opacity,bg,ratio.toFixed(2)];
});
assert(Number(data[3])>(baseline?1:3));console.log('Liquid',baseline?'base':'candidate',data);await p.close();
}
async function trace(){
const p=await open();
await p.goto(origin+'/?fase=playoffs');
await p.locator('#playoffsModel').waitFor();assert.equal(await p.locator('#playoffsModel').inputValue(),'neutral');
await p.goto(origin+'/?fase=stage-1');
await p.locator('#followNick').selectOption({label:'QA 0'});
const model=p.locator('#activeModel');
await p.waitForFunction(()=>document.querySelector('#activeModel')?.value==='custom');
const followed=await p.locator('#followNick').inputValue();
const label=()=>model.evaluate(x=>x.selectedOptions[0].textContent);
const first=await label();await model.selectOption('vrs');
await p.locator('#followNick').selectOption({label:'QA 1'});
await p.waitForFunction(()=>document.querySelector('#activeModel')?.value==='neutral');
await p.locator('#followNick').selectOption({label:'QA 0'});
await p.waitForFunction(()=>document.querySelector('#activeModel')?.value==='vrs');
await p.reload();
await p.waitForFunction(()=>document.querySelector('#activeModel')?.value==='vrs');
const resumed=await label();
await p.goto(origin+'/?fase=stage-1&simular='+followed);
await p.waitForFunction(()=>document.querySelector('#activeModel')?.value==='custom'&&document.querySelector('#followNick')?.value);
console.log('009',first,resumed,await label());
assert.equal(await label(),first);
await p.goto(origin+'/partidas?fase=stage-1');
await p.locator('#bracketResultLink').tap();
await p.waitForFunction(()=>document.activeElement.id==='resultado');
await p.waitForFunction(()=>document.querySelector('#activeModel')?.value==='vrs');
const mobile=await p.evaluate(()=>[document.activeElement.id,Math.round(document.querySelector('#resultado').getBoundingClientRect().top),document.querySelector('#followNick').value]);
console.log('mobile bracket → result',mobile[0],mobile[1],mobile[2]===followed);
assert(mobile[1]>=-2&&mobile[1]<500&&mobile[2]===followed);
await p.close();
}
async function cacheProbe(){
  // Mutate synthetic responses only inside this browser context. Count dispatches, never expose payloads.
  const p=await open();
  let revision=1,model='neutral',edition='QA1',result=-1;
  await p.addInitScript(()=>{
    window.dispatches=0;
    window.Worker=class extends Worker{
      postMessage(...args){window.dispatches++;return super.postMessage(...args)}
    };
  });
  await p.route(origin+'/data/stage.json',async route=>{
    const response=await route.fetch();
    await route.fulfill({response,json:{...await response.json(),editionVersion:edition}});
  });
  await p.route(origin+'/api/cards?*',async route=>{
    const response=await route.fetch(),json=await response.json();
    json.cards=json.cards.slice(0,1);
    json.live.locks=Array(33).fill(-1);json.live.locks[0]=result;
    json.editionVersion=edition;
    const c=json.cards[0];c.revision=revision;c.settings.model=model;c.hits=0;
    await route.fulfill({response,json});
  });
  const counts=[];
  async function measure(action){
    const response=p.waitForResponse(r=>r.url().includes('/api/cards?'));
    await action();await response;
    await p.waitForFunction(()=>!document.querySelector('#reload').disabled&&document.querySelector('.wall-chance')?.innerText.includes('%'));
    counts.push(await p.evaluate(()=>dispatches));
  }
  const reload=()=>measure(()=>p.locator('#reload').click());
  await measure(()=>p.goto(origin+'/ranking?fase=stage-1'));
  await reload();revision++;await reload();model='vrs';revision++;await reload();edition='QA2';await reload();
  result=0;await reload();result=1;await reload();model='hltv';await reload();
  console.log('wall worker dispatches',counts.join('/'));
  assert.deepEqual(counts,[1,1,2,3,4,5,6,7]);
  await p.close();
}
async function diagnostics(){
  const {readFutureAgenda}=await import('../server/future-agenda.js');
  const {playoffModels}=await import('../server/playoff-edition.js');
  const {newMix,customModel}=await import('../dist/js/playoff-models.js');
  const models=playoffModels({...edition,neutral:true,model:study});
  const config=newMix(models);
  const a=customModel(edition,models,config);
  config.bonus[0]=9;
  const b=customModel(edition,models,config);
  assert.equal(a.version,b.version);assert.notDeepEqual(a.probabilities,b.probabilities);
  const probe={stage:edition.id,edition:edition.editionVersion,card:'QA',revision:1,model:a.id,version:a.version,config:a.configuration,results:[0,1]};
  // Offline identity test only. No cache or policy change in the app.
  for(const patch of [{card:'QA2'},{revision:2},{model:'neutral'},{version:'new'},{edition:'new'},{config:b.configuration},{results:[1,1]}])
    assert.notEqual(JSON.stringify(probe),JSON.stringify({...probe,...patch}));
  const attempted=now+4*60000;
  const stale=await readFutureAgenda(edition.id,db,attempted,async()=>new Response(null,{status:503}));
  const row=db.sqlite.prepare('SELECT checked,attempted FROM stage_results WHERE stage=?').get(edition.id);
  console.log('identity 7/7, failed source age',attempted-stale.checked,'stale',stale.stale,'attempt',row.attempted-now);
  assert.equal(row.attempted,attempted);assert.equal(stale.checked,now);assert.equal(stale.stale,true);
}
try{
for(const base of [true,false]){baseline=base;await liquid();}
for(let n=0;n<3;n++)for(const base of n%2?[false,true]:[true,false]){baseline=base;await perf();}
baseline=false;
await trace();await qa(1280);await qa(390);await cacheProbe();await diagnostics();
assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();db.sqlite.close();}
