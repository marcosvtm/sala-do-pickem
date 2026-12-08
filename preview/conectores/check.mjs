import {createRequire} from 'node:module';
import {verify} from './validate.js';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH});
const errors=[];
const file=new URL('index.html',import.meta.url).href;
const out='preview/conectores/evidencias/';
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
    for(const scenario of ['ex1','ex2','top','bottom','empty','partial','quarters','one','full','mixed','project']){
      await p.selectOption('#test',scenario);
      const stats=await p.evaluate(verify);
      const expected={empty:0,partial:2,quarters:4,one:6};
      assert.equal(stats.defined,expected[scenario]??8);
      await screen(scenario);
    }
    await p.close();
  }
  const page=await chrome.newPage();
  await page.goto(file);
  await page.evaluate(verify);
  const widths=[320,360,390,430,600,768,879,880,881,1024,1180,1440,1920,390];
  for(const width of widths){
    await page.setViewportSize({width,height:920});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.evaluate(verify);
    const count=await page.evaluate(`(()=>{
      const check=${verify.toString()};
      const choose=(key,i)=>document.querySelector('.pa-'+key+' [data-slot="'+i+'"]').click();
      const sel=document.querySelector('#test');
      sel.value='empty';
      let gaps=0;
      for(let n=0;n<64;n++){
        sel.dispatchEvent(new Event('change'));
        if(!n)check();
        ['q1','q2','q3','q4','s1','s2'].forEach((k,i)=>choose(k,(n>>i)&1));
        const stats=check();
        if(stats.defined!==8)throw Error('trilha incompleta');
        gaps+=stats.bridges;
      }
      return gaps;
    })()`);
    console.log(width,64,'combinações',count,'passagens protegidas');
  }
  assert.deepEqual(errors,[]);
}finally{await chrome.close()}
