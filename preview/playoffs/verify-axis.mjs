// Component rehearsal. All requests are intercepted. Real draw, synthetic scenario, zero network writes.
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import assert from 'node:assert/strict';
import { homeFixture } from './home-fixture.mjs';
import { parseFutureAgenda } from '../../server/future-agenda.js';
import pgl from './fontes/pgl.json' with { type: 'json' };
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH});
const out = process.argv[2];
if (out) await mkdir(out,{recursive:true});
const {edition,db,teamIds} = homeFixture();
const {games,teams} = parseFutureAgenda(edition.id,pgl);
const matches = games.map((g,i)=>({...g,position:['q1','q2','q3','q4','s1','s2','bronze','final'][i],
  teamIds:[teams[g.a]?.id,teams[g.b]?.id]}));
const files = new URL('../../dist/',import.meta.url), host = 'http://127.0.0.1:4100';
const mime = {'.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const [a,b,c,,e,,g] = teamIds;
const picks = {q1:a,q2:c,q3:e,q4:g,s1:a,s2:g,final:g,bronze:c};
try {
  const page = await browser.newPage({viewport:{width:1440,height:980},hasTouch:true,reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror',error=>errors.push(error.message));
  page.setDefaultTimeout(3500);
  await page.route('**/*',async route=>{
    const req = route.request(), url = new URL(req.url());
    if (req.method()!=='GET' || url.origin!==host) {
      errors.push(req.method()+' '+url.href); return route.abort();
    }
    if (url.pathname==='/') return route.fulfill({contentType:'text/html; charset=utf-8',body:
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><main class="wrap"></main>'});
    const file = new URL(url.pathname.slice(1),files);
    if (!file.href.startsWith(files.href)) return route.abort();
    try { await route.fulfill({body:await readFile(file),contentType:mime[extname(file.pathname)]}); }
    catch { errors.push(file.href); await route.abort(); }
  });
  await page.goto(host);
  await page.evaluate(async ({edition,picks,matches})=>{
    const {mountPlayoffAxis} = await import('/js/playoff-axis.js');
    window.card = {nick:'Participante local',picks};
    window.axis = mountPlayoffAxis(document.querySelector('main'),{edition,card:window.card,
      matches,
      onChange:(p,f)=>{ window.p=p; window.f=f; }});
  },{edition,picks,matches});
  const panel = page.locator('.pa-axis'), board = page.locator('.pa-board');
  const at = (key,index=0)=>page.locator('.pa-'+key+' [data-slot="'+index+'"]');
  const shot = async name => {
    if (!out) return;
    await panel.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
    await panel.screenshot({path:resolve(out,'axis-'+name+'.png')});
  };
  await page.waitForFunction(()=>document.querySelector('.pa-board').offsetHeight>=490);
  assert.equal(await board.locator('.pa-node').count(),10);
  assert.equal(await board.locator('svg.pa-links path').count(),8);
  assert.equal(await board.locator('path.pa-warm').count(),2);
  const medals = ()=>board.locator('.pa-award').evaluateAll(nodes=>nodes.map(n=>n.querySelector('img')?.getAttribute('src')||null));
  assert.deepEqual(await medals(),[null,null,null]);
  await at('q1').focus();
  await page.keyboard.press('m');
  await page.locator('.pa-move select').last().selectOption('third');
  await page.locator('.pa-loss').waitFor();
  assert.equal(await board.locator('.pa-mask').count(),2);
  assert.equal(await board.locator('[aria-pressed=true]').count(),0);
  await shot('previa-bronze');
  await page.keyboard.press('Escape');
  assert.equal(await board.locator('.pa-mask').count(),0);
  await page.locator('.pa-manual summary').click();
  const aBox = await at('q1').boundingBox(), cBox = await page.locator('.pa-champion').boundingBox();
  await page.mouse.move(aBox.x+35,aBox.y+12); await page.mouse.down();
  await page.mouse.move(cBox.x+20,cBox.y+40,{steps:10});
  await page.locator('.pa-champion.pa-dest').waitFor();
  assert.equal(await board.locator('path.pa-route').count(),2);
  await shot('previa-campeao');
  await page.mouse.up();
  assert.equal(await page.evaluate(()=>window.p.final),a);
  assert.equal((await medals())[0],null);
  assert.ok((await medals())[1]);
  await page.getByText('Desfazer',{exact:true}).click();
  assert.equal(await board.locator('[aria-pressed=true]').count(),0);
  await at('q1').focus();
  await page.keyboard.press('Shift+Enter');
  assert.equal(await page.evaluate(()=>window.f.q1),a);
  await at('q1',1).click();
  assert.equal(await page.evaluate(()=>window.p.q1),a);
  await page.getByText('Limpar cenário').click();
  for (const [k,v] of Object.entries(picks)) await page.locator('.pa-'+k+' [data-team="'+v+'"]').click();
  assert.deepEqual(await page.evaluate(()=>window.p),picks);
  const teamLogo = id=>board.locator('[data-team="'+id+'"] img').first().getAttribute('src');
  const podiumOrder = [await teamLogo(a),await teamLogo(g),await teamLogo(c)];
  assert.deepEqual(await medals(),podiumOrder);
  assert.equal((await board.locator('.pa-podium').innerText()).replace(/\s/g,''),'213');
  await at('final',0).click();
  assert.deepEqual(await medals(),[podiumOrder[1],podiumOrder[0],podiumOrder[2]]);
  await page.getByText('Desfazer',{exact:true}).click();
  assert.deepEqual(await medals(),podiumOrder);
  for (const width of [1280,1366,1440,1920,2560,1100,940,880,820,690,430,390,360,320]) {
    await page.setViewportSize({width,height:980});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    const issues = await page.evaluate(()=>{
      const problems = [];
      if (document.documentElement.scrollWidth>innerWidth) problems.push('document');
      const b = document.querySelector('.pa-board').getBoundingClientRect();
      const box = key=>document.querySelector('.pa-'+key).getBoundingClientRect();
      const [final,third,podium,s1,s2] = ['final','bronze','podium','s1','s2'].map(box);
      const center = r=>r.top+r.height/2;
      if (b.width>830) {
        if (center(final)!==center(s1)||center(final)!==center(s2)||podium.bottom>=final.top||
            final.bottom>=third.top||Math.abs(third.x+third.width/2-b.x-b.width/2)>1) problems.push('desktop B');
      } else if (third.bottom>=podium.top||final.bottom>=third.top) problems.push('mobile');
      const nodes = [...document.querySelectorAll('.pa-node,.pa-runner')].map(n=>n.getBoundingClientRect());
      for (const [i,r] of nodes.entries()) {
        if (r.left<b.left || r.top<b.top || r.right>b.right || r.bottom>b.bottom) problems.push('outside '+i);
        for (const other of nodes.slice(i+1)) if (r.left<other.right && r.right>other.left && r.top<other.bottom && r.bottom>other.top)
          problems.push('overlap '+i);
      }
      for (const name of document.querySelectorAll('.pa-name')) {
        if (name.scrollWidth>name.clientWidth+1 || name.offsetHeight>name.parentElement.clientHeight+1) problems.push('fit '+name.textContent);
      }
      for (const img of document.querySelectorAll('.pa-logo')) {
        const style = getComputedStyle(img);
        if (style.backgroundColor!=='rgba(0, 0, 0, 0)' || style.objectFit!=='contain') problems.push('logo');
      }
      return problems;
    });
    assert.deepEqual(issues,[],'width '+width+' · '+issues);
    if ([390,1440].includes(width)) await shot('aprovado-'+width);
  }
  await at('s1',1).tap();
  assert.deepEqual(await page.evaluate(()=>window.p),{...picks,s1:c,bronze:null});
  assert.deepEqual(await medals(),[podiumOrder[2],podiumOrder[1],null]);
  await page.evaluate(({b,a})=>window.axis.update({results:{q1:b},matches:[
    {position:'q1',status:'end',teamIds:[b,a],series:[2,1]}]}),{b,a});
  assert(await at('q1').isDisabled());
  assert.equal(await at('q1').locator('.pa-score').textContent(),'1');
  assert.equal(await at('q1',1).getAttribute('aria-pressed'),'true');
  assert.equal(await board.locator('[data-kind=official]').count(),1);
  await page.setViewportSize({width:1440,height:990});
  await shot('resultado-sintetico');
  assert.deepEqual(await page.evaluate(()=>window.card.picks),picks);
  await page.evaluate(()=>window.axis.destroy());
  assert.equal(await panel.count(),0);
  assert.deepEqual(errors,[]);
  console.log('Eixo Central aprovado no ensaio local · composição aprovada em 14 larguras de 320 a 2560 px, 8 conexões, 3 posições, inversão da final, arraste, teclado, toque, fixação, prévias, resultado invertido, cartão intacto.');
} finally { await browser.close(); db.sqlite.close(); }
