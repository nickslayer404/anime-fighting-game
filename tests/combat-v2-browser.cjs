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
  page.on('console',m=>{if(m.type()==='error'&&reports++<8)console.log('Page error',m.text().slice(0,350))});
  page.on('response',r=>{if(r.status()>=400&&reports++<8)console.log('Missing',r.url())});
  await page.goto(process.env.GAME_URL||pathToFileURL(path.resolve('dist/index.html')).href);
  await page.waitForFunction(()=>typeof window.previewDiagnostics==='function',null,{timeout:60000}).catch(async e=>{
    console.log('Load status',await page.locator('#load-status').textContent());throw e;
  });
  const click=selector=>page.locator(selector).click();
  await click('#menu-versus');
  for(const [a,b] of [['luffy','enel'],['nick-slayer','mitsos']]){
   if(a!=='luffy')await click('#return-selection');
   await click('#select-roster-1 [data-pick="'+a+'"]');
   await click('#select-roster-2 [data-pick="'+b+'"]');
   await click('#select-local');
   await click('#select-confirm-1');await click('#select-confirm-2');
   await click('#select-start');await click('#arena-roster [data-arena=onigashima]');
   await click('#arena-confirm');await click('#vs-skip');
   await page.waitForFunction(()=>window.previewDiagnostics().combat?.matchState==='FIGHTING');
   const keys=page.keyboard;
   await keys.press('e');await keys.press('o');
   await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>p.attack==='powerStrike'),null,{timeout:2000});
   await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>!p.attack));
   await keys.down('s');await keys.down('h');
   await page.waitForFunction(()=>{const p=window.previewDiagnostics().combat.players[0];return p.guarding&&p.crouching});
   await keys.up('h');await keys.up('s');
   await keys.press('r');await keys.press('u');
   await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>p.specialCooldown>0));
   console.log(a,b,'Power Strike, crouch block and Special passed');
  }
  await page.evaluate(async()=>{
    const names=['Luffy','Enel','Nick','Mitsos','Gear-Second','Amaru'];
    for(const n of names)for(const m of ['powerStrike','uppercut','sweep','crouchBlock','guardBreak','knockdown','getUp']){
      const img=new Image();img.src='assets/combat-v2/'+n+'-'+m+'.webp';await img.decode();
      if(img.naturalWidth!==1536||img.naturalHeight!==1280)throw Error(img.src);
    }
  });
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
