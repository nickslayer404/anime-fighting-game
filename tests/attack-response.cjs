// Browser smoke check for existing menus, controls, sprites and cooldowns.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  let reports=0;
  page.on('console',m=>{if(m.type()==='error'&&!m.location().url?.includes('/assets/audio/')&&reports++<8)console.log('Page error',m.text().slice(0,350))});
  page.on('response',r=>{if(r.status()>=400&&!r.url().includes('/assets/audio/')&&!r.url().endsWith('/favicon.ico'))errors.push(r.url())});
  await page.goto(process.env.GAME_URL||pathToFileURL(path.resolve('dist/index.html')).href);
  await page.waitForFunction(()=>typeof window.previewDiagnostics==='function',null,{timeout:60000}).catch(async e=>{
    console.log('Load status',await page.locator('#load-status').textContent());throw e;
  });
  const click=selector=>page.locator(selector).click();
  await click('#menu-versus');
  for(const [a,b] of [['luffy','enel'],['mitsos','nick-slayer'],['nick-slayer','luffy'],['enel','mitsos']]){
   if(a!=='luffy')await click('#return-selection');
   await click('#select-roster-1 [data-pick="'+a+'"]');
   await click('#select-roster-2 [data-pick="'+b+'"]');
   const spectate=a==='nick-slayer'&&b==='enel';
   await click(spectate?'#select-spectate':'#select-local');
   await click('#select-confirm-1');await click('#select-confirm-2');
   await click('#select-start');await click('#arena-roster [data-arena=onigashima]');
   await click('#arena-confirm');await click('#vs-skip');
   await page.waitForFunction(()=>window.previewDiagnostics().combat?.matchState==='FIGHTING');
   await page.evaluate(()=>{
    let current=null;
    window.samples=[];if(window.instrumented)return;window.instrumented=true;
    const arena=CombatArena.prototype,view=CombatView.prototype;
    const input=arena.input, draw=view.draw;
    addEventListener('keydown',e=>{if(['KeyF','KeyG','KeyE','KeyR'].includes(e.code))current={key:e.code,start:performance.now()}},true);
    arena.input=function(i,k,down,...rest){
      if(current&&i===0&&down)current.input=performance.now()-current.start;
      return input.call(this,i,k,down,...rest);
    };
    view.draw=function(game,...rest){
      const ret=draw.call(this,game,...rest);
      if(current&&game.fighters[0].attack){
        const c=game.fighters[0];
        current.ms=performance.now()-current.start;
        current.frame=c.sprite()?.index??c.animator.index;
        current.attack=c.attack.key;
        samples.push(current);
        current=null;
      }
      return ret;
    };
   });
   for(const key of [...'rfgfgfgfgefgfgrfgfgfgfgefgfgr']){
     if(key==='r')await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.special.ready);
     await page.waitForFunction(()=>!window.previewDiagnostics().combat.players[0].attack);
     const n=await page.evaluate(()=>samples.length);
     await page.keyboard.press(key);
     await page.waitForFunction(n=>samples.length>n,n,{timeout:3000});
   }
   const data=await page.evaluate(()=>samples);
   assert.equal(data.length,29);console.log('SAMPLE',a,JSON.stringify(data.map(x=>[x.key,Number(x.input.toFixed(2)),Number(x.ms.toFixed(2)),x.frame])));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
