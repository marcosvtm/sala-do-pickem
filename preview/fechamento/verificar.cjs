const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(join(__dirname,'index.html')).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
 const failures=[];
 try{
  for(const width of [1280,390,360,320]){
   const p=await browser.newPage({viewport:{width,height:width===1280?930:844},hasTouch:width<600,offline:true});
   p.on('pageerror',e=>failures.push(e.message));
   p.on('console',m=>{if(m.type()==='error')failures.push(m.text())});
   p.on('request',r=>{if(!r.url().startsWith('file:'))failures.push(r.url())});
   async function snap(name,take=true){
    await p.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,name+' '+width);
    if(width!==320&&take)await p.screenshot({path:join(__dirname,name+'-'+width+'.png'),fullPage:true});
   }
   await p.goto(url);
   await p.locator('#overallBoard').waitFor({timeout:2000});
   assert.equal(await p.locator('.rank-nick[aria-expanded=true]').count(),2);
   assert.equal(await p.locator('.rail:visible').count(),8);
   assert.equal(await p.locator('.unpicked.pick:visible').count(),1);
   assert.equal(await p.locator('.unpicked.pick:visible img').count(),0);
   await snap('geral');
   const limits=await p.locator('.belt').first().evaluate(e=>[e.clientWidth,e.scrollWidth]);
   console.log(width,limits);
   if(width>=360)assert.equal(limits[0],limits[1]);
   else {
      const rail=p.locator('.belt').first();
      await rail.locator('button').last().focus();
      assert.ok(await rail.evaluate(e=>e.scrollLeft>0));
   }
   const control=p.locator('.pick').first();
   if(width===1280)await control.hover();else await control.tap();
   await p.locator('#tip').waitFor({timeout:1200});
   await p.keyboard.press('Escape');
   assert.equal(await p.locator('#tip').isVisible(),false);
   await p.locator('.open-card').first().focus();
   await p.keyboard.press('Enter');
   assert.equal(await p.locator('dialog .receipt-pick').count(),10);
   await p.locator('dialog [data-stage="3"]').click();
   assert.equal(await p.locator('dialog .receipt-pick').count(),8);
   await p.keyboard.press('Escape');
   assert.equal(await p.evaluate(()=>document.activeElement.className),'open-card');
   await p.locator('#refresh').click();
   assert.equal(await p.locator('.rail:visible').count(),8);
   const mode=k=>p.locator('#modes [data-mode="'+k+'"]').click();
   await mode('tres');
   assert.equal(await p.locator('.rail:visible').count(),6);
   await p.locator('[data-person-toggle="p4"]').click();
   assert.match(await p.locator('#row-p4').innerText(),/Cartão não enviado/);
   assert.equal(await p.locator('#row-p4 .open-card strong').first().textContent(),'0');
   await snap('tres',width!==390);
   await mode('abertura'); assert.ok(await p.locator('.pick.pending:visible').count());
   await mode('evidencia');assert.match(await p.locator('#row-p0').innerText(),/Sem evidência/);
   await p.locator('[data-person-toggle="p4"]').click();
   const go=async k=>{await p.locator('a[href="#'+k+'"]').click();await p.waitForFunction(a=>location.hash==='#'+a&&document.querySelector('[aria-current=page]').hash===location.hash,k)};
   await go('celebracao'); assert.equal(await p.locator('.links button').count(),2);
   await snap('celebracao',width!==360);
   await go('hall'); assert.equal(await p.locator('.sport .crest').count(),1);
   await snap('hall',width!==360);
   await p.locator('.links button').filter({hasText:'Beta'}).click();assert.match(await p.locator('#receipts').innerText(),/Revisão 2/);await p.keyboard.press('Escape');
   await mode('corrigido');assert.equal(await p.locator('.links button').count(),1);
   await snap('corrigido',width!==360);
   await mode('provisorio');assert.equal(await p.locator('.sport .crest').count(),0);
   await snap('provisorio',width!==360);
   await mode('final');await go('imagem');await snap('imagem',width!==360);
   await go('seletor');await snap('seletor',false);
   await p.close();
  }
  assert.deepEqual([...new Set(failures)],[]);
  console.log('OK · D1, cartões, teclado, toque, cenários, limites da página, escudos e rede local');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
