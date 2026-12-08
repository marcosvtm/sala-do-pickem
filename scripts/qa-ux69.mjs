import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const {origin,hostname}=new URL(process.argv[2]);
const local=hostname==='127.0.0.1';
assert(local || origin==='https://pickem-dos-broxinhas.marcosvtm.chatgpt.site');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const dir='.local/ux69';
await mkdir(dir,{recursive:true});
const key='sg26-playoffs';
const before={q1:'g2_esports',q2:'natus_vincere',q3:'vitality',q4:'furia',s1:'g2_esports',s2:'furia',final:'g2_esports',bronze:null};
async function journey(width) {
  const mobile=width<600, errors=[], writes=[];
  const ctx=await browser.newContext({viewport:{width,height:mobile?800:900},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
  const p=await ctx.newPage();
  p.setDefaultTimeout(local?7000:24000);
  p.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>{
    const req=r.request(),url=new URL(req.url());
    if(url.origin!==origin)return r.abort();
    if(!['GET','HEAD'].includes(req.method())){
      if(url.pathname.startsWith('/api/'))writes.push(req.method());
      if(!local)return r.abort();
    }
    return r.continue();
  });
  const el=s=>p.locator(s), act=l=>mobile?l.tap():l.click();
  const go=path=>p.goto(origin+path,{waitUntil:'domcontentloaded'});
  const model=el('#playoffsModel'), open=()=>act(el('.po-suggest'));
  const picks=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.picks,key);
  const apply=()=>act(el('.po-options .primary'));
  const fit=()=>p.evaluate(()=>[...document.querySelectorAll('dialog[open],html')].every(n=>n.scrollWidth<=n.clientWidth+1));
  await go('/?fase=playoffs');await model.waitFor();
  await model.selectOption('study');await open();
  const opts=el('.po-options');
  assert(!/p\.p\.|→/.test(await el('.suggest-chance').innerText()));
  assert.match(await opts.textContent(),/D1\.3/);
  await apply();assert.equal((await picks()).s1,'natus_vincere');
  await act(el('.undo-suggestion:visible'));
  assert(Object.values(await picks()).every(v=>!v));
  await p.evaluate(({key,before})=>{
    const old=JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key,JSON.stringify({...old,picks:before}));
  },{key,before});
  await p.reload({waitUntil:'domcontentloaded'});await model.waitFor();
  for(const k of ['manual','neutral','vrs','hltv','elo','study']){
    await model.selectOption(k);
    assert.deepEqual(await picks(),before);
    assert.equal(await el('.po-suggest').isDisabled(),k==='manual');
    assert.match(await el('.po-feedback').innerText(),/Palpites mantidos/);
  }
  await open();
  assert.match(await opts.innerText(),/5,7% → 26,2%/);
  assert.match(await opts.innerText(),/21,2%/);
  assert.equal(await el('.po-options > .suggest-pick').count(),3);
  assert.equal(await el('.po-options details .suggest-pick').count(),5);
  assert(await fit());
  if(local) await p.waitForTimeout(350);
  if(local)await el('dialog.po-choose').screenshot({path:dir+'/sugestao-'+width+'.png'});
  await p.keyboard.press('Escape');assert.deepEqual(await picks(),before);
  await open();await apply();assert.equal((await picks()).final,'furia');
  await open();assert.match(await opts.innerText(),/já coincide/);
  await act(el('.po-choose .text-btn'));
  await act(el('.undo-suggestion:visible'));assert.deepEqual(await picks(),before);
  await open();await apply();await model.selectOption('hltv');
  assert.equal(await el('.undo-suggestion:visible').count(),0);
  assert.equal((await picks()).bronze,'vitality');
  await act(el('.po-save > summary'));await el('#participantChoice').selectOption('new');
  await el('#nick').fill('Teste UX '+width+' '+Date.now().toString().slice(-6));
  for(const [id,name] of [['neutral','Neutro'],['manual','Sem avaliação'],['hltv','Ranking HLTV']]){
    await model.selectOption(id);await act(el('#saveButton'));
    const text=await el('.confirm-review').innerText();
    assert(text.includes(name)&&text.includes('após o fechamento'));
    assert(await el('#confirmSave').isDisabled());
    await p.keyboard.press('Escape');
  }
  assert.deepEqual(writes,[]);
  await go('/modelos?fase=playoffs');
  await act(el('#tile-custom'));
  const row=el('.po-editor details:not(.mix-review)').first();
  await act(row.locator('summary'));await row.locator('input').first().fill('0');
  const hint=el('.po-editor .mix-review');
  assert.match(await hint.innerText(),/1 equipe ajustada/);
  await el('#po-weight-study').fill('80');
  for(const n of ['-15','15']){
    await row.locator('input').last().fill(n);
    assert((await hint.textContent()).includes(n+' p.p.'));
  }
  if(local){
    await el('.po-editor form input').fill('Avulso '+width+' '+Date.now().toString().slice(-6));
    await act(el('.po-editor form button.outline'));
    await act(el('.po-editor dialog .primary'));
    await el('.po-community summary').filter({hasText:'Modelo salvo separadamente'}).first().waitFor();
  }
  await act(el('#tile-custom'));
  await go('/?fase=playoffs');await model.waitFor();await model.selectOption('custom');
  for(const target of ['.evaluation .mix-review','.po-options .config-details','.confirm-review .mix-review']){
    if(target.startsWith('.po-options'))await open();
    if(target.startsWith('.confirm')){
      await p.keyboard.press('Escape');await act(el('.po-save > summary'));await el('#participantChoice').selectOption('new');
      await el('#nick').fill('Ensaio UX '+width+' '+Date.now().toString().slice(-6));await act(el('#saveButton'));
    }
    await act(el(target+' summary'));
    assert.match(await el(target).innerText(),/confiança 0% · ajuste \+15 p.p./);
    assert(await fit());
  }
  assert.match(await el('.confirm-review').innerText(),/80 pts · 50%/);
  if(local){
    await el('.po-accept input').check();await act(el('#confirmSave'));
    await el('#saveMessage').filter({hasText:'Revisão 1'}).waitFor();
    const c=await p.evaluate(async key=>{
      const id=JSON.parse(localStorage.getItem('public-card:'+key)).token;
      const url='/api/cards/'+id+'?stage='+key;
      const own=await (await fetch(url,{headers:{'X-Card-Key':localStorage.getItem('card-edit:'+key+':'+id)}})).json();
      return [own.settings.configuration.bonus[0],own.settings.configuration.trust[0],own.settings.configuration.weights.study,(await fetch(url)).status];
    },key);
    assert.deepEqual(c,[15,0,80,403]);
    assert.equal(await el('.undo-suggestion:visible').count(),0);
    await model.selectOption('vrs');await act(el('#saveButton'));
    assert.match(await el('.confirm-review').innerText(),/Ranking Valve/);
    await el('.po-accept input').check();await act(el('#confirmSave'));
    await el('#saveMessage').filter({hasText:'Revisão 2'}).waitFor();
  }
  assert.deepEqual(writes,local?['POST','POST','PUT']:[]);
  await go('/ranking');await el('.phase-picker a.all-phases').waitFor();
  const ratios=[],normal=[];
  const lum=c=>c.match(/\d+/g).reduce((sum,v,i)=>{const x=v/255;return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);},0);
  // Sample rendered background in the left padding, outside the text.
  const inactive = el('.phase-picker:visible a[href$="=playoffs"]');
  for(const hover of [false,true]){
    if(hover) await inactive.hover();
    const png=await inactive.screenshot();
    const [pixel,...ink]=await inactive.evaluate(async(n,b64)=>{
      const image=await createImageBitmap(new Blob([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],{type:'image/png'}));
      const c=document.createElement('canvas').getContext('2d');
      c.drawImage(image,0,0);
      return [Array.from(c.getImageData(3,Math.floor(image.height/2),1,1).data).slice(0,3).join(','),getComputedStyle(n).color,getComputedStyle(n.querySelector('small')).color];
    },png.toString('base64'));
    for(const text of ink)normal.push((lum(text)+.05)/(lum(pixel)+.05));
  }
  console.log(width,'mínimo normal/hover',Math.min(...normal).toFixed(2));
  assert(Math.min(...normal)>4.5);
  for(const name of ['Stage 3','Playoffs','Geral']) {
    const link=el('.phase-picker:visible a').filter({hasText:name});
    if(!mobile)await link.hover();
    await act(link);
    await p.waitForFunction(()=>document.querySelector('.phase-picker [aria-current]')!==null);
    assert.equal(await link.getAttribute('aria-current'),'page');
    const colors=await link.evaluate(n=>[n,n.querySelector('small')].filter(Boolean).map(x=>[getComputedStyle(x).color,getComputedStyle(n).backgroundColor]));
    for(const [fg,bg] of colors){
      assert.equal(bg,'rgb(223, 239, 190)');
      ratios.push((lum(bg)+.05)/(lum(fg)+.05));
    }
    if(!mobile){await p.keyboard.press('Tab');await p.keyboard.press('Shift+Tab');
      await link.focus();assert(await link.evaluate(n=>getComputedStyle(n).outlineStyle!=='none'));await p.keyboard.press('Enter');}
    else await p.touchscreen.tap(4,4);
    assert.equal(await link.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(223, 239, 190)');
  }
  assert(Math.min(...ratios)>4.5);
  assert.deepEqual(errors,[]);
  console.log(width,'px · comparação, desfazer, ajustes, sigilo e contraste ativo',Math.min(...ratios).toFixed(2),'escritas',writes.length);
  await ctx.close();
}
try{for(const width of [1440,390,360])await journey(width);}finally{await browser.close();}
