import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const {origin,hostname}=new URL(process.argv[2]);
const local=hostname==='127.0.0.1';
assert(local||origin==='https://pickem-dos-broxinhas.marcosvtm.chatgpt.site');
const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH});
const out=local?'.local/inicial-ensaio':'.local/inicial-publicada';
mkdirSync(out,{recursive:true});
const names=['Agenda do Stage 1','Agenda do Stage 2','Agenda do Stage 3','Agenda dos Playoffs'];
try{
  for(const width of [1440,390]){
    const p=await chrome.newPage({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500,serviceWorkers:'block'});
    const errors=[];
    p.setDefaultTimeout(10000);
    p.on('pageerror',err=>errors.push(err.message));
    await p.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().method()==='GET'?r.continue():r.abort());
    await p.goto(origin+'/');
    const list=p.locator('#phaseAgendas > details');
    const titles=list.locator('summary');
    const opened=()=>list.evaluateAll(nodes=>nodes.map(el=>el.open));
    const expected=names.map((s,i)=>s+(i<3?' · Histórico':'')).reverse();
    await list.first().locator('.agenda-row').first().waitFor();
    assert.deepEqual(await titles.allTextContents(),expected);
    assert.deepEqual(await opened(),[true,false,false,false]);
    await list.first().evaluate(n=>n.scrollIntoView());
    await p.screenshot({path:out+'/'+width+'.png'});
    await list.first().getByText('Ver mapas',{exact:true}).first().click();
    const maps=list.first().locator('.agenda-maps:visible');
    await maps.first().waitFor();
    await titles.nth(1).click();
    const round=list.nth(1).locator('select');
    await round.selectOption({index:0});
    await round.focus();
    if(local){
      let done=3;
      await p.route('**/api/stages',async r=>{
        const res=await r.fetch(),data=await res.json();
        data.stages.forEach((s,i)=>{s.completed=i<done;s.displayStatus=s.completed?'completed':'future';s.picksOpen=false;});
        await r.fulfill({response:res,json:data});
      });
      const refresh=async n=>{
        done=n;
        const catalog=p.waitForResponse(r=>r.url().endsWith('/api/stages'));
        await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
        await catalog;
        await p.waitForFunction(n=>document.querySelectorAll('#phaseAgendas > details > summary').length===4 &&
          [...document.querySelectorAll('#phaseAgendas > details > summary')].filter(t=>t.textContent.includes('Histórico')).length===n,n);
      };
      await refresh(4);
      assert.deepEqual(await titles.allTextContents(),names.map(s=>s+' · Histórico').reverse());
      assert.deepEqual(await opened(),[true,true,false,false]);assert.equal(await maps.count(),1);
      for(const n of [2,1,0,3]){
        await refresh(n);
        assert.deepEqual(await titles.allTextContents(),[...names.slice(n),...names.slice(0,n).reverse().map(s=>s+' · Histórico')]);
      }
      assert.deepEqual(await opened(),[true,true,false,false]);assert.equal(await maps.count(),1);
      assert(await round.evaluate(el=>el===document.activeElement&&el.selectedIndex===0));
    }
    await p.locator('.hero-home .phase-picker a[href*="stage-3"]').click();
    await p.locator('.swiss-agenda[open]').waitFor();
    assert.deepEqual(await titles.allTextContents(),expected);
    assert.deepEqual(await opened(),[false,true,false,false]);
    await p.locator('.hero-home .phase-picker a[href*="playoffs"]').click();
    await maps.first().waitFor();
    assert.deepEqual(await titles.allTextContents(),expected);
    assert.deepEqual(await opened(),[true,false,false,false]);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log(width,local?'transições e histórico final simulados':'produção por leitura','ordem, foco, mapas e troca de fase OK');
    await p.close();
  }
}finally{await chrome.close()}
