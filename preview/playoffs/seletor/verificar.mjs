import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE);
const dir='preview/playoffs/seletor/';
const port=6100+process.pid%1400,origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['preview/playoffs/serve-home.mjs',String(port)],{windowsHide:true,env:{...process.env,PO_REFS:'1'},stdio:['ignore','pipe','inherit']});
let browser;
try {
 await once(server.stdout,'data');
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
 for(const variant of ['A','B']) for(const w of [1440,390,320,768]) {
  const p=await browser.newPage({viewport:{width:w,height:w===1440?960:844},hasTouch:w<800,reducedMotion:'reduce'});
  p.setDefaultTimeout(3500);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.route('**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  await p.goto(origin+'/?fase=playoffs');
  const loc=sel=>p.locator(sel),slot=k=>loc('[data-pos="'+k+'"]'),btn=k=>slot(k).locator('.pick-trigger');
  await loc('.po-tree').waitFor();
  await p.evaluate(()=>document.fonts.ready);
  const heights=()=>loc('.po-slot').evaluateAll(nodes=>nodes.map(n=>n.offsetHeight));
  const original=await heights();
  await p.addStyleTag({path:dir+'propostas.css'});await p.addScriptTag({path:dir+'propostas.js'});
  await p.evaluate(async v=>window.mountChoices(await (await fetch('/api/playoffs/edition')).json(),v),variant);
  assert.deepEqual(await heights(),original);
  const menu=loc('#choice-preview');
  async function fit(){
   await menu.waitFor();
   assert(await menu.evaluate(n=>{const r=n.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth && n.scrollWidth<=n.clientWidth+1;}),'overflow '+w);
  }
  await loc('.playoff-board').evaluate(n=>n.scrollIntoView({block:'start'}));
  await p.waitForTimeout(230);
  if(w<800)await btn('q2').tap();else await btn('q2').click();
  await fit();
  await menu.evaluate(n=>Promise.all([...n.querySelectorAll('img')].map(i=>i.decode())));
  if(w===1440||w===390) {
    const b=await loc('.playoff-board').boundingBox();
    await p.screenshot({path:dir+variant+'-'+w+'.png',clip:{x:Math.max(0,b.x-8),y:Math.max(0,b.y-6),width:b.width+16,height:b.height+12},animations:'disabled'});
  }
  await p.keyboard.press('ArrowDown');await p.keyboard.press('Enter');
  assert.equal(await slot('q2').locator('select').inputValue(),'natus_vincere');
  await btn('q2').press('Enter');await p.keyboard.press('Escape');assert(await menu.isHidden());
  assert(await btn('q2').evaluate(n=>document.activeElement===n));
  await btn('q2').click();await menu.locator('button').first().click();
  await btn('s1').click();await menu.locator('button').first().click();
  await btn('bronze').click();await fit();await menu.locator('.none').click();
  assert.equal(await slot('bronze').locator('select').inputValue(),'');
  await p.setViewportSize({width:w,height:460});
  await btn('q1').evaluate(n=>window.scrollTo({top:scrollY+n.getBoundingClientRect().bottom-innerHeight+12,behavior:'instant'}));
  await p.waitForTimeout(210);
  await btn('q1').click();await fit();
  assert((await menu.boundingBox()).y < (await btn('q1').boundingBox()).y);
  await p.keyboard.press('Escape');assert.deepEqual(errors,[]);
  console.log('OK',variant,w);await p.close();
 }
} finally {await browser?.close();server.kill();}
