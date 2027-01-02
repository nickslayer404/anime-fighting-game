const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/anime-fighting-game/');
  await page.waitForFunction(()=>window.previewDiagnostics);
  const state=()=>page.evaluate(()=>window.previewDiagnostics()),a=async()=>(await state()).audio;
  const waitMenu=()=>page.waitForFunction(()=>{const a=window.previewDiagnostics().audio;return a.menu.playing&&!a.playing&&!a.menu.fading;},null,{timeout:15000});
  const waitNoBattle=()=>page.waitForFunction(()=>!window.previewDiagnostics().audio.playing);
  let themeId,themeGeneration;
  const sameTheme=async()=>{const s=await a();assert.equal(s.menu.trackId,themeId);assert.equal(s.menu.generation,themeGeneration);assert(s.menu.playing&&!s.playing);};
  const mute=async()=>{await page.mouse.move(70,80);const old=await a();assert(await page.locator('#global-mute').isVisible());await page.locator('#global-mute').click();assert(await page.locator('#master-volume-panel').isVisible());assert.equal((await a()).muted,old.muted);await page.locator('#quick-mute').click();let s=await a();assert.equal(s.muted,!old.muted);assert.equal(s.generation,old.generation);assert.equal(s.master,old.master);await page.locator('#quick-mute').click();s=await a();assert.equal(s.muted,old.muted);assert.equal(s.generation,old.generation);await page.locator('#global-mute').click();assert(!(await page.locator('#master-volume-panel').isVisible()));};
  assert.equal((await a()).music,.4);assert(!(await a()).playing);await mute();await page.locator('#global-mute').focus();await page.keyboard.press('Enter');assert(await page.locator('#master-volume-panel').isVisible());await page.locator('#quick-mute').focus();await page.keyboard.press('Space');assert((await a()).muted);await page.keyboard.press('Space');assert(!(await a()).muted);await page.keyboard.press('Escape');assert(!(await page.locator('#master-volume-panel').isVisible()));await waitMenu();themeId=(await a()).menu.trackId;themeGeneration=(await a()).menu.generation;assert(['sails','golden'].includes(themeId));
  await page.waitForFunction(()=>window.previewDiagnostics().audio.ui.ready===3);
  // The quick panel drives the real Web Audio master bus without touching the category gains.
  await page.evaluate(()=>{const apply=GameAudio.prototype.apply;GameAudio.prototype.apply=function(){apply.call(this);if(this.ctx)window.__quickBus=this;};});
  const quick=page.locator('#quick-master-volume'),panel=page.locator('#master-volume-panel'),speaker=page.locator('#global-mute');
  await speaker.click();assert.equal(await speaker.getAttribute('aria-expanded'),'true');
  await quick.fill('42');assert.equal((await a()).master,.42);assert.equal(await page.locator('#quick-master-value').innerText(),'42%');
  // AudioParam exposes the last rendered value; allow one render quantum to apply the schedule.
  const gain=()=>page.evaluate(()=>({master:window.__quickBus.masterGain.gain.value,music:window.__quickBus.musicGain.gain.value,sfx:window.__quickBus.sfxGain.gain.value}));
  const expectGain=value=>page.waitForFunction(value=>Math.abs(window.__quickBus.masterGain.gain.value-value)<.001,value,{timeout:2000});
  await expectGain(.42);const channels=await gain();
  await page.locator('#quick-mute').click();await expectGain(0);assert.equal((await a()).master,.42);
  await page.locator('#quick-mute').click();await expectGain(.42);assert.equal((await gain()).music,channels.music);assert.equal((await gain()).sfx,channels.sfx);
  await quick.focus();await page.keyboard.press('Home');assert.equal((await a()).master,0);assert.equal(await page.locator('#global-mute-icon').innerText(),'🔇');
  await page.keyboard.press('ArrowRight');assert.equal((await a()).master,.01);await page.keyboard.press('End');assert.equal((await a()).master,1);
  const box=await quick.boundingBox();await page.mouse.move(box.x+box.width*.75,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width*.25,box.y+box.height/2,{steps:5});assert((await a()).master<.4);await page.mouse.up();
  await quick.fill('100');await sameTheme();
  await page.locator('#menu-versus').click();assert(!(await panel.isVisible()));assert.equal((await state()).mode,'menu');
  await speaker.click();await quick.focus();await page.keyboard.press('Escape');assert(!(await panel.isVisible()));assert.equal((await state()).mode,'menu');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'global-mute');
  await sameTheme();

  const cue=async(kind,action,{played=true}={})=>{await page.waitForTimeout(330);const old=(await a()).ui;await action();const next=(await a()).ui;assert.equal(next.requests[kind],old.requests[kind]+1,kind+' request');if(played)assert.equal(next.plays[kind],old.plays[kind]+1,kind+' sample start');};
  await cue('navigation',()=>page.keyboard.press('ArrowDown'));await sameTheme();
  await cue('confirm',()=>page.locator('#menu-credits').click());await sameTheme();
  await cue('back',()=>page.locator('#menu-credits-back').click());await sameTheme();
  await cue('confirm',()=>page.locator('#menu-settings').click());await cue('confirm',()=>page.locator('#menu-audio').click());await sameTheme();
  await page.locator('#master-volume').fill('71');await page.locator('#music-volume').fill('37');await page.locator('#sfx-volume').fill('20');
  await page.locator('#audio-mute').check();assert((await a()).muted);assert.equal(await page.locator('#global-mute').getAttribute('aria-label'),'Master Volume, 71% (muted)');const mutedUi=(await a()).ui.plays.confirm;await page.locator('#music-volume').fill('36');assert.equal((await a()).ui.plays.confirm,mutedUi);await page.locator('#music-volume').fill('37');await page.locator('#audio-mute').uncheck();
  assert.equal((await a()).master,.71);assert.equal((await a()).music,.37);assert.equal((await a()).sfx,.2);await cue('back',()=>page.locator('#audio-close').click());await cue('back',()=>page.locator('#menu-settings-back').click());await cue('confirm',()=>page.locator('#menu-versus').click());await cue('confirm',()=>page.locator('#menu-local').click());await mute();await sameTheme();
  await cue('navigation',()=>page.keyboard.press('d'));await cue('navigation',()=>page.keyboard.press('a'));
  const currentRequests=(await a()).ui.requests.navigation;await page.locator('#select-roster-1 [data-pick=luffy]').click();assert.equal((await a()).ui.requests.navigation,currentRequests);
  await cue('confirm',()=>page.locator('#select-confirm-1').click());await cue('back',()=>page.locator('#select-cancel-1').click());await cue('confirm',()=>page.locator('#select-confirm-1').click());await cue('confirm',()=>page.locator('#select-confirm-2').click());await mute();await sameTheme();
  await cue('navigation',()=>page.keyboard.press('ArrowRight'));await cue('navigation',()=>page.keyboard.press('ArrowLeft'));await sameTheme();
  const arenaIds=['skypiea','onigashima','thousand-sunny','marineford','alabasta','dressrosa','baratie','thriller_bark'];
  let previous=null;
  const begin=async()=>{await cue('confirm',()=>page.locator('#arena-confirm').click());await page.waitForFunction(()=>window.previewDiagnostics().mode==='vs');const chosen=(await a()).trackId;assert(['a','c','d'].includes(chosen));assert.notEqual(chosen,previous);assert(!(await a()).playing);await sameTheme();
    await page.locator('#vs-skip').click();assert(!(await a()).playing);assert.equal((await a()).trackId,chosen);
    await page.waitForFunction(()=>window.previewDiagnostics().audio.playing,null,{timeout:45000});const s=await a();assert.equal((await state()).combat.matchState,'FIGHTING');assert(s.active&&s.playing&&s.loop);assert(!s.menu.playing);assert.equal(s.menu.trackId,themeId);assert(s.menu.offset>0);assert.equal(s.context,'running');assert.equal(s.loopStart,0);assert(s.loopEnd>87&&s.loopEnd<89);assert.equal(s.trackId,chosen);previous=chosen;};
  for(let i=0;i<arenaIds.length;i++){if(i){const saved=(await a()).menu.offset;await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'ARENA SELECT',exact:true}).click();await waitMenu();const resumed=await a();assert.equal(resumed.menu.trackId,themeId);assert.equal(resumed.menu.offset,saved);themeGeneration=resumed.menu.generation;}assert(!(await a()).playing);await page.locator('#arena-roster [data-arena='+arenaIds[i]+']').click();await begin();await mute();if(i===0){await speaker.click();await quick.focus();const before=(await state()).combat;await page.keyboard.press('ArrowLeft');await page.waitForTimeout(300);const after=(await state()).combat;assert(after.time>before.time);assert.equal(after.players[1].x,before.players[1].x);await page.keyboard.press('Escape');assert.equal((await state()).mode,'combat');assert(!(await panel.isVisible()));await speaker.click();await quick.fill('71');await speaker.click();}}
  const before=await a();await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'RESTART',exact:true}).click();let after=await a();assert.notEqual(after.trackId,before.trackId);await waitNoBattle();await waitMenu();assert.equal((await a()).menu.offset,before.menu.offset);assert.equal((await state()).combat.matchState,'INTRO');await page.waitForFunction(()=>window.previewDiagnostics().audio.playing,null,{timeout:45000});await mute();
  await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'CHARACTER SELECT',exact:true}).click();await waitMenu();assert.equal((await a()).menu.trackId,themeId);
  // Decode each real shipped track and render across its actual loop seam, without real-time waiting.
  const seams=await page.evaluate(async()=>{
    const result=[];
    for(const track of [...window.BATTLE_PLAYLIST,...window.MENU_PLAYLIST]){
      const ctx=new OfflineAudioContext(2,4800,48000);
      const response=await fetch(track.url);if(!response.ok)throw Error('Missing '+track.id);
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
      const node=ctx.createBufferSource();node.buffer=buffer;node.loop=true;node.loopStart=0;node.loopEnd=buffer.duration;node.connect(ctx.destination);node.start(0,buffer.duration-.05);
      const rendered=await ctx.startRendering();let maxJump=0,minRms=Infinity;
      for(let c=0;c<2;c++){const x=rendered.getChannelData(c);maxJump=Math.max(maxJump,Math.abs(x[2400]-x[2399]));for(let start=1920;start<2880;start+=240){let sum=0;for(let i=start;i<start+240;i++)sum+=x[i]*x[i];minRms=Math.min(minRms,Math.sqrt(sum/240));}}
      result.push({id:track.id,duration:buffer.duration,maxJump,minRms});
    }return result;
  });
  assert.equal(seams.length,5);for(const s of seams){assert(['sails','golden'].includes(s.id)?s.duration>113&&s.duration<119:s.duration>87&&s.duration<89);assert(s.maxJump<.035,JSON.stringify(s));assert(s.minRms>.0015,JSON.stringify(s));}
  await speaker.click();await page.locator('#quick-mute').click();await page.reload();await page.waitForFunction(()=>window.previewDiagnostics);assert((await a()).muted);assert.equal((await a()).master,.71);assert.equal((await a()).music,.37);assert.equal((await a()).sfx,.2);assert(!(await a()).playing);await mute();
  const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await mobile.goto(process.env.GAME_URL||'http://127.0.0.1:4173/anime-fighting-game/');await mobile.waitForFunction(()=>window.previewDiagnostics);await mobile.locator('#global-mute').tap();await mobile.locator('#quick-mute').tap();assert(await mobile.evaluate(()=>window.previewDiagnostics().audio.muted));await mobile.locator('#quick-mute').tap();assert(!(await mobile.evaluate(()=>window.previewDiagnostics().audio.muted)));await mobile.locator('#global-mute').tap();await mobile.waitForFunction(()=>window.previewDiagnostics().audio.ui.ready===3);await mobile.locator('#menu-credits').tap();assert.equal(await mobile.evaluate(()=>window.previewDiagnostics().audio.ui.plays.confirm),1);await mobile.locator('#menu-credits-back').tap();assert.equal(await mobile.evaluate(()=>window.previewDiagnostics().audio.ui.plays.back),1);await mobile.close();
  const uiDecoded=await page.evaluate(async()=>{const ctx=new OfflineAudioContext(2,48000,48000);const out={};for(const [kind,url] of Object.entries(window.UI_SFX)){const r=await fetch(url);if(!r.ok)throw Error('Missing '+url);const b=await ctx.decodeAudioData(await r.arrayBuffer());out[kind]={duration:b.duration,channels:b.numberOfChannels};}return out;});
  assert.deepEqual(uiDecoded,{navigation:{duration:.5,channels:2},confirm:{duration:.8,channels:2},back:{duration:.6,channels:2}});
  assert.deepEqual(errors,[]);
  console.log('PASS actual UI WAV decode, keyboard/mouse navigation, confirm/back, mute, no repeated unchanged pick, unchanged music source',JSON.stringify(uiDecoded));
  console.log('PASS real browser audio: eight arenas, FIGHT gate, rematch, no repeats, global mute all scenes, unchanged source, volume persistence, continuous session theme, menu resume offsets, actual decoded loop seams',JSON.stringify(seams));
 } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
