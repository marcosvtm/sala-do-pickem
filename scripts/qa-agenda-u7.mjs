import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const {origin,hostname}=new URL(process.argv[2]);
const local=hostname==='127.0.0.1';
assert(local||origin==='https://pickem-dos-broxinhas.marcosvtm.chatgpt.site');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const out=local?'preview/u7-validado':'.local/u7-producao';
await mkdir(out,{recursive:true});
try {
  for(const width of [1440,390,360]){
    const mobile=width<500;
    const p=await browser.newPage({viewport:{width,height:mobile?844:900},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
    p.setDefaultTimeout(5500);
    await p.route('**/*',r=>r.request().url().startsWith(origin+'/') && r.request().method()==='GET'?r.continue():r.abort());
    const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(origin+'/partidas?fase=playoffs');
    await p.locator('.phase-agenda:visible').waitFor();
    const jump=p.locator('.matches-hero .agenda-shortcut');
    for(const stage of ['Playoffs','Stage 3','Stage 2','Stage 1','Playoffs']){
      const tab=p.locator('.matches-hero .phase-picker a').filter({hasText:stage});
      if(!await tab.getAttribute('aria-current'))await tab.click();
      const agenda=p.locator('section:is(.agenda,.phase-agenda):visible').filter({hasText:stage});
      await agenda.filter({hasText:'Cuiabá'}).waitFor();
      await p.evaluate(()=>document.fonts.ready);
      const save=async suffix=>{if(stage==='Playoffs' && width!==360)await p.screenshot({path:out+'/'+width+'-'+suffix+'.png'});};
      await save('inicio');
      const y=await p.evaluate(()=>scrollY);
      if(mobile)await jump.tap();else await jump.press('Enter');
      assert.equal(await p.evaluate(()=>document.activeElement.tagName),'H2');
      assert(await agenda.evaluate(el=>el.getBoundingClientRect().top<innerHeight-150));
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await save('agenda');
      if(!mobile){
        assert.equal(await p.evaluate(()=>getComputedStyle(document.activeElement).outlineWidth),'3px');
        await p.keyboard.press('Shift+Tab');
        assert(await agenda.locator('.agenda-shortcut').evaluate(el=>el===document.activeElement));
      }
      const spirit=agenda.locator('.agenda-row img[src$="/spirit.svg"]');
      if(await spirit.count()){
        assert(await spirit.first().evaluate(n=>getComputedStyle(n).filter.includes('invert(0.94)')&&n.naturalWidth>0));
        console.log('Spirit',stage,width,'OK');
      }
      const back=agenda.locator('.agenda-shortcut');
      if(mobile)await back.tap();else await back.press('Enter');
      assert.equal(await p.evaluate(()=>scrollY),y);
      assert(await jump.evaluate(n=>n===document.activeElement));
      assert.equal(await tab.getAttribute('aria-current'),'page');
      console.log(width,stage,'atalho, fuso, foco e retorno OK');
    }
    assert.deepEqual(errors,[]);
    await p.close();
  }
}finally{await browser.close();}
