const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[],requests={};
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 page.on('request',r=>{if(r.url().includes('/sfx/ultimate/'))requests[r.url()]=(requests[r.url()]||0)+1;});
 try{
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/anime-fighting-game/');
  await page.waitForFunction(()=>window.previewDiagnostics);
  await page.evaluate(()=>{
   window.__voiceTest={accepted:[],starts:[],finishes:[]};
   const log=window.__voiceTest,sourceStart=AudioBufferSourceNode.prototype.start,attempt=AbilityController.prototype.attempt,advance=CombatArena.prototype.advance,finish=GameAudio.prototype.finishUltimate;
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer?.duration>1&&this.buffer.duration<5)log.starts.push({duration:this.buffer.duration,at:args[0],now:this.context.currentTime,loop:this.loop,rate:this.playbackRate.value});
    return sourceStart.apply(this,args);
   };
   AbilityController.prototype.attempt=function(time,arena,opponent){
    const ultimate=this.pending==='ultimate',before=log.starts.length,t=performance.now();
    const okay=attempt.call(this,time,arena,opponent);
    if(ultimate)log.accepted.push({okay,character:this.owner.body.character.id,player:this.owner.index,time,starts:log.starts.length-before,ms:performance.now()-t});
    return okay;
   };
   GameAudio.prototype.finishUltimate=function(voice,interrupted){
    const t=this.ctx.currentTime;
    const value=finish.call(this,voice,interrupted);
    log.finishes.push({character:voice.character,interrupted,duration:voice.duration,elapsed:t-voice.started,remaining:this.ultimateVoices.size,duck:this.duckTarget,restore:this.duckRestoreAt-t});
    return value;
   };
   CombatArena.prototype.advance=function(...args){log.arena=this;return advance.apply(this,args)};
  });
  const a=()=>page.evaluate(()=>previewDiagnostics().audio.ultimate);
  const wait=fn=>page.waitForFunction(fn,null,{timeout:20000});
  const match=async(p1,p2,training)=>{
   await page.locator('#main-menu-home').click();
    if(training){await page.locator('#menu-training').click();await page.locator('#behavior summary').click();await page.locator('#behavior [data-value="manual"]').click();}else{await page.locator('#menu-versus').click();await page.locator('#menu-local').click();}
    await page.locator('#select-roster-1 [data-pick="'+p1+'"]').click();await page.locator('#select-roster-2 [data-pick="'+p2+'"]').click();

   await page.locator('#select-confirm-1').click();await page.locator('#select-confirm-2').click();
   await page.locator('#arena-roster [data-arena="skypiea"]').click();await page.locator('#arena-confirm').click();
   await wait(()=>previewDiagnostics().mode==='vs');await page.locator('#vs-skip').click();
   await wait(()=>previewDiagnostics().combat?.matchState==='FIGHTING'&&previewDiagnostics().audio.ultimate.ready===4);
   if(training){await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'TRAINING TOOLS',exact:true}).click();}
   if(training)await page.locator('#training-dummy').selectOption('manual');
   await page.locator('#canvas').focus();
  };
  await page.locator('#menu-versus').click();await page.locator('#menu-local').click();
  await match('luffy','enel',true);
  await page.keyboard.press('t');await wait(()=>__voiceTest.accepted.some(x=>!x.okay));assert.equal((await a()).plays,0);
  await page.locator('#unlimited-energy').check();await page.locator('#canvas').focus();
  await page.evaluate(()=>{const a=__voiceTest.arena;for(const p of a.fighters){a.input(p.index,'ultimate',true);a.input(p.index,'ultimate',false)}});
  await wait(()=>previewDiagnostics().audio.ultimate.active.length===2);
  let s=await a();assert.equal(s.duckTarget,.6);assert.deepEqual(s.active.map(x=>x.character),['luffy','enel']);assert.equal(s.active[0].time,s.active[1].time);
  await page.locator('#global-mute').click();await page.locator('#quick-sfx-mute').click();assert(await page.evaluate(()=>previewDiagnostics().audio.sfx===0));assert.equal((await a()).plays,2);
  await page.locator('#quick-sfx-mute').click();assert(!(await page.evaluate(()=>previewDiagnostics().audio.sfx===0)));await page.locator('#global-mute').click();
  await wait(()=>previewDiagnostics().audio.ultimate.ended===2);s=await a();assert.equal(s.duckTarget,1);
  await page.locator('#return-selection').click();
  await match('nick-slayer','mitsos',true);
  await page.locator('#unlimited-energy').check();await page.locator('#canvas').focus();
  await page.keyboard.press('t');await page.keyboard.press('i');
  await wait(()=>previewDiagnostics().audio.ultimate.active.length===2);
  assert.deepEqual((await a()).active.map(x=>x.character),['nick-slayer','mitsos']);
  await wait(()=>previewDiagnostics().audio.ultimate.ended===4);
  // A real CPU controller with full gauge in a normal training session.
  await page.locator('#return-selection').click();await match('nick-slayer','nick-slayer',true);
  await page.locator('#unlimited-energy').check();await page.locator('#training-dummy').selectOption('cpu');
  await page.evaluate(()=>{const a=__voiceTest.arena;const cpu=a.inputDriver.controllers[1];cpu.rng=()=>.5; a.fighters[0].body.x=a.world.minX+80;a.fighters[1].body.x=a.world.maxX-80;});
  await wait(()=>previewDiagnostics().audio.ultimate.last?.player===1&&previewDiagnostics().audio.ultimate.plays>=5);
  await page.locator('#canvas').focus();await page.keyboard.press('t');
  await wait(()=>previewDiagnostics().audio.ultimate.plays>=6);
  assert.equal((await a()).last.character,'nick-slayer');
  await page.locator('#return-selection').click();assert.equal((await a()).active.length,0);assert.equal((await a()).duckTarget,1);
  await match('mitsos','mitsos',false);
  await page.evaluate(()=>{const a=__voiceTest.arena;a.fighters[0].ability.energy=100});
  await page.keyboard.press('t');await wait(()=>previewDiagnostics().audio.ultimate.active.length===1);
  await page.evaluate(()=>{const a=__voiceTest.arena;a.fighters[1].hp=0;a.endRound()});
  await wait(()=>previewDiagnostics().combat.matchState==='KO'&&previewDiagnostics().audio.ultimate.active.length===0);
  await wait(()=>previewDiagnostics().combat.matchState==='RESULTS');await page.locator('#round-restart').click();
  assert.equal((await a()).active.length,0);await wait(()=>previewDiagnostics().combat.matchState==='FIGHTING');
  await page.evaluate(()=>{__voiceTest.arena.fighters[0].ability.energy=100});await page.locator('#canvas').focus();await page.keyboard.press('t');
  await wait(()=>previewDiagnostics().audio.ultimate.active.length===1);await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'CHARACTER SELECT',exact:true}).click();assert.equal((await a()).active.length,0);
  const logs=await page.evaluate(()=>({accepted:__voiceTest.accepted,starts:__voiceTest.starts,finishes:__voiceTest.finishes}));
  for(const x of logs.accepted){assert.equal(x.starts,x.okay?1:0,JSON.stringify(x));assert(x.ms<100,JSON.stringify(x))}
  for(const x of logs.finishes){if(!x.interrupted)assert(Math.abs(x.elapsed-x.duration)<.25,JSON.stringify(x));assert.equal(x.duck,x.remaining?.6:1);if(!x.remaining)assert(Math.abs(x.restore-.25)<.03,JSON.stringify(x));}
  assert.equal(new Set(logs.finishes.filter(x=>!x.interrupted).map(x=>x.character)).size,4);
  for(const x of logs.starts){assert.equal(x.loop,false);assert.equal(x.rate,1);assert(Math.abs(x.at-x.now)<.03,JSON.stringify(x))}
  assert.equal(Object.keys(requests).length,4);assert(Object.values(requests).every(n=>n===1),JSON.stringify(requests));
  assert.deepEqual(errors,[]);
  console.log('PASS real Chromium: all 4 decoded voices, accepted fixed-tick starts/denials, CPU, simultaneous/mirror, natural completion, mute, duck/restore, KO, rematch, navigation, exactly four cached requests. Timing:',JSON.stringify(logs));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
