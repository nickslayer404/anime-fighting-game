const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const artifact=process.env.POLISH_BROWSER_DIR;if(artifact)fs.mkdirSync(artifact,{recursive:true});
 const save=async name=>{if(artifact)await page.screenshot({path:path.join(artifact,name+'.png'),fullPage:true});};
 const state=()=>page.evaluate(()=>window.previewDiagnostics());
 try{
  await page.goto(process.env.GAME_URL||pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);
  await page.waitForFunction(()=>window.previewDiagnostics);
  await page.locator('#menu-training').click();await page.locator('#behavior summary').click();await page.locator('#behavior [data-value="manual"]').click();
  await page.locator('#select-roster-1 [data-pick="enel"]').click();
  await page.locator('#select-roster-2 [data-pick="nick-slayer"]').click();
  await page.locator('#select-confirm-1').click();await page.locator('#select-confirm-2').click();

  await page.waitForFunction(()=>[...document.querySelectorAll('#arena-roster button img')].length===8&&[...document.querySelectorAll('#arena-roster button img')].every(i=>i.complete&&i.naturalWidth));
  for(const [width,height] of [[1920,1080],[1440,1000],[1280,720],[1024,768]]){
   await page.setViewportSize({width,height});
   const cards=await page.evaluate(()=>[...document.querySelectorAll('#arena-roster button')].filter(e=>e.querySelector('img')).map(e=>{
    const a=e.getBoundingClientRect(),i=e.querySelector('img'),b=i.getBoundingClientRect(),t=e.querySelector('span'),c=t.getBoundingClientRect();
    return {name:t.textContent,w:a.width,h:a.height,iw:b.width,ih:b.height,tw:c.width,th:c.height,scroll:t.scrollHeight,client:t.clientHeight,fit:getComputedStyle(i).objectFit};
   }));
   assert.equal(cards.length,8);
   for(const c of cards){for(const k of ['w','h','iw','ih','tw','th'])assert(Math.abs(c[k]-cards[0][k])<1.1,k+' differs for '+c.name);assert(Math.abs(c.iw/c.ih-16/9)<.02);assert.equal(c.fit,'cover');assert(c.scroll<=c.client+1,c.name+' title clipped');}
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   console.log('PASS arena cards',width,height,JSON.stringify(cards[0]));
   if(width===1440)await save('arena-selection-all-eight');
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('#arena-roster [data-arena="marineford"]').click();await page.locator('#arena-confirm').click();
  await page.waitForFunction(()=>window.previewDiagnostics().mode==='vs');await page.locator('#vs-skip').click();
  await page.waitForFunction(()=>window.previewDiagnostics().combat?.matchState==='FIGHTING',null,{timeout:15000});
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'TRAINING TOOLS',exact:true}).click();
  await page.locator('#training-dummy').selectOption('manual');
  await page.locator('#canvas').focus();
  for(const transformed of [false,true]){
   if(transformed){
    await page.locator('#unlimited-energy').check();await page.locator('#canvas').focus();await page.keyboard.press('t');
    await page.waitForFunction(()=>{const p=window.previewDiagnostics().combat.players[0];return p.form==='amaru'&&!p.ability.cast&&!p.attack;},null,{timeout:7000});
   }
   await page.keyboard.down('ArrowLeft');await page.waitForFunction(()=>{const p=window.previewDiagnostics().combat.players;return p[1].x-p[0].x<=230;},null,{timeout:5000});await page.keyboard.up('ArrowLeft');
   await page.waitForFunction(()=>Math.abs(window.previewDiagnostics().combat.players[1].vx)<1);
   await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.special.ready,null,{timeout:8000});
   await page.keyboard.press('r');
   await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.targeting?.elapsed>=.05);
   const start=(await state()).combat.players[0].ability.targeting;
   await page.keyboard.down('ArrowRight');
   await page.waitForFunction(()=>{const t=window.previewDiagnostics().combat.players[0].ability.targeting;return t&&!t.locked&&t.elapsed>=.35;});
   const tracking=(await state()).combat.players[0].ability.targeting;assert.notEqual(tracking.x,start.x);
   await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.targeting?.locked);
   const lock=(await state()).combat.players[0].ability.targeting;assert(Math.abs(lock.lockedAt-.7)<1e-6);
   await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.targeting?.elapsed>=.8);
   assert.equal((await state()).combat.players[0].ability.targeting.x,lock.x);
   await page.keyboard.up('ArrowRight');
   await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.heavyPhase==='active');
   const active=(await state()).combat.players[0].ability.targeting;assert.equal(active.x,lock.x);assert(active.elapsed>=1-1e-6&&active.elapsed<1.25);
   await page.waitForFunction(()=>!window.previewDiagnostics().combat.players[0].attack);
   assert.equal((await state()).combat.players[0].ability.targeting,null);
   console.log('PASS real browser El Thor',transformed?'Amaru':'normal','tracking',start.x,tracking.x,'locked',lock.x,'at',lock.lockedAt,'strike',active.elapsed);
  }
  const fps=await page.evaluate(()=>new Promise(resolve=>{let first,frames=0;function frame(t){first??=t;frames++;if(t-first>=2000)resolve((frames-1)*1000/(t-first));else requestAnimationFrame(frame);}requestAnimationFrame(frame);}));
  console.log('Browser FPS (2-second sample)',fps.toFixed(1));assert.deepEqual(errors,[]);
  console.log('PASS polish browser; no browser console errors');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
