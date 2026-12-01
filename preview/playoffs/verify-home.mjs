// Exercise the real home and API against an in-memory, fictional draw.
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
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  let documents = 0;
  await page.route('**/*',async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (req.resourceType() === 'document') documents++;
    if (url.pathname.startsWith('/api/')) {
      const result = await cardsApi(new Request(url,{method:req.method(),headers:req.headers(),body:req.postData() ?? undefined}),
        db, now, async () => new Response(null,{status:503}));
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
  // Reuse the normal visibility-triggered catalog refresh when the real release gates change.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.locator('.po-tree').waitFor();
  assert.equal(await page.locator('.po-final h3').textContent(),'Final MD5');
  assert.equal(await page.locator('.po-bronze h3').textContent(),'3º Lugar MD3');
  assert(await page.locator('.po-suggest').isDisabled());
  storeFixture(db,{...edition,model});
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.locator('#playoffsModel option[value=study]').waitFor({state:'attached'});
  await page.locator('#playoffsModel').selectOption('study');
  await page.locator('.po-suggest').click();
  await page.getByRole('button',{name:'Aplicar ao rascunho'}).click();
  async function choose(pos,id) {
    const pick = page.locator('[data-pos="'+pos+'"] [data-team="'+id+'"]');
    if (page.viewportSize().width < 661) await pick.tap();
    else await pick.click();
    assert.equal(await page.locator('dialog[open]').count(),0);
  }
  const draft = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)),edition.id);
  const [a,,c,,e,,g] = teamIds;
  for (const [pos,id] of Object.entries(picks))
    if ((await draft()).picks[pos] !== id) await choose(pos,id);
  assert.deepEqual((await draft()).picks,picks);
  for (const width of [1440,1280,1024,820,660,390,360]) {
    await page.setViewportSize({width,height:960});
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    assert.equal(await page.locator('.po-slot button:visible').count(),16);
    const buttons = await page.locator('.po-team').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().height));
    assert(buttons.every(height=>height>=44));
    const [left,right] = await Promise.all(['.playoff-board','.evaluation'].map(s => page.locator(s).boundingBox()));
    assert(width > 660 ? right.x >= left.x + left.width && Math.abs(right.y-left.y)<2 : right.y >= left.y+left.height);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (width >= 1024) {
      assert(left.width >= 2.5 * right.width);
      const hero = await page.locator('.hero-home').boundingBox();
      assert(Math.abs(left.x-hero.x)<1 && Math.abs(right.x+right.width-hero.x-hero.width)<1);
    }
    const [q1,q2,q3,q4,s1,s2,final,third] = await Promise.all(
      ['q1','q2','q3','q4','s1','s2','final','bronze'].map(pos => page.locator('[data-pos="'+pos+'"]').boundingBox()));
    for (const [upper,lower,semi] of [[q1,q2,s1],[q3,q4,s2]]) {
      assert(Math.abs(upper.x-lower.x)<1 && Math.abs(lower.x-semi.x)<1);
      assert(lower.y>=upper.y+upper.height && semi.y>=lower.y+lower.height);
    }
    assert(q3.x>=q1.x+q1.width && Math.abs(q1.y-q3.y)<1);
    assert(final.y>=s1.y+s1.height && third.y>=final.y+final.height);
    assert(await page.locator('.po-trophy').evaluate(img=>img.complete && img.naturalWidth>0));
    if (output && [1280,390].includes(width)) {
      await page.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode().catch(()=>{}))));
      const bottom = Math.max(left.y+left.height,right.y+right.height)+15;
      await page.screenshot({path:resolve(output,'inicial-chave-'+width+'.png'),fullPage:true,clip:{x:0,y:0,width,height:Math.ceil(bottom)}});
      if (width===1280) await page.locator('.playoff-board').screenshot({path:resolve(output,'chave-vertical.png')});
    }
    console.log(width+' px · duas colunas conectadas e 16 botões de equipe');
  }
  await choose('s1',c); // champion invalid, bronze from the other semi still possible
  assert.equal((await draft()).picks.final,null);
  assert.equal((await draft()).picks.bronze,g);
  await choose('final',c);
  await choose('s2',g); // champion valid, former bronze now plays for the title
  assert.equal((await draft()).picks.final,c);
  assert.equal((await draft()).picks.bronze,null);
  await choose('bronze',e);
  await page.setViewportSize({width:1280,height:960});
  await choose('s1',a);
  assert.equal((await draft()).picks.bronze,e);
  await choose('final',a);
  await page.locator('.phase-picker a[href*="stage-3"]').click();
  await page.locator('.phase-picker a[href*="playoffs"]').click();
  assert(await page.evaluate(() => document.querySelector('.hero-home') === window.originalHero));
  assert.equal(documents,1);
  assert.equal(await page.locator('[data-pos=bronze] [aria-pressed=true]').getAttribute('data-team'),e);
  await page.locator('.po-save summary').click();
  await page.locator('#nick').fill('Participante de ensaio');
  await page.locator('#saveButton').click();
  await page.locator('#correctNick').click();
  assert.equal(db.sqlite.prepare('SELECT count(*) AS n FROM cards').get().n,0);
  await page.locator('#saveButton').click();
  assert(await page.locator('#confirmSave').isDisabled());
  await page.locator('.po-accept input').check(); await page.locator('#confirmSave').click();
  await page.getByText(/Revisão 1 confirmada no servidor/).waitFor();
  assert.deepEqual(JSON.parse(db.sqlite.prepare('SELECT settings FROM cards').get().settings).picks,(await draft()).picks);
  assert.deepEqual(errors,[]);
  console.log('Abertura, estudo tardio, bronze, troca de fase sem recarga e registro confirmado na base isolada: OK');
} finally { await browser.close(); db.sqlite.close(); }
