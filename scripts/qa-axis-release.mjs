// Compare the approved, offline reference with the actual Partidas page before kickoff.
// No receipt or server write. A simulated feed is allowed on loopback only.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {verify} from '../preview/conectores/validate.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const {origin,hostname}=new URL(process.argv[2]);
const local=hostname==='127.0.0.1';
assert(local||origin==='https://pickem-dos-broxinhas.marcosvtm.chatgpt.site');
const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH});
const errors=[],out='.local/axis72-'+(local?'local':'prod');
mkdirSync(out,{recursive:true});
function snapshot(){
  const board=document.querySelector('.pa-board'),area=board.getBoundingClientRect();
  const paths=[...board.querySelectorAll('.pa-links path')].map(el=>{
    const s=getComputedStyle(el);
    return [el.dataset.edge,el.getAttribute('d'),s.stroke,s.strokeWidth,s.strokeDasharray,s.strokeLinejoin,s.opacity];
  });
  const positions=[...board.querySelectorAll('.pa-node,.pa-podium')].map(el=>{
    const r=el.getBoundingClientRect();
    return [el.dataset.destination,el.dataset.kind,r.x-area.x,r.y-area.y,r.width,r.height];
  });
  return {paths,positions,legend:document.querySelector('.pa-legend').textContent,
    teams:[...board.querySelectorAll('.pa-team')].map(b=>[b.dataset.team,b.ariaPressed])};
}
try{
  for(const width of [1440,390]){
    const ctx=await chrome.newContext({viewport:{width,height:width===390?844:900},hasTouch:width===390,isMobile:width===390,serviceWorkers:'block'});
    const p=await ctx.newPage(),ref=await ctx.newPage();
    p.setDefaultTimeout(12000);
    p.on('pageerror',err=>errors.push(err.message));
    let simulate=false;
    await p.route('**/*',async r=>{
      const u=new URL(r.request().url());
      if(r.request().method()!=='GET'){
        // Block every write, distinguishing the hosting provider's browser check from app requests.
        if(local||u.origin!==origin||!u.pathname.startsWith('/cdn-cgi/challenge-platform/'))errors.push('non-GET');
        return r.abort();
      }
      if(u.origin!==origin)return r.abort();
      if(local&&simulate&&u.pathname==='/api/results'&&u.searchParams.get('stage')==='sg26-playoffs'){
        const res=await r.fetch(),data=await res.json();
        data.winners={q1:'g2_esports'};
        return r.fulfill({response:res,json:data});
      }
      return r.continue();
    });
    await ref.goto(new URL('../preview/conectores/revisada.html',import.meta.url).href);
    await p.goto(origin+'/partidas?fase=playoffs');
    const ready=async()=>{
      await p.locator('.phase-agenda .agenda-row').first().waitFor();
      await p.locator('.pa-links path').first().waitFor({state:'attached'});
      await p.bringToFront();
      await p.evaluate(()=>document.fonts.ready);
      await p.waitForFunction(()=>document.querySelector('.pa-links path')?.getTotalLength()>20);
    };
    await ready();
    const cases=['empty','partial','quarters','one','ex1','ex2','top','bottom','full','project'];
    if(local)cases.push('mixed');
    for(const scenario of cases){
      if(scenario==='mixed'){
        simulate=true;
        await p.reload();await ready();
        await p.locator('.pa-q1[data-kind=official]').waitFor();
      }
      await ref.selectOption('#test',scenario);
      await p.evaluate(which=>{
        const tools=document.querySelectorAll('.pa-tools button');
        tools[2].click();
        const pick=(k,i=0,pin=false)=>document.querySelector('.pa-'+k+' [data-slot="'+i+'"]').dispatchEvent(
          new MouseEvent('click',{bubbles:true,shiftKey:pin}));
        if(which==='empty')return;
        if(which==='project')return tools[0].click();
        if(which==='mixed'){pick('q2');pick('q3',0,true);tools[0].click();return;}
        pick('q1');pick('q3');
        if(which==='partial')return;
        pick('q2');pick('q4');
        if(which==='quarters')return;
        pick('s1',Number(['ex2','bottom'].includes(which)));
        if(which==='one')return;
        pick('s2',Number(['ex1','bottom','full'].includes(which)));
        if(which==='full'){pick('final');pick('bronze',1);}
      },scenario);
      // Let phase mounting, CSS layout and ResizeObserver finish before sampling the SVG.
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      await p.evaluate(verify);
      const expected=await ref.evaluate(snapshot),actual=await p.evaluate(snapshot);
      if(JSON.stringify(actual)!==JSON.stringify(expected))console.log(width,scenario,actual.paths[0],expected.paths[0]);
      assert.deepEqual(actual,expected);
      if(['empty','ex1','ex2','full','mixed'].includes(scenario))await p.locator('.pa-axis').screenshot({path:out+'/'+width+'-'+scenario+'.png'});
    }
    console.log(width,cases.length,'cenários idênticos à prévia',local?'isolado':'produção');
    await ctx.close();
  }
  assert.deepEqual(errors,[]);
}finally{await chrome.close()}
