// Real playoff draw, local rehearsal clock, synthetic credentials and in-memory database only.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { cardsApi } from '../../server/api.js';
import { storeFixture } from '../../tests/fixtures/playoff-edition.js';
import { homeFixture } from './home-fixture.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const dist = new URL('../../dist/', import.meta.url);
const output = process.argv[2];
if (output) await mkdir(output,{recursive:true});
const {db,edition,picks,now,teamIds,model} = homeFixture();
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'};
const origin = 'http://127.0.0.1:4178';
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
  const page = await browser.newPage({ viewport:{width:1280,height:980}, hasTouch:true });
  page.setDefaultTimeout(5500);
  const errors = []; page.on('pageerror', e => { errors.push(e.message); console.error(e); });
  let documents = 0, serverTime = now, failRead = false;
  await page.route('**/*',async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (req.resourceType() === 'document') documents++;
    if (url.pathname.startsWith('/api/')) {
      if (failRead && req.method() === 'GET' && url.pathname.startsWith('/api/cards/')) return route.abort();
      const result = await cardsApi(new Request(url,{method:req.method(),headers:req.headers(),body:req.postData() ?? undefined}),
        db, serverTime, async () => new Response(null,{status:503}));
      return route.fulfill({ status:result.status,contentType:'application/json',body:await result.text() });
    }
    const path = url.pathname.slice(1) || 'index.html';
    try { return await route.fulfill({contentType:mime[extname(path)],body:await readFile(new URL(path,dist))}); }
    catch { return route.fulfill({status:404,body:''}); }
  });
  await page.goto(origin+'/?fase=playoffs');
  await page.getByText('Você poderá escolher os vencedores', {exact:false}).waitFor();
  assert.equal(await page.locator('.po-tree').count(),0);
  await page.evaluate(() => { window.originalHero = document.querySelector('.hero-home'); });
  storeFixture(db,edition);
  const refresh = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await refresh();
  await page.locator('.po-tree').waitFor();
  assert.equal(await page.locator('.po-final h3').textContent(),'Campeão Final MD5');
  assert.equal(await page.locator('.po-bronze h3').textContent(),'Bronze MD3');
  assert.equal(await page.locator('.po-bracket-link').getAttribute('href'),'/partidas?fase=playoffs');
  assert(await page.locator('.po-suggest').isDisabled());
  const draft = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)),edition.id);
  const slot = pos => page.locator('[data-pos="'+pos+'"] select');
  const choose = async (pos,id) => {
    await slot(pos).selectOption(id || '');
    assert.equal((await draft()).picks[pos],id);
    assert.equal(await page.locator('dialog[open]').count(),0);
  };
  const [a,b,c,d,e,,g] = teamIds;
  const example = { ...picks, q2:d, s1:d, s2:g, final:g, bronze:e };
  assert.equal(await page.locator('.po-slot select:enabled').count(),4);
  assert(await page.locator('.po-slot img').evaluateAll(els=>els.every(el=>{
    const {objectFit,backgroundColor}=getComputedStyle(el);
    return objectFit === 'contain' && backgroundColor === 'rgba(0, 0, 0, 0)';
  })));
  if (output) {
    await page.locator('.po-tree img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
    await page.locator('.playoff-board').screenshot({path:resolve(output,'home-vazio.png')});
  }
  await slot('q1').focus();
  await page.keyboard.press('ArrowDown');
  assert.equal((await draft()).picks.q1,a);
  assert(await slot('q1').evaluate(el=>el===document.activeElement));
  assert(await slot('s1').isDisabled());
  for (const [pos,id] of Object.entries(example)) if (pos !== 'q1') await choose(pos,id);
  assert.deepEqual((await draft()).picks,example);
  assert.equal((await draft()).model,'manual');
  storeFixture(db,{...edition,neutral:true});
  await refresh();
  const selector = page.locator('#playoffsModel');
  await selector.locator('option[value=neutral]').waitFor({state:'attached'});
  assert.equal(await selector.inputValue(),'manual');
  await selector.selectOption('neutral');
  assert.equal((await draft()).modelVersion,'neutral.v1');
  assert.equal(await page.locator('.po-metric b').textContent(),'12,5%');
  assert.equal(await page.locator('.po-compact .big').textContent(),'10,9%');
  await page.evaluate(()=> document.activeElement.blur());
  await page.mouse.move(0,0);
  const cdp = await page.context().newCDPSession(page);
  for (const width of [1440,1280,1024,820,661,660,390,360,320]) {
    await page.setViewportSize({width,height:960});
    if (width < 661) await cdp.send('Emulation.setDeviceMetricsOverride',{mobile:true,width,height:960,deviceScaleFactor:1});
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    const targets = await page.locator('.po-slot select:enabled').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().height));
    assert.equal(targets.length,8);
    assert(targets.every(height=>height>=44));
    const [left,right] = await Promise.all(['.playoff-board','.evaluation'].map(s => page.locator(s).boundingBox()));
    assert(width > 660 ? right.x >= left.x + left.width && Math.abs(right.y-left.y)<2 : right.y >= left.y+left.height);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert(await page.locator('.po-pair').evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth+1)));
    if (width >= 1024) {
      const hero = await page.locator('.hero-home').boundingBox();
      assert(Math.abs(left.width/right.width-1.68)<.01);
      assert(Math.abs(left.x-hero.x)<1 && Math.abs(right.x+right.width-hero.x-hero.width)<1);
    }
    const [q1,q2,q3,q4,s1,s2,final,third] = await Promise.all(
      ['q1','q2','q3','q4','s1','s2','final','bronze'].map(pos => slot(pos).boundingBox()));
    for (const [l,r] of [[q1,q2],[q3,q4],[s1,s2],[final,third]]) {
      assert(Math.abs(l.y-r.y)<1 && Math.abs(l.x-q1.x)<1 && Math.abs(r.x-q2.x)<1 && r.x>l.x+l.width);
    }
    assert(q3.y>q1.y && s1.y>q3.y && final.y>s1.y);
    if (output && [1280,390].includes(width)) {
      await page.locator('.po-compact img, .hero-home img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
      const bottom = Math.max(left.y+left.height,right.y+right.height)+15;
      await page.screenshot({path:resolve(output,'home-'+width+'.png'),fullPage:true,clip:{x:0,y:0,width,height:Math.ceil(bottom)}});
      if (width===1280) await page.locator('.playoff-board').screenshot({path:resolve(output,'home-selecao.png')});
    }
    console.log(width+' px · 8 seletores nativos em duas colunas, sem rolagem horizontal.');
  }
  await cdp.send('Emulation.clearDeviceMetricsOverride');
  await choose('q1',b);
  assert.equal((await draft()).picks.s1,d);
  assert.equal((await draft()).picks.final,g);
  await choose('q1',a);
  await choose('s1',a);
  assert.equal((await draft()).picks.bronze,e);
  await choose('s2',e);
  assert.equal((await draft()).picks.final,null);
  assert.equal((await draft()).picks.bronze,null);
  await choose('final',a);
  await choose('bronze',g);
  await choose('bronze',null);
  assert(await page.locator('.po-metric').isHidden());
  await choose('bronze',g);
  await choose('q2',c);
  assert.deepEqual((await draft()).picks,picks);
  await page.setViewportSize({width:1280,height:960});
  await page.locator('.phase-picker a[href*="stage-3"]').click();
  await page.locator('.phase-picker a[href*="playoffs"]').click();
  assert(await page.evaluate(() => document.querySelector('.hero-home') === window.originalHero));
  assert.equal(documents,1);
  assert.equal(await slot('bronze').inputValue(),g);
  await page.locator('.po-save summary').click();
  await page.locator('#nick').fill('Participante de ensaio');
  await page.locator('#saveButton').click();
  assert(await page.locator('#confirmCardStudy').isVisible());
  assert((await page.locator('.po-review').textContent()).includes('Bronze · FURIA'));
  if (output) await page.locator('#confirmCard').screenshot({path:resolve(output,'home-confirmacao.png')});
  await page.locator('#correctNick').click();
  assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM cards').get().n,0);
  await page.locator('#saveButton').click();
  assert(await page.locator('#confirmSave').isDisabled());
  const confirm = async () => {
    await page.locator('.po-accept input').check();
    await page.locator('#confirmSave').click();
  };
  await confirm();
  await page.getByText(/Revisão 1 confirmada no servidor/).waitFor();
  const record = () => db.sqlite.prepare('SELECT settings,revision,id FROM cards').get();
  assert.deepEqual(JSON.parse(record().settings).picks,(await draft()).picks);
  await page.setViewportSize({width:390,height:960});
  await cdp.send('Emulation.setDeviceMetricsOverride',{mobile:true,width:390,height:960,deviceScaleFactor:1});
  await choose('final',e);
  assert.equal(JSON.parse(record().settings).picks.final,a);
  await page.locator('#saveButton').click();
  failRead = true; await confirm();
  await page.getByText(/Envio sem confirmação/).waitFor();
  assert.equal(record().revision,2);
  assert(await page.locator('#saveButton').isDisabled());
  failRead = false; await page.locator('#checkCardReceipt').click();
  await page.getByText(/Revisão 2 confirmada no servidor/).waitFor();
  storeFixture(db,{...edition,neutral:true,model});
  await refresh();
  await selector.locator('option[value=study]').waitFor({state:'attached'});
  assert.equal(await selector.inputValue(),'neutral');
  await page.goto(origin+'/?fase=playoffs&modelo=study');
  await page.locator('.po-tree').waitFor();
  assert.equal(await selector.inputValue(),'study');
  assert.equal(new URL(page.url()).searchParams.has('modelo'),false);
  assert.equal((await draft()).picks.final,e);
  assert.equal(JSON.parse(record().settings).model,'neutral');
  await page.locator('.po-suggest').tap();
  assert.equal((await draft()).picks.final,e);
  await page.getByRole('button',{name:'Aplicar ao rascunho'}).tap();
  assert.equal((await draft()).picks.final,a);
  assert.equal(JSON.parse(record().settings).picks.final,e);
  await page.goto(origin+'/?fase=playoffs&editar='+record().id);
  await page.locator('.po-tree').waitFor();
  assert.equal(await slot('final').inputValue(),e);
  await slot('final').selectOption(a);
  await page.locator('.po-save summary').click();
  await page.locator('#saveButton').click();
  assert(await page.locator('#confirmCardStudy').isHidden());
  await page.locator('#correctNick').click();
  serverTime=edition.closesAt;
  await page.goto(origin+'/?fase=playoffs');
  await page.locator('.po-tree').waitFor();
  assert.equal(await page.locator('.po-slot select:enabled').count(),0);
  assert(await page.locator('.po-save').isHidden());
  assert.equal(record().revision,2);
  assert.deepEqual(errors,[]);
  console.log('Abertura manual, sugestão, modelo tardio, bronze opcional, prazo, alternância sem recarga, confirmação, edição e falha de leitura: OK');
} finally { await browser.close(); db.sqlite.close(); }
