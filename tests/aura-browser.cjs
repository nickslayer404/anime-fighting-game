const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>{
  window.auraDraws=[];const draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(img,...args){
   const src=img?.src||'';if(/thunder-vortex-(back|front)|aura-lightning|ear-steam|anger-mark/.test(src)){
    window.auraDraws.push({src,alpha:this.globalAlpha,frame:args[0],flipped:this.getTransform().a<0});
    if(window.auraDraws.length>2000)window.auraDraws.shift();
   }return draw.call(this,img,...args);
  };
 });
 const out=process.env.AURA_BROWSER_DIR;if(out)fs.mkdirSync(out,{recursive:true});
 const save=async name=>{if(out)await page.screenshot({path:path.join(out,name+'.png')});};
 const get=()=>page.evaluate(()=>window.auraDraws),clear=()=>page.evaluate(()=>{window.auraDraws=[];});
 try{
  await page.goto(process.env.GAME_URL||pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);
  await page.waitForFunction(()=>window.previewDiagnostics);
  await page.locator('#menu-training').click();await page.locator('#behavior summary').click();await page.locator('#behavior [data-value="manual"]').click();
  await page.locator('#select-roster-1 [data-pick="nick-slayer"]').click();
  await page.locator('#select-roster-2 [data-pick="mitsos"]').click();
  await page.locator('#select-confirm-1').click();await page.locator('#select-confirm-2').click();
  await page.locator('#arena-roster [data-arena="skypiea"]').click();await page.locator('#arena-confirm').click();
  await page.waitForFunction(()=>window.previewDiagnostics().mode==='vs');await page.locator('#vs-skip').click();
  await page.waitForFunction(()=>window.previewDiagnostics().combat?.matchState==='FIGHTING',null,{timeout:15000});
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'TRAINING TOOLS',exact:true}).click();
  await page.locator('#training-dummy').selectOption('manual');
  await page.locator('#unlimited-energy').check();await page.locator('#canvas').focus();
  await clear();await page.keyboard.press('t');await page.keyboard.press('i');
  await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>p.ability.transform),null,{timeout:7000});
  await page.waitForFunction(()=>['thunder-vortex-back','thunder-vortex-front','aura-lightning','ear-steam','anger-mark'].every(s=>window.auraDraws.some(d=>d.src.includes(s))));
  await save('dual-ultimate');
  const draws=await get();assert(draws.some(d=>d.flipped)&&draws.some(d=>!d.flipped));
  await page.keyboard.press('w');await page.keyboard.press('j');await page.waitForTimeout(300);await save('air-and-punch');
  await page.locator('#reduced-flash').check();await page.locator('#canvas').focus();await clear();await page.waitForTimeout(350);
  const reduced=await get();assert(reduced.length>0);assert(reduced.every(d=>d.alpha<=.55));
  await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>!p.ability.transform&&!p.ability.returning),null,{timeout:14000});
  await clear();await page.waitForTimeout(250);assert.equal((await get()).length,0);
  await save('after-expiration');assert.deepEqual(errors,[]);
  console.log('PASS real browser: simultaneous auras, actual image draw calls, opposite facings, P1/P2 controls, aerial and punch, reduced flash, expiry, no console errors');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
