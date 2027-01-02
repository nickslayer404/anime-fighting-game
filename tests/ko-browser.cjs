const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const artifact=process.env.KO_FRAME_DIR;
 if(artifact)fs.mkdirSync(artifact,{recursive:true});
 try {
  await page.goto(process.env.GAME_URL||pathToFileURL(path.resolve(__dirname,'../dist/index.html')).href);
  await page.waitForFunction(()=>window.previewDiagnostics);
  const state=()=>page.evaluate(()=>window.previewDiagnostics());
  const ready=()=>page.waitForFunction(()=>window.previewDiagnostics().combat?.matchState==='FIGHTING',null,{timeout:15000});
  const save=async(name)=>{if(artifact)await page.locator('#stage-card').screenshot({path:path.join(artifact,name+'.png'),animations:'allow'});};
  // Isolate match presentation from combat duration using the actual engine KO method.
  // This fixture exists only in Playwright, never in the published application.
  await page.evaluate(()=>{
    const step=window.CombatArena.prototype.step;
    window.__koTest={request:null,holdAt:null};
    window.CombatArena.prototype.step=function(dt){
      const f=window.__koTest;window.__hudArena=this;
      if(f.request&&this.matchState==='FIGHTING'){
        const {winner}=f.request;f.request=null;
        for(const c of this.fighters)c.hp=c.index===winner?c.hp:0;
        this.endRound();return;
      }
      if(this.matchState==='KO'&&f.holdAt!==null&&this.koTime>=f.holdAt)return;
      return step.call(this,dt);
    };
  });
  const fixtures=[
   ['onigashima','luffy','enel',0,'local',false,false],
   ['baratie','enel','mitsos',0,'cpu',false,true],
   ['thriller_bark','nick-slayer','luffy',0,'spectate',false,false],
   ['dressrosa','mitsos','nick-slayer',0,'local',false,false],
   ['skypiea','luffy','luffy',null,'local',false,false],
   ['marineford','enel','nick-slayer',1,'local',true,true],
   ['alabasta','mitsos','enel',1,'local',false,false],
   ['thousand-sunny','nick-slayer','mitsos',1,'local',false,false]
  ];
  const openMatch=async(stage,a,b,mode)=>{
   if(mode==='local'){await page.locator('#menu-versus').click();await page.locator('#menu-local').click();}else if(mode==='cpu'){await page.locator('#menu-play').click();}else{await page.locator('#menu-training').click();await page.locator('#select-spectate').click();}
   await page.locator('#select-roster-1 [data-pick="'+a+'"]').click();await page.locator('#select-roster-2 [data-pick="'+b+'"]').click();
   await page.locator('#select-confirm-1').click();await page.locator('#select-confirm-2').click();
   await page.locator('#arena-roster [data-arena="'+stage+'"]').click();await page.locator('#arena-confirm').click();
   await page.waitForFunction(()=>window.previewDiagnostics().mode==='vs');await page.locator('#vs-skip').click();await ready();
  };
  for(const [stage,a,b,winner,mode,motion,flash] of fixtures){
   await openMatch(stage,a,b,mode);
   await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'SETTINGS',exact:true}).click();
   await page.locator('#battle-overlay input').nth(1).setChecked(motion);
   await page.locator('#battle-overlay input').nth(2).setChecked(flash);await page.keyboard.press('Escape');await page.keyboard.press('Escape');
   if(stage==='onigashima'||stage==='dressrosa'){
    await page.waitForFunction(()=>[1,2].every(n=>document.querySelector('#portrait-'+n).dataset.form==='normal'));
    assert(await page.evaluate(()=>[1,2].every(n=>document.querySelector('#portrait-'+n).getContext('2d').getImageData(0,0,72,72).data.some((v,i)=>i%4===3&&v>0))));
    if(stage==='onigashima')await save('hud-v2-01-normal');
    await page.evaluate(()=>{window.__hudArena.fighters[0].ability.energy=47;window.__hudArena.fighters[1].hp=900;});
    await page.waitForFunction(()=>document.querySelector('#energy-text-1').textContent==='ULTIMATE 47%'&&document.querySelector('#hp-2').classList.contains('low'));
    assert(Math.abs(parseFloat(await page.locator('#energy-segment-1-4').evaluate(e=>e.style.backgroundSize))-70)<.01);
    await page.evaluate(()=>window.__hudArena.fighters.forEach(f=>f.ability.energy=100));
    await page.waitForFunction(()=>window.previewDiagnostics().hud.readySounds===2);
    assert(await page.locator('#energy-1').evaluate(e=>e.classList.contains('charged')));
    await page.waitForTimeout(300);assert.equal((await state()).hud.readySounds,2);
    if(stage==='onigashima')await save('hud-v2-02-awakening-ready');
    await page.locator('#canvas').focus();
    await page.keyboard.press('t');await page.keyboard.press('i');
    await page.waitForFunction(()=>window.previewDiagnostics().hud.players.every(p=>p.announcement));
    assert(await page.locator('#awakening-announcements').evaluate(e=>e.classList.contains('simultaneous')));
    await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>p.ability.transform));
    await page.waitForFunction(()=>[1,2].every(n=>document.querySelector('#energy-text-'+n).textContent.startsWith('AWAKENING')));
    assert(await page.evaluate(()=>[1,2].every(n=>document.querySelector('#portrait-'+n).dataset.form!=='normal')));
    await save(stage==='onigashima'?'hud-v2-03-active-ultimate':'hud-v2-06-nick-mitsos-active');
    await page.waitForFunction(()=>window.previewDiagnostics().combat.players.every(p=>!p.ability.transform));
    await page.waitForFunction(()=>[1,2].every(n=>document.querySelector('#portrait-'+n).dataset.form==='normal'));
   }
   await page.evaluate(winner=>{window.__koTest.holdAt=.32;window.__koTest.request={winner};},winner);
   await page.waitForFunction(()=>{const s=window.previewDiagnostics().combat;return s.matchState==='KO'&&s.koTime>=.32;});
   let s=await state();
   assert.equal(s.combat.winner,winner);assert.equal(s.combat.matchState,'KO');assert.equal(s.stage,stage);
   assert(s.combat.players.every((p,i)=>p.animation===(i===winner?'victory':'defeat')||(i!==winner&&p.animation==='hit')));
   assert(await page.locator('#ko-graphic').isVisible());assert(!(await page.locator('#ko-overlay').isVisible()));
   assert.equal(await page.locator('#ko-prefix').isVisible(),winner===null);
   assert.equal(await page.locator('#ko-impact').isVisible(),!flash&&!motion);
   const css=await page.locator('#ko-emblem').evaluate(el=>({animation:getComputedStyle(el).animationName,opacity:Number(getComputedStyle(el).opacity)}));
   assert.equal(css.animation,motion?'none':'ko-entrance');assert(css.opacity>.95);
   if(['onigashima','skypiea','marineford'].includes(stage))await save(stage+'-knockout');
   if(stage==='onigashima')await save('hud-v2-04-knockout');
   // After 1.82 seconds the graphic has substantially faded, with no navigation yet.
   await page.evaluate(()=>window.__koTest.holdAt=1.82);
   await page.waitForFunction(()=>window.previewDiagnostics().combat.koTime>=1.82);
   assert.equal((await state()).combat.matchState,'KO');assert(!(await page.locator('#ko-overlay').isVisible()));
   if(!motion)assert(Number(await page.locator('#ko-emblem').evaluate(el=>getComputedStyle(el).opacity))<.35);
   await page.evaluate(()=>window.__koTest.holdAt=null);
   await page.waitForFunction(()=>window.previewDiagnostics().combat.matchState==='RESULTS');
   s=await state();assert.equal(s.combat.koTime,2);assert(!(await page.locator('#ko-graphic').isVisible()));
   assert.equal(await page.locator('#ko-title').evaluate(el=>getComputedStyle(el).fontFamily.includes('GrandBrush')),winner!==null);
   assert(await page.locator('#ko-overlay').isVisible());assert.equal(await page.locator('#ko-title').innerText(),winner===null?'DOUBLE K.O.':'VICTORY');
   assert.match(await page.locator('#ko-detail').innerText(),winner===null?/Ισοπαλία/:new RegExp('P'+(winner+1)));
   const layout=await page.evaluate(()=>{
    const arena=document.querySelector('#canvas').getBoundingClientRect(),nav=document.querySelector('#ko-overlay').getBoundingClientRect(),banner=document.querySelector('#victory-banner').getBoundingClientRect();
    const buttons=[...document.querySelectorAll('#ko-overlay button')].map(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom};});
    return {arenaBottom:arena.bottom,navTop:nav.top,bannerTop:banner.top,buttons,overflow:document.documentElement.scrollWidth>innerWidth};
   });
   assert(layout.bannerTop<layout.arenaBottom&&layout.navTop>=layout.arenaBottom-.5&&!layout.overflow);
   assert.equal(layout.buttons.length,4);assert(layout.buttons.every(b=>Math.abs(b.y-layout.buttons[0].y)<1));
   if(['onigashima','baratie','thriller_bark','dressrosa','skypiea'].includes(stage))await save(stage+'-results');
   if(stage==='onigashima'){assert.equal(await page.locator('#report-ultimates-1').textContent(),'1');assert.equal(await page.locator('#report-ultimates-2').textContent(),'1');await save('hud-v2-05-victory');}
   if(stage==='onigashima'){
    await page.locator('#global-mute').click();assert(await page.locator('#master-volume-panel').isVisible());
    await page.locator('#quick-music-volume').fill('64');assert.equal((await state()).audio.music,.64);
    await page.locator('#round-restart').click();assert.equal((await state()).combat.matchState,'RESULTS');assert(!(await page.locator('#master-volume-panel').isVisible()));
    await page.locator('#global-mute').click();await page.locator('#quick-sfx-mute').click();assert((await state()).audio.sfx===0);
    await page.locator('#quick-sfx-mute').click();assert(!(await state()).audio.sfx===0);await page.keyboard.press('Escape');assert.equal((await state()).combat.matchState,'RESULTS');

    for(const viewport of [{width:768,height:600},{width:390,height:844},{width:320,height:568}]){
     await page.setViewportSize(viewport);
     const boxes=await page.evaluate(()=>{const c=document.querySelector('#canvas').getBoundingClientRect(),n=document.querySelector('#ko-overlay').getBoundingClientRect();return {c:c.bottom,n:n.top,x:document.documentElement.scrollWidth,w:innerWidth,b:[...document.querySelectorAll('#ko-overlay button')].map(e=>e.getBoundingClientRect().y)}});
     assert(boxes.n>=boxes.c-.5&&boxes.x<=boxes.w&&boxes.b.every(y=>Math.abs(y-boxes.b[0])<1));
     if(viewport.width===390)await save('mobile-results');
    }
    await page.setViewportSize({width:1440,height:1000});
    await page.locator('#round-restart').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.evaluate(()=>document.activeElement.id),'ko-select');
    await page.keyboard.press('ArrowLeft');assert.equal(await page.evaluate(()=>document.activeElement.id),'round-restart');
    await page.keyboard.press('Enter');assert.equal((await state()).combat.matchState,'INTRO');assert(!(await page.locator('#match-result').isVisible()));
    assert((await state()).combat.players.every(p=>p.hp===5000));
    await page.keyboard.press('Escape');await page.locator('#battle-overlay').getByRole('button',{name:'MAIN MENU',exact:true}).click();
   }else if(stage==='baratie'){
    await page.locator('#ko-arena').click();assert.equal((await state()).mode,'arena');await page.locator('#main-menu-home').click();
   }else if(stage==='thriller_bark'){
    await page.locator('#ko-select').click();assert.equal((await state()).mode,'selection');await page.locator('#main-menu-home').click();
   }else {await page.locator('#ko-main').click();assert.equal((await state()).mode,'menu');}
   console.log('PASS cinematic KO',stage,a,b,mode,'winner',winner,'reduced',motion,flash,'layout, timing, navigation');
  }
  // Training has infinite life: the real endRound guard correctly prevents a result.
  await openMatch('onigashima','mitsos','luffy','training');
  await page.evaluate(()=>{window.__koTest.request={winner:0};});
  await page.waitForFunction(()=>window.__koTest.request===null);
  assert.equal((await state()).combat.matchState,'FIGHTING');assert(!(await page.locator('#match-result').isVisible()));
  assert.deepEqual(errors,[]);console.log('PASS cinematic KO: 8 arenas, 4 characters, all 4 modes, double KO, mobile, reduced effects, keyboard/mouse; no browser console errors');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exit(1);});
