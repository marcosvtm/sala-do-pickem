// Read-only production smoke test. Set PLAYWRIGHT_MODULE and CHROME_PATH for external installations.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium} = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.env.PICKEM_ORIGIN || 'http://localhost:4173';
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH, headless:true});
try {
  for (const width of [1280,390]) {
    const context = await browser.newContext({viewport:{width,height:840},hasTouch:width<500});
    const writes = [], errors = [];
    await context.route('**/*', route => {
      if (new URL(route.request().url()).pathname.startsWith('/api/') && !['GET','HEAD'].includes(route.request().method())) {
        writes.push(route.request().method());
        return route.abort();
      }
      return route.continue();
    });
    const page = await context.newPage();
    page.on('pageerror', err => errors.push(err.message));
    await page.goto(root + '/ranking');
    await page.locator('#standings button').first().waitFor({timeout:30000});
    const data = await page.evaluate(async () => {
      const ranking = await fetch('/api/ranking/geral').then(r=>r.json());
      const historical = ['sg26-s1-v1','sg26-s2-v1'].map(id=>{
        const cards=ranking.rows.map(r=>r.phases[id]).filter(Boolean);
        return [cards.length,cards.reduce((s,c)=>s+c.hits,0),cards.filter(c=>c.challenges.participation==='achieved').length,
          cards.filter(c=>c.challenges.five==='achieved').length];
      });
      const stage=ranking.stages.find(s=>s.id==='sg26-s3-v1');
      return {rule:ranking.ruleVersion,historical,rows:ranking.rows.length,stage3:{status:stage.status,closesAt:stage.closesAt},
        ranked:ranking.rows.every(r=>r.place===1+ranking.rows.filter(o=>o.hits>r.hits || (o.hits===r.hits && o.credits>r.credits)).length),
        overflow:document.documentElement.scrollWidth>innerWidth};
    });
    assert.equal(data.rule,'D1');
    assert.deepEqual(data.historical,[[8,23,8,1],[9,38,9,2]]);
    assert.equal(data.stage3.closesAt,Date.parse('2026-12-01T23:00:00-04:00'));
    assert(data.ranked && !data.overflow);
    await page.locator('#standings button').first().click();
    const link=page.locator('#standings tr:not([hidden]) a[data-ranking-card]').first();
    const cardUrl=await link.getAttribute('href');
    await link.click();
    await page.locator('.wall-card .pick-strip .pick-mark').first().waitFor();
    await page.goto(root+'/regulamento.html#historico');
    assert.equal(await page.locator('#historico tbody tr').count(),10);
    assert.match(await page.locator('main').innerText(),/10\/12 às 04h/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.equal(errors.length,0);
    assert.equal(writes.length,0);
    console.log(JSON.stringify({width,...data,linkedCard:Boolean(cardUrl),archive:10,writes:writes.length}));
    await context.close();
  }
} finally {await browser.close();}
