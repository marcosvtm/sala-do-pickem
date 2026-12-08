// Fresh Chromium contexts. Only GET/HEAD on the requested origin. Never submit a card or model.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const {origin,hostname}=new URL(process.argv[2]);
const live=hostname==='pickem-dos-broxinhas.marcosvtm.chatgpt.site';
assert(live || hostname==='127.0.0.1');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const keys=['neutral','vrs','hltv','elo','study','custom'];
const dir='preview/aceite-modelos-playoffs';
if(!live)await mkdir(dir,{recursive:true});
async function verify(width) {
  const p=await browser.newPage({viewport:{width,height:900},hasTouch:width<500,serviceWorkers:'block'});
  const errors=[],writes=[];
  p.setDefaultTimeout(live?18000:6500);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{
    const q=r.request();
    // All writes are blocked. Count attempts from the application separately from host requests.
    if(!['GET','HEAD'].includes(q.method()) && !new URL(q.url()).pathname.startsWith('/cdn-cgi/')) writes.push(q.method());
    return q.url().startsWith(origin+'/') && ['GET','HEAD'].includes(q.method())?r.continue():r.abort();
  });
  const el=s=>p.locator(s);
  const go=path=>p.goto(origin+path,{waitUntil:'domcontentloaded'});
  const tap=async l=>width<500?l.tap():l.click();
  const grid=async w=>{
    const columns=await el('.catalog').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length);
    assert.equal(columns,w>1120?6:w>850?3:2);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+w);
  };
  const active=async id=>{
    assert.equal(await el('.catalog [aria-pressed=true]').count(),1);
    assert.equal(await el('#tile-'+id+' small').innerText(),'Em uso no cartão');
  };
  await go('/?fase=playoffs');
  await el('#playoffsModel').waitFor();
  await el('.po-suggest').click();await p.getByText('Aplicar ao rascunho').click();
  const picks=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sg26-playoffs')).picks);
  const before=await picks();
  assert.equal(Object.keys(before).length,8);
  const enter=async()=>{
    await tap(el('header a[href*="/modelos"]'));
    await el('.po-model-list').waitFor();
    assert.equal(await el('.model-tile').count(),6);
    assert.equal(await el('.model-guide').count(),6);
    assert.equal(await el('.po-duel-result').count(),6);
  };
  await enter();
  assert.equal(await el('.po-editor').isVisible(),false);
  assert.equal(await el('#guide-study a').getAttribute('href'),'https://singapore-major-pickem-2026-br.marcosvtm.chatgpt.site/playoffs.html');
  assert.equal(await el('.model-guide a[target=_blank]').count(),4);
  assert(!/MD1|dez palpites/.test(await el('.po-models').textContent()));
  const comparison=el('#modelComparison > summary');
  const scores=el('#modelScores');
  await tap(comparison);
  await p.waitForFunction(()=>!document.querySelector('#modelScores').textContent.includes('Consultando'));
  assert.equal(await scores.locator('.duel-row').count(),0);
  console.log(width,await scores.innerText());
  await tap(comparison);
  if(!live) {
    const edition=await p.evaluate(async()=> (await fetch('/api/playoffs/edition')).json());
    const [[a,b],[c,d],[e,f],[g,h]]=edition.quarters;
    const winners={q1:a,q2:d,q3:e,q4:h,s1:d,s2:e,final:e,bronze:a};
    const fixtures=[[a,b],[d,c],[e,f],[h,g],[d,a],[e,h],[e,d],[a,h]];
    const api='**/api/results?stage=sg26-playoffs';
    const result={editionVersion:edition.editionVersion,winners};
    await p.route(api,r=>r.fulfill({json:result}));
    await tap(comparison);await scores.locator('.duel-row').first().waitFor();
    const expected=edition.models.map(m=>{
      const sum=fixtures.reduce((n,[winner,loser],i)=>n+m.probabilities[i===6?5:3][m.teamIds.indexOf(loser)][m.teamIds.indexOf(winner)]**2,0);
      return (sum/8).toFixed(3).replace('.',',');
    });
    assert.deepEqual(await scores.locator('.duel-row b').allTextContents(),expected);
    await tap(comparison);
    result.winners={final:e};
    await tap(comparison);await scores.getByText(/Resultados em conferência/).waitFor();
    await tap(comparison);await p.unroute(api);
  }
  if(!live) for(const w of [320,360,390,768,850,851,1120,1121,1440,width]){
    await p.setViewportSize({width:w,height:900});await grid(w);
  }
  for(const k of keys) {
    const address=p.url();
    const token=await p.evaluate(()=>window.testDocument=crypto.randomUUID());
    const stored=await p.evaluate(()=>localStorage.getItem('sg26-playoffs'));
    const tile=el('#tile-'+k);
    if(width>=1000){await tile.focus();await p.keyboard.press('Enter');}
    else await tap(tile);
    assert.equal(p.url(),address);
    assert.equal(await p.evaluate(()=>window.testDocument),token);
    await active(k);
    await grid(width);
    const guide=el('#guide-'+k);
    assert(await guide.evaluate(n=>n.open && n===n.parentElement.firstElementChild));
    assert.equal(await el('.po-editor').isVisible(),k==='custom');
    const other=el('#guide-'+(k==='elo'?'study':'elo'));
    await tap(other.locator('summary'));
    assert(await other.evaluate(n=>n.open));assert(await guide.evaluate(n=>n.open));
    await tap(other.locator('summary'));await active(k);
    assert.equal(await p.evaluate(()=>localStorage.getItem('sg26-playoffs')),stored);
    if(k==='custom') {
      const weights=()=>el('.po-editor .mix-row input[type=number]').evaluateAll(fields=>fields.map(f=>Number(f.value)));
      const shares=()=>el('.po-editor .mix-share').allTextContents();
      assert.deepEqual(await weights(),Array(5).fill(20));
      assert.deepEqual(await shares(),Array(5).fill('20%'));
      // A chosen zero looks like the old default. Keep it until explicit reset.
      await el('#po-weight-study').fill('0');
      await p.reload({waitUntil:'domcontentloaded'});
      await el('#po-weight-study').waitFor();
      assert.deepEqual(await weights(),[20,20,20,20,0]);
      assert.deepEqual(await shares(),['25%','25%','25%','25%','0%']);
      await tap(el('.po-editor .panel-title button'));
      assert.deepEqual(await weights(),Array(5).fill(20));
      assert.deepEqual(await shares(),Array(5).fill('20%'));
      assert.deepEqual(await picks(),before);
      await el('#po-weight-study').fill('53');
      await el('.po-editor summary').first().click();
      const markers=await el('.po-editor summary').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n,'::after').content));
      assert.equal(markers.length,8);
      assert(markers[0].includes('−') && markers.slice(1).every(symbol=>symbol.includes('+')));
      await el('.po-editor details input').nth(1).fill('9');
      await el('.po-duel select').last().selectOption('5');
      await grid(width);
      await tap(el('.po-editor .po-actions .primary'));
      assert.equal(p.url(),address);
    }
    if(!live && !process.argv.includes('--no-captures') && (k==='study'||k==='custom')){
      await p.evaluate(()=>window.scrollTo(0,0));
      await p.screenshot({path:dir+'/'+k+'-'+width+'.png',fullPage:true});
    }
    await tap(el('header .brand'));
    await el('#playoffsModel').waitFor();
    assert.equal(await el('#playoffsModel').inputValue(),k);
    assert.deepEqual(await picks(),before);
    if(k==='custom'){
      const config=await p.evaluate(()=>JSON.parse(localStorage.getItem('sg26-playoffs')).configuration);
      assert.equal(config.weights.study,53);assert.equal(config.bonus[0],9);
    }
    await enter();await active(k);
  }
  for(const stage of (live?['stage-1','stage-2','stage-3']:['stage-1'])){
    await tap(el('.phase-picker:visible a[href$="='+stage+'"]'));
    await el('#catalog #tile-vrs').waitFor();
    await grid(width);
    await tap(el('#tile-vrs'));await active('vrs');
    assert(await el('#guide-vrs').evaluate(n=>n.open));
    assert.equal(await el('#catalog .model-tile').count(),6);
    await tap(el('#tile-study'));await active('study');
    assert(await el('#guide-study').evaluate(n=>n.open));
  }
  await tap(el('.phase-picker:visible a[href$="=playoffs"]'));await el('.po-model-list').waitFor();await active('custom');
  assert.equal(await el('#po-weight-study').inputValue(),'53');
  assert.deepEqual(await picks(),before);
  await tap(el('header .brand'));await el('#playoffsModel').waitFor();
  await el('#playoffsModel').selectOption('hltv');await enter();await active('hltv');
  assert.deepEqual(await picks(),before);
  assert.deepEqual([...new Set(writes)],[]);assert.deepEqual(errors,[]);
  await p.close();
  console.log(width,'OK · seis seleções e guias, comparação, mixer, ida/volta, oito palpites, fases, zero escritas na API');
}
try {await Promise.all((live?[1440,390]:[1440,390,320]).map(verify));}finally{await browser.close();}
