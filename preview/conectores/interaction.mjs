import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {verify} from './validate.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH});
const errors=[];
try {
  for(const width of [1440,390]){
    const touch=width===390;
    const p=await chrome.newPage({viewport:{width,height:touch?844:900},hasTouch:touch,isMobile:touch});
    p.setDefaultTimeout(4500);
    p.on('pageerror',err=>errors.push(err.message));
    await p.goto(new URL(process.argv.includes('--integrated') ? '../../.local/integrated-axis.html' : 'revisada.html',import.meta.url).href);
    const use=async name=>p.selectOption('#test',name);
    const row=(key,slot=0)=>p.locator('.pa-'+key+' [data-slot="'+slot+'"]');
    const kind=key=>p.locator('.pa-'+key).getAttribute('data-kind');
    const at=(key,slot=0)=>row(key,slot).getAttribute('data-team');
    const action=el=>touch?el.tap():el.press('Enter');
    const tool=name=>p.getByRole('button',{name,exact:true});
    const check=async n=>assert.equal((await p.evaluate(verify)).defined,n);
    const legend=await p.locator('.pa-legend').innerText();
    await use('full');
    assert.deepEqual(await Promise.all([at('final'),at('final',1),at('bronze'),at('bronze',1)]),['g2_esports','furia','fut_esports','vitality']);
    await action(row('s1',1)); await check(8);
    assert.equal(await at('final'),'fut_esports');assert.equal(await at('bronze'),'g2_esports');
    assert.equal(await kind('final'),'future');assert.equal(await kind('bronze'),'choice');
    if(!touch)assert(await row('s1',1).evaluate(el=>el===document.activeElement&&getComputedStyle(el).outlineWidth==='2px'));
    await action(tool('Desfazer'));await check(8);assert.equal(await kind('final'),'choice');
    await action(row('q1',1));await check(6);
    assert.equal(await kind('s1'),'future');assert.equal(await kind('s2'),'choice');
    await action(tool('Limpar cenário'));await check(0);
    await row('q2').press('Shift+Enter');assert.equal(await kind('q2'),'fixed');
    await action(row('q1'));await action(tool('Projetar favoritos'));await check(8);
    assert.equal(await kind('q2'),'fixed');assert.equal(await kind('q3'),'projected');
    await action(tool('Simular resultado da Q1'));await check(8);
    assert.equal(await kind('q1'),'official');assert.equal(await kind('q2'),'fixed');
    await action(tool('Limpar cenário'));await check(1);
    await action(tool('Simular resultado da Q1'));await check(1);
    assert.equal(await at('s1'),'g2_esports');assert(await row('q1').isDisabled());
    await use('empty');
    await row('q1').press('m');
    const to=p.locator('.pa-move select').nth(1);
    await to.selectOption('bronze');
    assert.equal(await p.locator('.pa-route:not(.pa-warm)').evaluateAll(ps=>ps.every(x=>getComputedStyle(x).strokeDasharray==='none')),true);
    assert.equal(await p.locator('.pa-route.pa-warm').count(),1);
    await action(tool('Aplicar'));await check(2);
    assert.equal(await at('bronze'),'g2_esports');
    assert.equal(await at('final'),null);
    await action(row('q2'));await check(4);assert.equal(await at('final'),'fut_esports');
    await use('ex2');await use('empty');
    await p.locator('.pa-board').evaluate(n=>n.scrollIntoView({block:'start'}));
    const center=async el=>{const {x,y,width:w,height:h}=await el.boundingBox();return {x:x+w/2,y:y+h/2}};
    const start=await center(row('q1').locator('img')),end=await center(p.locator('.pa-final'));
    const session=await p.context().newCDPSession(p);
    const finger=(type,pt)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]});
    if(touch){
      await finger('touchStart',start);
      // Model a finger crossing the screen rather than a two-event synthetic fling.
      for(let step=1;step<=15;step++){
        await finger('touchMove',{x:start.x+(end.x-start.x)*step/15,y:start.y+(end.y-start.y)*step/15});
      }
      await p.waitForTimeout(130);
    }else{
      await p.mouse.move(start.x,start.y);await p.mouse.down();
      await p.mouse.move(end.x,end.y,{steps:9});
    }
    await p.locator('.pa-final.pa-dest').waitFor();
    assert.equal(await p.locator('.pa-route').count(),2);
    assert(await p.locator('.pa-route').evaluateAll(list=>list.every(el=>getComputedStyle(el).strokeDasharray==='none')));
    if(touch)await finger('touchEnd');else await p.mouse.up();
    await check(2);assert.equal(await at('final'),'g2_esports');assert.equal(await at('bronze'),null);
    await tool('Desfazer').evaluate(b=>b.scrollIntoView({block:'center'}));
    if(touch){
      await p.waitForTimeout(350);
      const undoPoint=await center(tool('Desfazer'));
      await finger('touchStart',undoPoint);
      await finger('touchEnd');
    }else await action(tool('Desfazer'));
    await p.locator('.pa-done').first().waitFor({state:'detached'});await check(0);
    assert.equal(await p.locator('.pa-legend').innerText(),legend);
    console.log(width,'hipóteses, desfazer, invalidação, limpar, fixar, projeção, atualização, movimento por teclado e arraste',touch?'touch':'mouse','OK');
    await p.close();
  }
  assert.deepEqual(errors,[]);
}finally{await chrome.close()}
