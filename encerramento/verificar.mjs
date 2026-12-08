import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { examples } from './ensaio.mjs';
import { previewEdition } from '../scripts/hall-edicao.js';

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const archive=(await examples()).map(previewEdition);
const origin='https://broxas.invalid';
const path=p=>fileURLToPath(new URL(p,import.meta.url));
const shell=await readFile(path('../dist/ranking.html'),'utf8');
const pageHTML=shell.replace('</head>','<link rel="stylesheet" href="/hall/hall.css"></head>')
  .replace('<section class="panel" id="overallBoard" hidden>','<div id="demo"></div><section class="panel" id="overallBoard" hidden>')
  .replace('<script type="module" src="/js/ranking.js"></script>','');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
try {
  for(const width of [1280,390,360,320]) {
    const p=await browser.newPage({viewport:{width,height:width>600?900:844},hasTouch:true,acceptDownloads:true});
    p.setDefaultTimeout(5500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',route=>{
      const {origin:host,pathname:name}=new URL(route.request().url());
      if(host!==origin || route.request().method()!=='GET') {errors.push('rede externa');return route.abort();}
      if(name==='/ranking') return route.fulfill({contentType:'text/html; charset=utf-8',body:pageHTML});
      if(name.startsWith('/hall/')) return route.fulfill({path:path('./'+name.slice(6))});
      if(name.startsWith('/assets/')||name.endsWith('.css'))return route.fulfill({path:path('../dist'+name)});
      errors.push(name);return route.abort();
    });
    await p.goto(origin+'/ranking');
    const render=async (version,extra=false)=>{
      await p.evaluate(async({entries,extra})=>{
        const {installHall,previewHall}=await import('/hall/hall.js');
        const board=document.querySelector('#overallBoard');
        if(installHall(board,entries)!==false)throw Error('Demonstração não pode ativar o ranking');
        if(extra)entries[0].rows.filter(r=>r.place===1).forEach((r,j)=>r.nick=j?'Relâmpago Marquinhos':'<script>nome longo escrito sem HTML</script>');
        previewHall(document.querySelector('#demo'),entries);
        await Promise.all([...document.querySelectorAll('#demo img')].map(i=>i.decode()));
      },{entries:archive.slice(0,version),extra});
    };
    const root=p.locator('#demo');
    for(const revision of [1,2]) {
      if (revision===2) await p.reload();
      await render(revision);
      const winners=root.locator('.bh-winner-cards summary');
      assert.equal(await winners.count(),revision===1?2:1);
      await winners.first().focus();await p.keyboard.press('Enter');
      assert.equal(await root.locator('.bh-winner-cards a:visible').count(),4);
      await p.keyboard.press('Enter');
      await root.locator('.bh-history>summary').tap();
      assert.equal(await root.locator('.bh-group').count(),5);
      assert.equal(await root.locator('.bh-all details').count(),5);
      assert.equal(await root.locator('.bh-all a').count(),15);
      assert.equal(await root.locator('.bh-sport h3').innerText(),'MOUZ');
      assert.equal(await root.locator('a').evaluateAll(nodes=>nodes.every(a=>a.pathname==='/ranking'&&a.hash.length===37)),true);
      if(width===390 || width===1280) {
        await root.screenshot({path:path('./'+(revision===1?'compartilhado':'individual')+'-'+width+'.png'),animations:'disabled'});
      }
      for(const row of await root.locator('.bh-all summary').all())await row.click();
      assert.equal(await root.locator('.bh-all a:visible').count(),15);
      if (revision===2) {
        await root.locator('.bh-versions>summary').click();
        await root.locator('.bh-versions details summary').first().click();
        await root.locator('.bh-versions .bh-record').waitFor();
        assert.equal(await root.locator('.bh-versions .bh-all details').count(),5);
      }
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      console.log('Exportando',width,revision); const [download]=await Promise.all([p.waitForEvent('download',{timeout:12000}),root.locator('.bh-action button').click()]).catch(async e=>{console.log('Status',await root.locator('.bh-action').innerText(),errors);throw e;});
      assert.equal(download.suggestedFilename(),'ensaio-broxinhas-singapura-2026-v'+revision+'.png');
      assert.equal(await root.locator('.bh-action a[download]').count(),1);
      const buffer=await readFile(await download.path());
      assert.equal(buffer.readUInt32BE(16),1080);
      assert(buffer.readUInt32BE(20)>=1200 && buffer.length>20000);
      if(width===1280)await download.saveAs(path('./arte-'+revision+'.png'));
    }
    await render(1,true);
    await root.locator('.bh-history>summary').click();
    assert.equal(await root.locator('script').count(),0);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.evaluate(async entries=>{
      // Synthetic UI state only, never exported to a site.
      const {installHall}=await import('/hall/hall.js');
      const board=document.querySelector('#overallBoard');
      if(!installHall(board,entries.map(e=>({...e,status:'definitivo'}))))throw Error('instalação');
      if(!board.previousElementSibling.hidden)throw Error('fase');
      board.hidden=false;await Promise.resolve();
      if(board.previousElementSibling.hidden)throw Error('geral');
      board.hidden=true;await Promise.resolve();
      if(!board.previousElementSibling.hidden)throw Error('fase');
    },archive);
    assert.deepEqual(errors,[]);
    console.log(width,'OK · bloqueio, cartões, pódios, correção, retorno entre fases, toque, teclado e duas imagens');
    await p.close();
  }
} finally {await browser.close()}
