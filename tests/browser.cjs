// Optional real-browser integration suite. Run after installing Playwright/Chromium.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(process.env.GAME_URL||pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);
  await page.waitForFunction(()=>window.previewDiagnostics);
  const state=()=>page.evaluate(()=>window.previewDiagnostics());
  const ready=()=>page.waitForFunction(()=>window.previewDiagnostics().combat.matchState==='FIGHTING',null,{timeout:15000});
  assert.equal((await state()).mode,'menu');
  assert.equal(await page.title(),'GRAND AWAKENING');
  for(const size of [{width:1440,height:1000},{width:1920,height:1080},{width:2560,height:1440},{width:1280,height:720},{width:768,height:600},{width:390,height:844},{width:320,height:568}]){
    await page.setViewportSize(size);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'menu overflow');
    const logo=await page.locator('.menu-brand img').boundingBox(), nav=await page.locator('#menu-options').boundingBox();
    assert(logo.x>=0&&logo.x+logo.width<=size.width+1,'logo clipped');
    assert(Math.abs(logo.width/logo.height-1536/1024)<.03,'logo aspect ratio');
    assert(Math.abs(logo.x+logo.width/2-nav.x-nav.width/2)<1,'logo/menu centers differ');
    assert(logo.y+logo.height<=nav.y,'logo overlaps buttons');
    if(size.width>=1280){assert(logo.width<=size.width*.42 && logo.width>=size.width*.24);assert(nav.y+nav.height<=size.height);await page.locator('.voyage img').evaluate(img=>img.decode());assert(await page.locator('.menu-brand img').evaluate(img=>img.naturalWidth===1536));}
    assert(await page.locator('#menu-credits').isVisible());
    if(process.env.FRAME_CHECK_DIR)await page.screenshot({path:path.join(process.env.FRAME_CHECK_DIR,'grand-awakening-'+size.width+'.png'),fullPage:true});
  }
  await page.waitForFunction(()=>document.querySelector('.voyage img').style.left);
  await page.setViewportSize({width:1440,height:1000});
  await page.keyboard.press('Enter');assert.equal((await state()).selection.mode,'cpu');await page.keyboard.press('Escape');
  await page.locator('#menu-training').click();assert.equal((await state()).selection.mode,'training');await page.keyboard.press('Escape');
  await page.locator('#menu-settings').click();await page.locator('#menu-motion').check();assert((await state()).reducedMotion);await page.locator('#menu-motion').uncheck();
  await page.keyboard.press('Escape');await page.locator('#menu-credits').click();await page.locator('#menu-lab').click();assert.equal((await state()).mode,'testing');await page.keyboard.press('Escape');
  await page.locator('#menu-credits').click();assert(await page.locator('#menu-credits-panel').isVisible());await page.keyboard.press('Escape');
  await page.locator('#menu-versus').click();
  assert(await page.locator('#menu-online').isVisible());
  await page.keyboard.press('Escape');
  assert(await page.locator('#menu-versus').isVisible());
  await page.locator('#menu-versus').click();
  await page.locator('#menu-local').click();assert.equal((await state()).selection.mode,'local');
  assert.equal((await state()).mode,'selection');assert(await page.locator('#character-select').isVisible());
  for(const size of [{width:1440,height:1000},{width:390,height:844}]){
    await page.setViewportSize(size);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'selection layout overflows viewport');
    assert(await page.locator('#select-preview-1').isVisible());assert(await page.locator('#select-preview-2').isVisible());
  }
  await page.setViewportSize({width:1440,height:1000});
  if(process.env.FRAME_CHECK_DIR)await page.screenshot({path:path.join(process.env.FRAME_CHECK_DIR,'v08-selection.png'),fullPage:true});
  await page.keyboard.press('w');assert.equal((await state()).selection.players[0].form,null);assert.equal(await page.locator('#select-form-1').count(),0);
  await page.keyboard.press('f');await page.keyboard.press('g');assert(!(await state()).selection.players[0].confirmed);
  const pick=async (i,id)=>page.locator('#select-roster-'+i+' [data-pick="'+id+'"]').click();
  async function match(a,b,training=false,stage='onigashima'){
    await page.locator('#main-menu-home').click();
    if(training){await page.locator('#menu-training').click();await page.locator('#behavior summary').click();await page.locator('#behavior [data-value="manual"]').click();}else{await page.locator('#menu-versus').click();await page.locator('#menu-local').click();}
    await pick(1,a);await pick(2,b);
    await page.locator('#select-confirm-1').click();await page.locator('#select-confirm-2').click();
    assert.equal((await state()).mode,'arena');assert(await page.locator('#arena-preview').isVisible());
    const confirmButton=page.locator('.arena-feature #arena-confirm');
    assert.equal(await confirmButton.innerText(),'CONFIRM ARENA');
    const photo=await page.locator('#arena-preview').boundingBox(),confirmRect=await confirmButton.boundingBox();
    assert(confirmRect.y>=photo.y+photo.height && Math.abs(confirmRect.x+confirmRect.width/2-photo.x-photo.width/2)<1);
    await page.locator('#arena-roster [data-arena='+stage+']').click();await page.locator('#arena-confirm').click();await page.waitForFunction(()=>window.previewDiagnostics().mode==='vs');
    await page.locator('#vs-skip').click();assert.equal((await state()).mode,'combat');assert.deepEqual((await state()).match,[a,b]);assert.equal((await state()).combat.matchState,'INTRO');await ready();
    if(training){await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'TRAINING TOOLS',exact:true}).click();}
  }
  await match('luffy','luffy',true);
  await page.waitForFunction(()=>window.previewDiagnostics().audio.roundCall?.ready,null,{timeout:5000});
  assert(await page.evaluate(async()=> {
    const faces=await document.fonts.load('90px GrandBrush','ROUND 123 FIGHT! VICTORY');
    return faces.length>0&&faces.every(face=>face.status==='loaded');
  }),'Grand Brush must decode in the browser');
  assert((await state()).combat.training);assert.equal(await page.locator('#health-name-2').textContent(),'Luffy');
  await page.locator('#return-selection').click();await match('enel','enel');assert.equal(await page.locator('#health-name-1').textContent(),'Enel');
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'RESTART',exact:true}).click();assert.deepEqual((await state()).match,['enel','enel']);
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'CHARACTER SELECT',exact:true}).click();await match('enel','luffy');
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'CHARACTER SELECT',exact:true}).click();await match('luffy','enel');
  assert(await page.locator('#combat-hud').isVisible());
  assert.equal((await state()).cameraZoom,1);
  const hudBefore=await page.locator('#combat-hud').boundingBox();
  await page.locator('#camera-zoom').evaluate(el=>{el.value='.90';el.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForFunction(()=>window.previewDiagnostics().camera?.zoom<=.90001);
  const hudAfter=await page.locator('#combat-hud').boundingBox();
  assert.equal(hudBefore.width,hudAfter.width);assert.equal(hudBefore.height,hudAfter.height);
  await page.locator('#camera-zoom').evaluate(el=>{el.value='1';el.dispatchEvent(new Event('input',{bubbles:true}));});
  assert(!await page.locator('#combat-card').isVisible());
  assert(!await page.locator('#combat-options').isVisible());
  await page.keyboard.press('m');
  assert((await state()).paused);
  assert.equal(await page.locator('#battle-overlay .move-row').count(),14);
  const frozen=(await state()).combat.time;
  await page.keyboard.press('ArrowRight');
  await page.locator('#battle-overlay .move-row').nth(5).click();
  assert.match(await page.locator('#battle-overlay h3').textContent(),/El Thor/);
  assert.equal((await state()).combat.time,frozen);
  await page.keyboard.press('Escape');
  assert(!(await state()).paused);
  await page.locator('#canvas').focus();
  await page.keyboard.down('d');await page.keyboard.down('ArrowLeft');await page.waitForTimeout(800);await page.keyboard.up('d');await page.keyboard.up('ArrowLeft');await page.waitForTimeout(80);
  await page.keyboard.press('f');
  await page.waitForFunction(()=>window.previewDiagnostics().combat.players[1].hp<5000);
  assert.equal((await state()).combat.players[1].hp,4936);
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'CHARACTER SELECT',exact:true}).click();await match('luffy','enel',true);
  await page.locator('#combat-debug').check();assert((await state()).combatDebug);
  await page.locator('#unlimited-health').check();assert((await state()).combat.training);await ready();
  assert.equal(await page.locator('#hp-text-1').textContent(),'5000 / 5000');
  await page.locator('#unlimited-energy').check();assert((await state()).combat.unlimitedEnergy);
  assert.equal(await page.locator('#energy-text-1').textContent(),'ULTIMATE 100%');
  await page.locator('#preview-ultimate-1').click();
  await page.keyboard.press('i');
  await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>p.ability.transform));
  assert.deepEqual((await state()).combat.players.map(p=>p.form),['gear-second','amaru']);
  assert.match(await page.locator('#energy-text-1').textContent(),/AWAKENING/);assert.match(await page.locator('#energy-text-2').textContent(),/AWAKENING/);
  await page.locator('#reduced-motion').check();await page.locator('#reduced-flash').check();await page.locator('#cinematic-toggle').uncheck();
  assert((await state()).reducedMotion&&(await state()).reducedFlash&&!(await state()).cinematic);
  await page.locator('#preview-special-1').click();await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].attack==='special');
  assert.equal((await state()).combat.players[0].form,'gear-second');
  await page.locator('#reset').click();assert((await state()).combat.players.every(p=>!p.ability.transform&&p.form===null&&p.ability.energy===100));
  await page.locator('#open-form-lab').click();assert.equal((await state()).mode,'testing');assert.equal((await state()).form,'gear-second');
  for(const [id,n] of Object.entries({light:6,heavy:6,airLight:6,airHeavy:6,block:4,special:10,hit:4,activation:7,victory:6,defeat:6,return:8})){
    await page.locator('[data-animation="'+id+'"]').click();assert.equal((await state()).counts[id],n);
    await page.locator('#frame-slider').evaluate((el,n)=>{el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}));},n);
    assert.equal((await state()).frame,n-1);
  }
  await page.locator('[data-character="enel"]').click();assert.equal((await state()).form,'amaru');
  for(const [id,n] of Object.entries({activation:8,victory:6,defeat:6,return:8})){
    await page.locator('[data-animation="'+id+'"]').click();assert.equal((await state()).counts[id],n);
    await page.locator('#frame-slider').evaluate((el,n)=>{el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}));},n);
    assert.equal((await state()).frame,n-1);
  }
  await page.locator('#lab-form').selectOption('');assert.equal((await state()).form,null);
  await page.locator('[data-character="luffy"]').click();await page.locator('#mode-combat').click();assert((await state()).combat.unlimitedEnergy);
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'TRAINING TOOLS',exact:true}).click();
  await page.locator('#unlimited-health').uncheck();assert(!(await state()).combat.unlimitedEnergy);
  await page.locator('#mode-movement').click();
  assert.equal((await state()).mode,'movement');
  assert.equal((await state()).duel.players.length,2);
  assert(await page.locator('#movement-card').isVisible());
  await page.locator('#canvas').focus();
  await page.keyboard.down('d');await page.keyboard.down('ArrowLeft');await page.waitForTimeout(140);await page.keyboard.up('d');await page.keyboard.up('ArrowLeft');
  assert((await state()).duel.players[0].x>384);assert((await state()).duel.players[1].x<816);
  await page.locator('#physics-debug').check();assert((await state()).physicsDebug);
  await page.locator('#mode-training').click();
  assert.equal((await state()).character,'luffy');
  await page.locator('#mode-testing').click();
  await page.locator('[data-animation="special"]').click();
  await page.locator('#frame-slider').evaluate(el=>{el.value='5';el.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal((await state()).frame,4);assert((await state()).paused);
  await page.locator('#frame-next').click();assert.equal((await state()).frame,5);
  await page.locator('#boundary-toggle').check();assert((await state()).debug);
  await page.locator('#loop-toggle').uncheck();assert.equal((await state()).loop,false);
  await page.locator('#speed').evaluate(el=>{el.value='2';el.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal((await state()).rate,2);
  await page.locator('#pause').click();await page.waitForFunction(()=>window.previewDiagnostics().finished);
  assert((await state()).paused);
  await page.locator('[data-character="enel"]').click();assert.equal((await state()).character,'enel');
  await page.locator('#mode-training').click();assert.equal((await state()).mode,'training');
  await page.locator('#canvas').focus();await page.keyboard.down('d');await page.waitForTimeout(150);assert((await state()).x>480);await page.keyboard.up('d');
  for(const size of [{width:1440,height:1000},{width:390,height:844}]){
    await page.setViewportSize(size);await page.locator('#mode-combat').click();await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'TRAINING TOOLS',exact:true}).click();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'combat layout overflows viewport');await page.locator('#mode-testing').click();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'layout overflows viewport');
    assert(await page.locator('#lab-controls').isVisible());
    await page.locator('#mode-training').click();
  }
  // Actual browser controls for new modes and CPU indicators (optional on hosts with Chromium).
  await page.locator('#return-selection').click();
  await page.locator('#main-menu-home').click();await page.locator('#menu-play').click();await pick(1,'luffy');await pick(2,'enel');
  await page.locator('#select-difficulty').selectOption('hard');
  await page.locator('#select-confirm-1').click();await page.locator('#select-confirm-2').click();
  await page.locator('#arena-roster [data-arena=marineford]').click();await page.locator('#arena-confirm').click();await page.waitForFunction(()=>window.previewDiagnostics().mode==='vs');await page.locator('#vs-skip').click();
  assert.equal((await state()).matchDifficulty,'hard');assert.deepEqual((await state()).controllers.types,['human','cpu']);assert(await page.locator('#hud-controller-2').isVisible());
  await page.waitForFunction(()=>Object.keys(window.previewDiagnostics().controllers.players[1].stats).length>0);
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'MAIN MENU',exact:true}).click();await page.locator('#menu-training').click();await page.locator('#select-spectate').click();await page.locator('#select-difficulty-1').selectOption('easy');await page.locator('#select-difficulty').selectOption('expert');
  await page.locator('#select-confirm-1').click();await page.locator('#select-confirm-2').click();await page.locator('#arena-confirm').click();await page.waitForFunction(()=>window.previewDiagnostics().mode==='vs');await page.locator('#vs-skip').click();
  assert.equal((await state()).controllers.firstLevel,'easy');assert.equal((await state()).controllers.difficulty,'expert');assert.deepEqual((await state()).controllers.types,['cpu','cpu']);await page.waitForFunction(()=>window.previewDiagnostics().controllers.players.every(p=>Object.keys(p.stats).length));
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'MAIN MENU',exact:true}).click();await page.locator('#menu-training').click();await page.locator('#behavior summary').click();await page.locator('#behavior [data-value="movement"]').click();
  await page.locator('#select-confirm-1').click();await page.locator('#select-confirm-2').click();await page.locator('#arena-confirm').click();await page.waitForFunction(()=>window.previewDiagnostics().mode==='vs');await page.locator('#vs-skip').click();
  assert.deepEqual((await state()).controllers.types,['human','movement']);
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'TRAINING TOOLS',exact:true}).click();
  await page.locator('#training-dummy').selectOption('block');await page.waitForFunction(()=>window.previewDiagnostics().combat.players[1].guarding);await page.locator('#training-dummy').selectOption('manual');
  assert.deepEqual((await state()).controllers.types,['human','human']);
  // The new champion is exercised in the same actual browser flow.
  await page.locator('#return-selection').click();await match('nick-slayer','enel',true);
  assert.equal(await page.locator('#special-name-1').textContent(),'Monster Toss');
  await page.locator('#unlimited-energy').check();await page.locator('#canvas').focus();
  await page.keyboard.press('t');await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.transform);
  assert.equal((await state()).combat.players[0].form,null);
  await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.special.ready,null,{timeout:8000});
  await page.keyboard.press('r');
  await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.heavyPhase==='preparation');
  if(process.env.FRAME_CHECK_DIR)await page.screenshot({path:path.join(process.env.FRAME_CHECK_DIR,'nick-monster-charge.png')});
  await page.waitForFunction(()=>window.previewDiagnostics().combat.projectiles.length>0);
  await page.locator('#reset').click();assert.equal((await state()).combat.projectiles.length,0);
  await page.locator('#mode-testing').click();await page.locator('[data-character="nick-slayer"]').click();
  assert.equal(Object.values((await state()).counts).reduce((a,b)=>a+b),124);
  for(const [id,n] of Object.entries((await state()).counts)){
    await page.locator('[data-animation="'+id+'"]').click();
    await page.locator('#frame-slider').evaluate((el,n)=>{el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}));},n);
    assert.equal((await state()).frame,n-1);
  }
  console.log('PASS real browser Nick Slayer roster, activation, projectile and all animation timelines');
  // V2 production validation: real keyboard input, live animation frames, camera and rAF.
  for(const id of ['luffy','enel','nick-slayer','mitsos']){
    await page.locator('#return-selection').click();await match(id,id,true,'dressrosa');
    assert.equal((await state()).stage,'dressrosa');
    await page.locator('#training-dummy').selectOption('manual');
    await page.locator('#unlimited-energy').check();
    await page.locator('#canvas').focus();
    for(const transformed of [false,true]){
      if(transformed){
        await page.keyboard.press('t');await page.keyboard.press('i');
        await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>p.ability.transform));
      }
      for(const [key,attack] of [['f','light'],['g','heavy'],['r','special'],['h',null]]){
        await page.waitForFunction(()=>{const p=window.previewDiagnostics().combat.players[0];return !p.attack&&!p.ability.cast&&p.cooldown<.001;},null,{timeout:5000});
        if(attack==='special')await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.special.ready,null,{timeout:8000});
        const before=(await state()).combat.players[0].x;
        console.log('V2 moving test',id,transformed,key,'start',before);
        // Establish direction before pressing attack, then compare displacement
        // while the requested attack/guard state is actually active.
        try{
          await page.keyboard.down('a');
          await page.waitForFunction(x=>window.previewDiagnostics().combat.players[0].x<x-.5,before,{timeout:3000});
          const moving=(await state()).combat.players[0].x;
          await page.keyboard.down(key);
          await page.waitForFunction(({moving,attack})=>{
            const p=window.previewDiagnostics().combat.players[0];
            return p.x<moving-.1&&(attack?p.attack===attack:p.guarding);
          },{moving,attack},{timeout:5000});
        }catch(e){console.error('V2 failed state',JSON.stringify((await state()).combat.players[0]));throw e;}
        finally{await page.keyboard.up(key);await page.keyboard.up('a');}
        if(['nick-slayer','mitsos'].includes(id)&&attack==='special'){
          await page.waitForFunction(()=>{
            const g=window.previewDiagnostics().combat,p=g.players[0];
            const index=p.id==='mitsos'?5:8;return g.projectiles.some(x=>x.owner===0)&&p.logicFrame===index&&p.frame===index;
          },null,{timeout:5000});
        }
        await page.waitForFunction(()=>!window.previewDiagnostics().combat.players[0].attack,null,{timeout:5000});
        // Move back to the original spawn target, avoiding cumulative wall drift.
        await page.keyboard.down('d');
        await page.waitForFunction(x=>window.previewDiagnostics().combat.players[0].x>=x,before,{timeout:5000});
        await page.keyboard.up('d');
        await page.waitForFunction(()=>Math.abs(window.previewDiagnostics().combat.players[0].vx)<1,null,{timeout:3000});
      }
    }
    await page.keyboard.down('a');await page.keyboard.down('ArrowRight');await page.waitForTimeout(1450);
    await page.keyboard.up('a');await page.keyboard.up('ArrowRight');
    const d=await state(),p=d.camera;assert(d.combat.players.every(f=>f.x*p.scale+p.offsetX>=-1&&f.x*p.scale+p.offsetX<=961));
    const metrics=await page.evaluate(async()=>{
      const c=document.querySelector('#canvas'),ctx=c.getContext('2d'),samples=[];
      let previous=performance.now();
      await new Promise(resolve=>{function tick(now){samples.push(now-previous);previous=now;if(samples.length<90)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});
      const rgba=ctx.getImageData(0,0,c.width,c.height).data;
      const opaque=rgba.every((x,i)=>i%4!==3||x===255);
      samples.sort((a,b)=>a-b);return {medianMs:samples[45],p95Ms:samples[85],opaque};
    });
    assert(metrics.opaque,'blank/transparent stage pixels');assert(metrics.medianMs<100,'major browser frame slowdown');
    console.log('PASS V2 browser',id,'normal/transformed moving attacks, block, ultimate and Dressrosa camera',JSON.stringify(metrics));
    if(process.env.FRAME_CHECK_DIR)await page.screenshot({path:path.join(process.env.FRAME_CHECK_DIR,'v2-'+id+'-dressrosa.png')});
  }

  // Official arena expansion: browser navigation, native PNG dimensions, both forms, actual inputs,
  // independent stage effects, responsive roster and sustained frames.
  for(const [stage,pairs,dimensions] of [
    ['onigashima',[['luffy','enel'],['nick-slayer','mitsos']],[2800,1200]],
    ['baratie',[['enel','mitsos'],['luffy','nick-slayer']],[2800,1200]],
    ['thriller_bark',[['mitsos','nick-slayer'],['enel','luffy']],[2800,1200]]
  ]){
    for(const pair of pairs){
      await page.locator('#return-selection').click();await match(pair[0],pair[1],true,stage);
      assert.equal((await state()).stage,stage);
      await page.locator('#reduced-motion').uncheck();
      await page.locator('#training-dummy').selectOption('manual');
      await page.locator('#unlimited-energy').check();
      await page.locator('#canvas').focus();
      if(process.env.FRAME_CHECK_DIR)await page.locator('#canvas').screenshot({path:path.join(process.env.FRAME_CHECK_DIR,stage+'-'+pair.join('-')+'-normal.png')});
      await page.keyboard.press('t');await page.keyboard.press('i');
      await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>p.ability.transform));
      if(process.env.FRAME_CHECK_DIR)await page.locator('#canvas').screenshot({path:path.join(process.env.FRAME_CHECK_DIR,stage+'-'+pair.join('-')+'-ultimates.png')});
      await page.keyboard.press('w');await page.waitForFunction(()=>!window.previewDiagnostics().combat.players[0].grounded);
      await page.keyboard.press('f');await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].attack==='airLight');
      await page.keyboard.down('a');await page.keyboard.down('ArrowRight');
      await page.waitForFunction(()=>{
        const [left,right]=window.previewDiagnostics().combat.players;
        return left.box.left<=-203.99 && right.box.right>=1403.99;
      },null,{timeout:15000});
      const walls=(await state()).combat.players;
      assert.equal(walls[1].box.right-walls[0].box.left,1608);
      console.log('PASS actual combat width',stage,walls[0].box.left,walls[1].box.right);
      await page.keyboard.up('a');await page.keyboard.up('ArrowRight');
      const d=await state(),p=d.camera;assert(d.combat.players.every(f=>f.x*p.scale+p.offsetX>=-1&&f.x*p.scale+p.offsetX<=961));
      await page.locator('#reduced-flash').check();assert.equal((await state()).environment,true);
      assert.equal(await page.locator('#arena-effects,#environment-toggle,#menu-environment,.arena-keys').count(),0);await page.locator('#reduced-flash').uncheck();
      const metrics=await page.evaluate(async({stage,dimensions})=>{
        const config=window.ARENAS.find(c=>c.id===stage),image=new Image();image.src=config.background;await image.decode();
        const c=document.querySelector('#canvas'),ctx=c.getContext('2d'),samples=[];let old=performance.now();
        await new Promise(resolve=>{function tick(now){samples.push(now-old);old=now;if(samples.length<45)requestAnimationFrame(tick);else resolve();}requestAnimationFrame(tick);});
        const data=ctx.getImageData(0,0,c.width,c.height).data;samples.sort((a,b)=>a-b);
        return {size:[image.naturalWidth,image.naturalHeight],median:samples[22],opaque:data.every((v,i)=>i%4!==3||v===255)};
      },{stage,dimensions});
      assert.deepEqual(metrics.size,dimensions);assert(metrics.opaque&&metrics.median<100);
      console.log('PASS browser arena expansion',stage,pair.join(' vs '),JSON.stringify(metrics));
    }
  }
  await page.locator('#change-arena').click();assert.equal(await page.locator('#arena-roster .arena-tile').count(),9);assert.equal(await page.locator('[data-arena=wano]').count(),0);
  for(const size of [{width:1440,height:1000},{width:768,height:600},{width:390,height:844},{width:320,height:568}]){
    await page.setViewportSize(size);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'arena menu horizontal overflow');
    assert(await page.locator('[data-arena=thriller_bark]').isVisible());
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('#arena-cancel').click();
  assert((await state()).selection.players.every(p=>!p.confirmed));
  await match('mitsos','mitsos',true,'dressrosa');
  await page.locator('#training-dummy').selectOption('manual');
  assert.equal(await page.locator('#special-name-1').textContent(),'Wrench Toss');
  // Record actual render calls from the running game, not a synthetic scene.
  await page.evaluate(()=>{
    window.wrenchVisualAudit=[];const paint=MitsosVFX.prototype.paint;
    MitsosVFX.prototype.paint=function(ctx,name,frame,x,y,direction,scale,opacity,p){
      if(['mechanic-sparks','wrench-projectile','wrench-impact'].includes(name)){
        const d=window.previewDiagnostics().combat;
        window.wrenchVisualAudit.push({name,frame,x,y,direction,scale,opacity,players:d.players.map(f=>({x:f.x,y:f.y,frame:f.frame,facing:f.facing,heavyPhase:f.heavyPhase})),projectiles:d.projectiles});
      }
      return paint.apply(this,arguments);
    };
  });
  for(const player of [0,1]){
    await page.evaluate(()=>window.wrenchVisualAudit=[]);
    await page.locator('#canvas').focus();await page.keyboard.press(player?'u':'r');
    await page.waitForFunction(i=>window.previewDiagnostics().combat.players[i].logicFrame===2,player);
    if(process.env.FRAME_CHECK_DIR)await page.screenshot({path:path.join(process.env.FRAME_CHECK_DIR,'mitsos-v1-preparation-p'+(player+1)+'.png')});
    await page.waitForFunction(i=>window.previewDiagnostics().combat.projectiles.some(p=>p.owner===i&&p.age>.10),player);
    if(process.env.FRAME_CHECK_DIR)await page.screenshot({path:path.join(process.env.FRAME_CHECK_DIR,'mitsos-v1-flight-p'+(player+1)+'.png')});
    await page.waitForFunction(i=>!window.previewDiagnostics().combat.players[i].attack&&window.previewDiagnostics().combat.projectiles.length===0,player);
    await page.waitForTimeout(100);
    const calls=await page.evaluate(()=>window.wrenchVisualAudit),dir=player?-1:1;
    const projectiles=calls.filter(c=>c.name==='wrench-projectile'),sparks=calls.filter(c=>c.name==='mechanic-sparks');
    assert(projectiles.length&&sparks.length);
    assert(projectiles.every(c=>c.scale===4&&c.direction===dir));
    for(const c of projectiles){assert(sparks.some(s=>s.x===c.x&&s.y===c.y&&s.direction===dir&&s.frame===c.frame),'flight sparks not on projectile');}
    const held=sparks.filter(c=>c.players[player].heavyPhase==='preparation');
    assert(held.length&&held.every(c=>[2,3].includes(c.players[player].frame)&&(c.x-c.players[player].x)*dir<0),'sparks not on rear held wrench');
    assert(calls.some(c=>c.name==='wrench-impact'),'missing impact effect');
    console.log('PASS browser Wrench Visual V1 P'+(player+1)+' held anchor, 4x render scale (=2x previous), flight attachment and impact');
    await page.locator('#reset').click();await ready(); // same spawn points and no residual hitstun for each facing
  }

  if(process.env.FRAME_CHECK_DIR)await page.screenshot({path:path.join(process.env.FRAME_CHECK_DIR,'mitsos-normal.png')});
  await page.locator('#unlimited-energy').check();await page.locator('#canvas').focus();
  await page.keyboard.press('t');await page.keyboard.press('i');
  await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>p.form==='rage-mode'&&p.ability.transform));
  if(process.env.FRAME_CHECK_DIR)await page.screenshot({path:path.join(process.env.FRAME_CHECK_DIR,'mitsos-rage-mode.png')});
  await page.waitForFunction(()=>window.previewDiagnostics().combat.players[0].ability.special.ready,null,{timeout:8000});
  await page.keyboard.press('r');
  await page.waitForFunction(()=>{const g=window.previewDiagnostics().combat;return g.projectiles.some(p=>p.owner===0)&&g.players[0].logicFrame===5&&g.players[0].frame===5;});
  if(process.env.FRAME_CHECK_DIR)await page.screenshot({path:path.join(process.env.FRAME_CHECK_DIR,'mitsos-wrench-toss.png')});
  await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>!p.ability.transform),null,{timeout:20000});
  await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>p.form===null),null,{timeout:4000});
  await page.locator('#reset').click();assert.equal((await state()).combat.projectiles.length,0);
  await page.locator('#mode-testing').click();await page.locator('[data-character="mitsos"]').click();
  assert.equal(Object.values((await state()).counts).reduce((a,b)=>a+b),118);
  for(const form of ['', 'rage-mode']){
    await page.locator('#lab-form').selectOption(form);
    for(const [id,n] of Object.entries((await state()).counts)){
      await page.locator('[data-animation="'+id+'"]').click();
      await page.locator('#frame-slider').evaluate((el,n)=>{el.value=String(n);el.dispatchEvent(new Event('input',{bubbles:true}));},n);
      assert.equal((await state()).frame,n-1);
    }
  }
  console.log('PASS real browser Mitsos mirror, 118 normal/form frame timelines, simultaneous Rage, Wrench sync, expiry and reset');
  assert.deepEqual(errors,[]);console.log('PASS real browser: energy, special/ultimate activation, accessibility preferences, UI, viewport, keyboard, timeline and state machine');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1)});

