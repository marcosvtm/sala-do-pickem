import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE);
const port=15200+process.pid%1000,origin='http://127.0.0.1:'+port;
const srv=spawn(process.execPath,['preview/playoffs/serve-home.mjs',String(port)],{windowsHide:true,env:{...process.env,PO_REFS:'1'},stdio:['ignore','pipe','inherit']});
let browser;
try {
  await once(srv.stdout,'data');
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
  for(const w of [1440,390]){
    const p=await browser.newPage({viewport:{width:w,height:920},hasTouch:w<500});
    p.setDefaultTimeout(6500);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
    p.on('response',async r=>{if(r.status()>=400) console.log(r.status(),r.url().split('/api/')[1]?.split('?')[0])});
    await p.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    const go=path=>p.goto(origin+path);
    const loc=x=>p.locator(x);
    await go('/modelos?fase=playoffs');
    await loc('.po-model-list').waitFor();
    assert.equal(await loc('.po-model-list .model-tile').count(),6);
    assert(await loc('#po-weight-study').isDisabled());
    for(const width of [320,360,390,768,920,1280,w]){
      await p.setViewportSize({width,height:920});
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
    }
    for(const k of ['vrs','hltv','elo']){
      await loc('#tile-'+k).click();
      assert.equal(new URL(p.url()).pathname,'/modelos');
      assert.equal(await loc('#tile-'+k).getAttribute('aria-pressed'),'true');
      await loc('header .brand').click();
      await loc('#playoffsModel').waitFor();
      assert.equal(await loc('#playoffsModel').inputValue(),k);
      await loc('.po-suggest').click();await p.getByText('Aplicar ao rascunho').click();
      assert.equal(await loc('.po-picked').count(),8);
      await go('/modelos?fase=playoffs');await loc('.po-model-list').waitFor();
    }
    await loc('#tile-custom').click();
    await loc('.po-editor .mix-vrs input[type=number]').fill('77');
    await loc('.po-editor summary').first().click();
    await loc('.po-editor details input').nth(1).fill('9');
    const values=()=>loc('.po-duel-result').last().innerText();
    const a=await values();
    await loc('.po-duel select').last().selectOption('5');assert.notEqual(await values(),a);
    await loc('.po-editor form input').fill('Local '+w);
    await loc('.po-editor form button.outline').click();await loc('.po-editor dialog .primary').click();
    await p.getByText(/salvo e conferido/).waitFor();
    await loc('.po-community summary').first().click();
    await loc('.po-community button').first().waitFor();
    await loc('.po-editor .po-actions .primary').click();await loc('header .brand').click();
    await loc('#playoffsModel').waitFor();assert.equal(await loc('#playoffsModel').inputValue(),'custom');
    await loc('.po-suggest').click();await p.getByText('Aplicar ao rascunho').click();
    await loc('.po-save summary').click();
    if(w===390)await loc('#participantChoice').selectOption({label:'É minha primeira participação'});
    await loc('#nick').fill('Local '+w);await loc('#saveButton').click();
    await loc('.po-accept input').check();await loc('#confirmSave').click();
    await p.getByText(/Revisão 1 confirmada no servidor/).waitFor();
    await loc('.po-bracket-link').click();await loc('.pa-axis').waitFor();
    await p.getByText(/Cartão registrado/).first().waitFor();
    await go('/ranking?fase=playoffs');await loc('.po-standings summary').first().click();
    await p.getByText(/Modelo personalizado · Revisão/).first().waitFor();
    assert.deepEqual(errors,[]);console.log('OK',w);await p.close();
  }
}finally {await browser?.close();srv.kill();}
