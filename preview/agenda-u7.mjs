// U7 only. Inject an in-memory shortcut into the local preview. Never bundled in dist.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const {origin,hostname}=new URL(process.argv[2]);
assert.equal(hostname,'127.0.0.1');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const out='preview/agenda-u7';
await mkdir(out,{recursive:true});
try {
  for(const width of [1440,390,360]){
    const mobile=width<500;
    const p=await browser.newPage({viewport:{width,height:mobile?844:900},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
    p.setDefaultTimeout(5500);
    await p.route('**/*',r=>r.request().url().startsWith(origin+'/') && r.request().method()==='GET'?r.continue():r.abort());
    await p.goto(origin+'/partidas?fase=playoffs');
    await p.locator('.phase-agenda:visible').waitFor();
    await p.addStyleTag({content:`
      .u7 {display:inline-flex;gap:8px;align-items:center;justify-content:center;border:1px solid #91a47a94;background:#0c1216ba;border-radius:7px;color:#e1f1c6;font-size:.875rem;font-weight:650;padding:7px 12px;min-height:38px}
      .u7:hover,.u7:focus-visible{border-color:var(--acid);color:var(--acid)}
      .u7 svg {width:17px;height:17px;color:var(--acid)}
      .u7-row {display:flex;align-items:center;flex-wrap:wrap;gap:10px}
      .u7-back {margin:8px 0}
      @media(max-width:600px){.u7{min-height:44px}.u7-row{gap:7px}.u7-row .u7{width:100%}}
    `});
    await p.evaluate(()=>{
      const nav=document.querySelector('.matches-hero .phase-picker');
      const row=document.createElement('div');
      row.className='u7-row';
      nav.before(row);row.append(nav);
      const action=(label,path)=>{
        const b=document.createElement('button');
        const ns='http://www.w3.org/2000/svg',icon=document.createElementNS(ns,'svg'),shape=document.createElementNS(ns,'path');
        icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
        shape.setAttribute('d',path);shape.setAttribute('fill','none');shape.setAttribute('stroke','currentColor');
        shape.setAttribute('stroke-width','1.8');icon.append(shape);
        b.type='button';b.className='u7';b.append(icon,label);
        return b;
      };
      const jump=action('Horários e resultados','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 5v7l5 3');
      row.append(jump);
      jump.onclick=()=>{
        const target=[...document.querySelectorAll('#sectionContent section.agenda,#sectionContent section.phase-agenda')].find(n=>n.getClientRects().length);
        if(!target)return;
        const y=scrollY;
        target.querySelector('.u7-back')?.remove();
        const back=action('Voltar à chave','M2 4h6v5H2zM2 15h6v5H2zM8 6.5h4v11H8M12 12h4M16 9h6v6h-6z');
        back.classList.add('u7-back');
        target.prepend(back);
        const title=target.querySelector('h2');
        title.tabIndex=-1;title.focus({preventScroll:true});
        target.scrollIntoView({behavior:'instant',block:'start'});
        back.onclick=()=>{back.remove();jump.focus({preventScroll:true});window.scrollTo({top:y,behavior:'instant'});};
      };
    });
    const jump=p.locator('.matches-hero .u7');
    for(const stage of ['Playoffs','Stage 3','Playoffs']){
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
      const back=agenda.locator('.u7-back');
      if(mobile)await back.tap();else await back.press('Enter');
      assert.equal(await p.evaluate(()=>scrollY),y);
      assert(await jump.evaluate(n=>n===document.activeElement));
      assert.equal(await tab.getAttribute('aria-current'),'page');
      console.log(width,stage,'atalho, fuso, foco e retorno OK');
    }
    await p.close();
  }
}finally{await browser.close();}
