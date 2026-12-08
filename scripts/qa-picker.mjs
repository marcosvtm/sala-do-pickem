// Run from the project root. A disposable SQLite, no remote reads or writes.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const output = process.argv[2];
if (output) await mkdir(output, {recursive:true});
const port = 7200 + process.pid % 1400, origin = 'http://127.0.0.1:' + port;
const server = spawn(process.execPath, ['preview/playoffs/serve-home.mjs',String(port)], {
  windowsHide:true,env:{...process.env,PO_REFS:'1'},stdio:['ignore','pipe','inherit']
});
let browser;
try {
  await once(server.stdout,'data');
  browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
  for (const width of [1440,768,390,360,320]) {
    const mobile = width < 660;
    const p = await browser.newPage({viewport:{width,height:mobile?844:960},hasTouch:mobile,
      isMobile:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    const loc = selector => p.locator(selector);
    const slot = key => loc('.po-slot[data-pos="'+key+'"]');
    const button = key => slot(key).locator('.po-pick-trigger');
    const tree = loc('.po-tree'), menu = loc('#po-pick-options');
    const option = i => menu.getByRole('option').nth(i);
    const click = el => mobile ? el.tap() : el.click();
    const picks = () => p.evaluate(() => JSON.parse(localStorage.getItem('sg26-playoffs')).picks);
    const heights = () => loc('.po-slot').evaluateAll(nodes=>nodes.map(n=>n.offsetHeight));
    let blockStyles = true;
    await p.route('**/*',r=>{
      const url = new URL(r.request().url());
      if (url.origin !== origin || blockStyles && url.pathname === '/playoff-picker.css') return r.abort();
      return r.continue();
    });
    await p.goto(origin+'/?fase=playoffs');
    await tree.waitFor();
    assert.equal(await tree.locator('.po-pick-trigger').count(),0);
    await slot('q2').locator('select').selectOption('natus_vincere');
    assert.equal((await picks()).q2,'natus_vincere');
    await p.evaluate(()=>localStorage.removeItem('sg26-playoffs'));
    await p.reload();
    await tree.waitFor();
    const original = await heights();
    blockStyles = false;
    await p.reload();
    await button('q2').waitFor();
    await p.evaluate(()=>document.fonts.ready);
    assert.deepEqual(await heights(), original);
    const initial = await picks();
    const fit = async () => {
      await menu.waitFor();
      assert(await menu.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return r.left>=0 && r.top>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
          el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth;
      }), 'menu fora da área visível em '+width);
      assert(await menu.locator('img').evaluateAll(async images=>{
        await Promise.all(images.map(i=>i.decode()));
        return images.length===2 && images.every(i=>getComputedStyle(i).objectFit==='contain');
      }));
    };
    await loc('.playoff-board').evaluate(n=>n.scrollIntoView({block:'start',behavior:'instant'}));
    await click(button('q2'));
    await fit();
    assert.equal(await button('q2').getAttribute('aria-expanded'),'true');
    assert.equal(await option(0).getAttribute('aria-selected'),'true');
    assert.equal(await option(0).getAttribute('aria-label'),'FUT Esports');
    assert.equal(await option(1).getAttribute('aria-label'),'Natus Vincere');
    if (output && [1440,390,320].includes(width)) {
      const rect = await loc('.playoff-board').boundingBox();
      await p.screenshot({path:output+'/seletor-'+width+'.png',animations:'disabled',
        clip:{x:Math.max(0,rect.x-6), y:Math.max(0,rect.y-4), width:rect.width+12, height:rect.height+8}});
    }
    await p.keyboard.press('End');
    await p.keyboard.press('Escape');
    assert.deepEqual(await picks(),initial);
    assert(await button('q2').evaluate(n=>n===document.activeElement));
    await button('q2').press('ArrowDown');
    await p.keyboard.press('Tab');
    assert(await menu.isHidden());
    assert(await button('q3').evaluate(n=>n===document.activeElement));
    await button('q2').press('Enter');
    await p.keyboard.press('ArrowDown');
    await p.keyboard.press('Enter');
    assert.equal((await picks()).q2,'natus_vincere');
    assert.equal((await picks()).bronze,initial.bronze);
    await click(button('q2'));
    assert.equal(await option(1).getAttribute('aria-selected'),'true');
    await click(option(0));
    await click(button('s1'));await click(option(0));
    await click(button('bronze'));await fit();await click(option(1));
    await click(button('bronze'));await click(menu.locator('.po-no-pick'));
    assert.equal((await picks()).bronze,null);
    await click(button('s2'));await click(option(1));
    assert.equal((await picks()).final,'g2_esports');
    await click(button('s1'));await click(option(1));
    assert.equal((await picks()).final,null);
    await click(button('q1'));
    await click(loc('.po-round h3').first());
    assert(await menu.isHidden());
    await p.setViewportSize({width,height:410});
    await button('q1').evaluate(n=>window.scrollTo({top:scrollY+n.getBoundingClientRect().bottom-innerHeight+12,behavior:'instant'}));
    await click(button('q1'));await fit();
    assert((await menu.boundingBox()).y < (await button('q1').boundingBox()).y);
    await p.keyboard.press('Escape');
    await click(loc('.po-suggest'));
    await click(p.getByRole('button',{name:'Aplicar ao rascunho'}));
    assert.equal(await loc('.po-slot.po-picked').count(),8);
    await click(button('final'));await click(option(1));
    const draft = await picks();
    assert.equal(draft.final,draft.s2);
    await click(loc('.po-save summary'));
    await loc('#participantChoice').selectOption('new');
    await loc('#nick').fill('Ensaio '+width);
    await click(loc('#saveButton'));
    assert(await loc('#confirmSave').isDisabled());
    await loc('.po-accept input').check();
    await click(loc('#confirmSave'));
    await p.getByText(/Revisão 1 confirmada no servidor/).waitFor();
    const cards = await p.evaluate(async()=> (await (await fetch('/api/cards?stage=sg26-playoffs')).json()).cards);
    const entry=cards.find(c=>c.nick==='Ensaio '+width);
    assert(entry.sealed && !entry.settings);
    const receipt=await p.evaluate(async id=>(await fetch('/api/cards/'+id+'?stage=sg26-playoffs',
      {headers:{'X-Card-Key':localStorage.getItem('card-edit:sg26-playoffs:'+id)}})).json(),entry.id);
    assert(receipt.owner);
    assert.deepEqual(receipt.settings.picks,draft);
    assert.deepEqual(errors,[]);
    console.log(width+' px · altura preservada, reserva nativa, limites, foco, teclado, mouse/toque, bronze, sugestão e recibo OK');
    await p.close();
  }
} finally {await browser?.close();server.kill()}
