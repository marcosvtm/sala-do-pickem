import {createRequire} from 'node:module';
import {verify} from './validate.js';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH});
const errors=[];
const file=new URL('revisada.html',import.meta.url).href;
const out='preview/conectores/revisada/';
mkdirSync(out,{recursive:true});
try {
  for(const width of [1440,390]){
    const p=await chrome.newPage({viewport:{width,height:width<600?844:900},hasTouch:width<600,isMobile:width<600});
    p.setDefaultTimeout(4000);
    p.on('pageerror',err=>{console.log(err.message);errors.push(err.message)});
    p.on('request',r=>{if(r.url()!==file)errors.push(r.url().slice(0,25))});
    await p.goto(file);
    await p.evaluate(verify);
    const screen=async label=>p.locator('.pa-axis').screenshot({path:out+width+'-'+label+'.png'});
    let structural;
    for(const scenario of ['ex1','ex2','top','bottom','empty','partial','quarters','one','full','mixed','project']){
      await p.selectOption('#test',scenario);
      const stats=await p.evaluate(verify);
      const expected={empty:0,partial:2,quarters:4,one:6};
      assert.equal(stats.defined,expected[scenario]??8);
      const stable=Object.fromEntries(Object.entries(stats.points).filter(([edge])=>stats.mobile||edge.endsWith('bronze')));
      structural??=stable;
      assert.deepEqual(stable,structural);
      await screen(scenario);
    }
    await p.close();
  }
  const page=await chrome.newPage();
  await page.goto(file);
  await page.evaluate(verify);
  for(const width of [320,600,880,881,1024,1440,1920,390]){
    await page.setViewportSize({width,height:930});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.evaluate(verify);
    for(const scenario of ['empty','bottom','top','full']){
      await page.selectOption('#test',scenario);
      await page.evaluate(verify);
    }
    console.log(width,'redimensionamento, neutro, semis e final OK');
  }
  assert.deepEqual(errors,[]);
}finally{await chrome.close()}
