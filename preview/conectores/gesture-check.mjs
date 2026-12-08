// Isolate Chrome's synthesized click from the ranking/scenario engine.
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH});
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
const original=execFileSync('git',['show','8d60962:dist/js/playoff-axis.js'],{encoding:'utf8'});
const revised=read('revisada.html');
const v70=revised.replace(/function draw\(board,[\s\S]*?(?=function mountPlayoffAxis)/,original.slice(original.indexOf('function connection('),original.indexOf('export function mountPlayoffAxis')))
  .replace('for (const k of keys) resize.observe(panels[k]);','')
  .replace(/\.pa-links path \{stroke:#627078;[\s\S]*?(?=\.lab \{)/,'');
const control='<meta name="viewport" content="width=device-width,initial-scale=1"><button style="width:90px;height:38px;margin:36px 90px">Desfazer</button><div style="height:1300px;touch-action:none"></div>';
console.log('Chrome',chrome.version());
try{
for(const [label,html] of [['controle',control],['v70',v70],['revisada',revised]]){
  const p=await chrome.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const session=await p.context().newCDPSession(p);
  const finger=(type,pt)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[pt]:[]});
  const center=async el=>{const {x,y,width,height}=await el.boundingBox();return{x:x+width/2,y:y+height/2}};
  const mock=label==='controle';
  await p.goto('data:text/html;base64,'+Buffer.from(html).toString('base64'));
  p.setDefaultTimeout(3000);
  const undo=p.getByRole('button',{name:'Desfazer',exact:true});
  await p.evaluate(()=>{
    window.traces=[];
    for(const type of ['touchend','pointerup','click'])document.addEventListener(type,e=>{
      if(e.target.textContent==='Desfazer')window.traces.push([type,e.defaultPrevented]);
    },true);
  });
  for(const [steps,hold,delay] of [[2,0,0],[2,0,550],[2,140,100],[15,130,350]]){
    if(!mock){await p.selectOption('#test','empty');await p.click('#restart');}
    await p.locator(mock?'div':'.pa-board').first().evaluate(el=>el.scrollIntoView({block:'start'}));
    const start=mock?{x:33,y:90}:await center(p.locator('.pa-q1 img').first());
    const end=mock?{x:195,y:529}:await center(p.locator('.pa-final'));
    await finger('touchStart',start);
    for(let i=1;i<=steps;i++)await finger('touchMove',steps===2&&i===1?{x:start.x,y:start.y+22}:
      {x:start.x+(end.x-start.x)*i/steps,y:start.y+(end.y-start.y)*i/steps});
    if(!mock)await p.locator('.pa-final.pa-dest').waitFor();
    if(hold)await p.waitForTimeout(hold);
    await finger('touchEnd');
    if(!mock)assert.equal(await p.locator('.pa-team[aria-pressed="true"]').count(),2);
    await undo.evaluate(el=>{window.traces=[];el.scrollIntoView({block:'center'});});
    if(delay)await p.waitForTimeout(delay);
    const pos=await center(undo);
    await finger('touchStart',pos);await finger('touchEnd');
    await p.waitForTimeout(100);
    const trace=await p.evaluate(()=>window.traces);
    const clicked=trace.some(([type])=>type==='click');
    assert(trace.some(([type])=>type==='touchend'));
    if(!mock)assert.equal(await p.locator('.pa-team[aria-pressed="true"]').count(),clicked?0:2);
    console.log(label,steps,hold,delay,trace.map(e=>e[0]).join('/'),clicked?'OK':'sem click');
  }
  await p.close();
}
}finally{await chrome.close()}
