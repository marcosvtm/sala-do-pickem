// Local server: node scripts/qa-fechamento-c.mjs --preview --sigilo.
// Production is read-only. No receipt, link or protected content in the output.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {cardsApi} from '../server/api.js';
import {homeFixture} from '../preview/playoffs/home-fixture.mjs';
import {storeFixture} from '../tests/fixtures/playoff-edition.js';
import {defaults} from '../dist/js/state.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const {origin,hostname}=new URL(process.argv[2]);
const live=origin==='https://pickem-dos-broxinhas.marcosvtm.chatgpt.site';
assert(live || hostname==='127.0.0.1');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
async function check(width) {
  const mobile=width<600;
  const ctx=await browser.newContext({viewport:{width,height:900},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
  const errors=[];
  const {db,edition,picks}=homeFixture();
  let now=edition.closesAt-2000;
  db.sqlite.function('unixepoch',()=>Math.floor(now/1000));
  edition.editionVersion='sg26-playoffs.v1';
  storeFixture(db,{...edition,neutral:true});
  const key=crypto.randomUUID(),stage=edition.id;
  const call=(url,headers,body)=>cardsApi(new Request(url,{headers,method:body?'POST':'GET',body:JSON.stringify(body)}),
    db,now,async()=>new Response(null,{status:503}));
  if (!live) {
    const old=crypto.randomUUID(),seed=defaults(Array.from({length:10},(_,i)=>i));
    db.sqlite.prepare('INSERT INTO cards(id,nick,nick_key,stage,submitted,settings) VALUES(?,?,?,?,?,?)')
      .run(old,'Exemplo','exemplo',seed.stage,1000,JSON.stringify(seed));
    const created=await call(origin+'/api/cards?stage='+stage,{'Content-Type':'application/json','X-Card-Key':key},{
      id:crypto.randomUUID(),nick:'Exemplo',participantId:old,state:{stage,picks,model:'manual',
        editionVersion:edition.editionVersion,rulesVersion:'D1',acceptedRulesVersion:'D1'}});
    assert.equal(created.status,201);
  }
  await ctx.route('**/*',async route=>{
    const req=route.request(), u=new URL(req.url());
    if(u.origin!==origin || !['GET','HEAD'].includes(req.method()))return route.abort();
    if(live || !u.pathname.startsWith('/api/'))return route.continue();
    const res=await call(u,req.headers());
    return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  ctx.on('weberror',()=>errors.push('JS'));
  const p=await ctx.newPage();
  p.setDefaultTimeout(live?25000:8500);
  const goto=path=>p.goto(origin+path,{waitUntil:'domcontentloaded'});
  await goto('/ranking');
  const lock=p.locator('button[id^=sealed-]').first();
  if (mobile) await p.locator('.rank-lock-mobile').first().waitFor();
  else {
    await lock.waitFor();
    await lock.focus();
    await p.locator('.mini-tip:visible').waitFor();
  }
  const nick=lock.locator('xpath=ancestor::tr').locator('.rank-nick');
  await (mobile ? nick.tap() : nick.click());
  await p.locator('.mini-rail:visible .mini-belt').filter({hasText:'Sigiloso'}).waitFor();
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const result=await p.evaluate(async stage=>{
    const get=async path=>{
      const r=await fetch('/api/'+path,{cache:'no-store'});
      if(!r.headers.get('cache-control')?.includes('no-store'))throw Error('cache');
      return [r.status,await r.json()];
    };
    const suffix='?stage='+stage, list=(await get('cards'+suffix))[1];
    if(!list.sealed || !list.cards.every(c=>c.sealed && Object.keys(c).length===3))throw Error('lista');
    for(const {id} of list.cards) {
      for(const path of ['cards/','models/']) {
        const [s,b]=await get(path+id+suffix);
        if(s!==403 || Object.keys(b).join()!=='message')throw Error('detalhe');
      }
      if((await get('ranking/geral?miniaturas='+id))[1].length)throw Error('miniatura');
    }
    if((await get('models'+suffix))[1].models.some(m=>m.source!=='model'))throw Error('modelos');
    if((await get('ranking'+suffix))[1].rows.some(c=>!c.sealed||Object.keys(c).length!==3))throw Error('ranking');
    if((await get('stage/cards'+suffix))[1].cards.length)throw Error('seguir');
    const general=(await get('ranking/geral'))[1];
    if(general.rows.some(r=>r.phases[stage] && Object.keys(r.phases[stage]).join()!=='sealed'))throw Error('geral');
    const sizes=[];
    for(const s of general.stages.slice(0,3)){
      const rows=(await get('cards?stage='+s.id))[1].cards;
      if(!rows.every(c=>c.settings?.card?.length===10))throw Error('histórico');
      sizes.push(rows.length);
    }
    return {id:list.cards[0].id,count:list.cards.length,sizes,deadline:list.closesAt};
  },stage);
  assert.equal(result.deadline,Date.parse('2026-12-10T04:00:00-04:00'));
  const link='/ranking?fase=playoffs#'+result.id;
  const q=await ctx.newPage();
  q.setDefaultTimeout(live?25000:8500);
  await q.goto(origin+link,{waitUntil:'domcontentloaded'});
  await q.locator('.sealed-entry[open] p').waitFor();
  assert.equal(await q.locator('.po-pick-grid').count(),0);
  assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(!live) {
    now=edition.closesAt;
    await q.locator('details[open] .po-pick-grid').waitFor();
    await p.locator('.mini-rail:visible .mini-belt .mini-pick').nth(17).waitFor();
    assert.equal(await p.locator('[id^=sealed-]').count(),0);
    now-=60000;
    await q.evaluate(([id,key])=>localStorage.setItem('card-edit:sg26-playoffs:'+id,key),[result.id,key]);
    await q.reload();
    await q.getByText('Editar cartão',{exact:true}).waitFor();
    await q.getByText('Editar cartão',{exact:true}).click();
    await q.locator('.po-slot.po-picked').first().waitFor();
    assert.equal(await q.locator('.po-slot.po-picked').count(),8);
  }
  await goto('/?fase=playoffs');
  await p.locator('.po-save summary').click();
  await p.locator('#saveCard p').filter({hasText:'serão revelados publicamente'}).waitFor();
  await goto('/modelos?fase=playoffs');
  if(!live) {await p.locator('.po-model-list').waitFor();console.log('Catálogo',await p.locator('.model-tile').count());}
  await p.locator('.po-community p').filter({hasText:'Modelos avulsos'}).waitFor();
  await goto('/regulamento.html');
  await p.getByText('Sigilo dos cartões',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log(width,live?'produção · leituras sem recibo':'ensaio · transição automática e titular',result.count,result.sizes,'OK');
  await ctx.close();
  db.sqlite.close();
}
try {for(const width of [1280,390])await check(width);}finally{await browser.close();}
