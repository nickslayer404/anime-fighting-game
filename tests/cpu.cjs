const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist');
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(){const c=createCanvas(1,1),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
const window={},context=vm.createContext({window,Image:LocalImage,document:{createElement:canvas},console});
for(const [id,form] of [['luffy','gear-second'],['enel','amaru']])for(const src of ['character.js','abilities.js','ai.js',form+'/form.js',form+'/combat/combat.js',form+'/cinematic/cinematic.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'assets/characters',id,src),'utf8'),context);
for(const src of ['src/assets.js','src/animation.js','src/physics.js','src/abilities.js','src/combat.js','src/cpu.js','assets/arenas/registry.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,src),'utf8'),context);
const STEP=1/120,tap=(a,i,k,src)=>{a.input(i,k,true,src);a.input(i,k,false,src);};
const steps=(a,n)=>{for(let j=0;j<n;j++){a.step(STEP);a.drainEvents();}};
const levels=Object.keys(window.CPU_DIFFICULTIES),out={};
const make=(pair,mode,difficulty,stage,dummy='manual',seed=991)=>{const a=new window.CombatArena(pair,stage?{presentation:false,world:stage.world,spawnPositions:stage.spawns.combat}:{presentation:false});if(mode==='training')a.setTraining(true);a.setInputDriver(new window.MatchInputDriver(a,{mode,difficulty,dummy,seed}));return a;};
const check=a=>{
 for(const f of a.fighters){
   assert(Number.isFinite(f.body.x)&&Number.isFinite(f.body.y)&&Number.isFinite(f.body.vx));
   assert(f.hp>=0&&f.hp<=5000);
   assert(f.ability.energy>=-1e-8&&f.ability.energy<=100+1e-8);
   assert(f.body.x>=a.world.minX+f.body.halfWidth-1e-6&&f.body.x<=a.world.maxX-f.body.halfWidth+1e-6);
   assert(!(f.body.input.held.has('left')&&f.body.input.held.has('right')));
 }
 assert(!window.CombatGeometry.overlap(a.physics.players[0].box,a.physics.players[1].box));
};
const accumulate=(t,k,n=1)=>{t[k]=(t[k]||0)+n;};
(async()=>{
 const loader=new window.CharacterAssets(),roster=await Promise.all(Object.values(window.CHARACTERS).map(c=>loader.load(c)));
 const pair=roster,stage=window.ARENAS[0];
 // Fairness: the same driver events replayed through ordinary human controls must
 // produce the exact same simulation. Opponents cannot interfere through keys.
 const driven=make(pair,'spectate','expert',stage),replay=new window.CombatArena(pair,{presentation:false,world:stage.world,spawnPositions:stage.spawns.combat});
 const trace=[];const input=driven.input.bind(driven);driven.input=(i,k,down,source)=>{if(source===driven.inputDriver)trace.push([i,k,down]);return input(i,k,down,source);};
 tap(driven,0,'ultimate');driven.input(1,'left',true);assert.equal(driven.fighters[0].ability.pending,null);assert(!driven.fighters[1].body.input.held.has('left'));
 for(let i=0;i<3600;i++){
   driven.step(STEP);for(const command of trace.splice(0))replay.input(...command);replay.step(STEP);
   assert.equal(JSON.stringify(driven.snapshot()),JSON.stringify(replay.snapshot()),'CPU replay equivalence at tick '+i);
   assert.equal(JSON.stringify(driven.drainEvents()),JSON.stringify(replay.drainEvents()));if(driven.phase==='ko')break;
 }
 console.log('PASS CPU actions yield exactly the same simulation, cooldowns, stats, hitboxes and events as human virtual input replay');
 // Rendering cadence must not change the seeded fight.
 const exact=[];
 for(const hz of [30,60,120,144,240]){
   const a=make(pair,'spectate','hard',stage,'manual',2026);
   for(let j=0;j<20*hz;j++){a.advance(1000/hz);a.drainEvents();}
   exact.push(JSON.stringify({s:a.snapshot(),cpu:a.inputDriver.snapshot()}));
 }
 assert(exact.every(s=>s===exact[0]));console.log('PASS identical seed + 20s at 30/60/120/144/240 Hz');
 // CPU reaction delay, pause/hitstop and clear ownership.
 const easy=make(pair,'cpu','easy',stage);steps(easy,30);assert.deepEqual(Object.keys(easy.inputDriver.snapshot().players[1].stats),[]);
 easy.hitStop=.2;const prior=JSON.stringify(easy.inputDriver.snapshot());steps(easy,12);assert.equal(JSON.stringify(easy.inputDriver.snapshot()),prior);
 steps(easy,120);assert(Object.keys(easy.inputDriver.snapshot().players[1].stats).length);easy.clearInputs();assert.equal(easy.fighters[1].body.input.held.size,0);easy.restart();assert.equal(easy.fighters[1].hp,5000);assert.equal(easy.fighters[1].ability.energy,0);assert.equal(Object.keys(easy.inputDriver.snapshot().players[1].stats).length,0);
 console.log('PASS reaction delay, hit-stop, input ownership, clear/restart');
 // Five configurable dummy behaviors + manual fallback, preserving preview button access.
 const train=make(pair,'training','normal',stage);
 for(const type of ['idle','movement','jump','block','cpu','manual']){
   train.inputDriver.setDummy(type);train.restart();const start=train.fighters[1].body.x;let air=false,guard=false,moved=false;
   for(let j=0;j<360;j++){train.step(STEP);train.drainEvents();const f=train.fighters[1];air||=!f.body.grounded;guard||=f.guarding;moved||=Math.abs(f.body.x-start)>15;assert.equal(f.hp,5000);}
   if(type==='idle')assert(!moved&&!air&&!guard);if(type==='movement')assert(moved);if(type==='jump')assert(air);if(type==='block')assert(guard);if(type==='cpu')assert(Object.keys(train.inputDriver.snapshot().players[1].stats).length);if(type==='manual'){train.input(1,'left',true);steps(train,60);assert(train.fighters[1].body.x<start);train.clearInputs();}
 }
 train.inputDriver.setDummy('idle');train.restart();train.setUnlimitedEnergy(true);tap(train,1,'ultimate','preview');steps(train,100);assert(train.fighters[1].ability.transform);assert.equal(train.fighters[1].ability.energy,0);
 console.log('PASS 5 dummy behaviors, manual fallback, unlimited health/energy and authorized training preview');
 const future={...roster[0],id:'fixture',ai:undefined};const fallback=make([future,roster[1]],'spectate','normal',stage);assert.equal(fallback.inputDriver.snapshot().players[0].profile,'Balanced');steps(fallback,100);
 // Actual simultaneous CPU transformation in training with full energy, all four ordered matchups.
 for(const p of roster)for(const q of roster){
   const a=make([p,q],'spectate','expert',stage,'manual',61);
   a.setTraining(true);a.setUnlimitedEnergy(true);
   a.physics.players[0].x=240;a.physics.players[1].x=960;a.physics.face();
   let simultaneous=false;
   for(let j=0;j<480;j++){a.step(STEP);a.drainEvents();if(a.fighters.every(f=>f.ability.transform)){simultaneous=true;break;}}
   assert(simultaneous,'both CPU fighters should transform '+p.id+q.id);
   a.restart();assert(a.fighters.every(f=>!f.ability.transform&&f.ability.energy===100));
 }
 console.log('PASS simultaneous CPU transformations in every pairing, including both mirrors; reset restores states');
 // 4 difficulties × 4 ordered matchups × 6 stages × 2 controller modes.
 let totalTicks=0,totalGames=0;
 for(const level of levels){
   const summary={matches:0,ko:0,timeout:0,cpuWins:0,humanWins:0,draws:0,cpuCombos:0,cpuSpecials:0,cpuUltimates:0,cpuTransforms:0,hits:0,blocks:0,specials:0,ultimates:0,transforms:0,combos:0,actions:{},states:{},ticks:0,byMode:{cpu:0,spectate:0}};
   for(const stage of window.ARENAS)for(const p of roster)for(const q of roster)for(const mode of ['cpu','spectate']){
     const seed=90001+totalGames*117,a=make([p,q],mode,level,stage,'manual',seed);
     const random=window.seededRandom(seed^0xaabbdd);let next=0,held=null,hit=0;
     for(let i=0;i<43200;i++){
       if(mode==='cpu'&&a.hitStop<=1e-8&&a.time>=next){
         next=a.time+.16+random()*.2;
         if(held){a.input(0,held,false);held=null;}
         const f=a.fighters[0],o=a.fighters[1],gap=Math.abs(f.body.x-o.body.x);
         if(gap>155){held=f.body.x<o.body.x?'right':'left';a.input(0,held,true);}
         else if(random()<.18){held='block';a.input(0,'block',true);}
         else if(f.ability.snapshot(a.time).ultimate.ready&&random()<.7)tap(a,0,'ultimate');
         else if(f.ability.snapshot(a.time).special.ready&&random()<.32)tap(a,0,'heavy');
         else tap(a,0,random()<.65?'punch':'kick');
       }
       a.step(STEP);summary.ticks++;totalTicks++;
       if(i%30===0)check(a);
       for(const f of a.fighters)if(a.inputDriver.owns(f.index))accumulate(summary.states,f.stateName);
       for(const e of a.drainEvents()){
         if(e.kind==='hit'){summary.hits++;hit++;if(e.combo>=2){summary.combos++;if(a.inputDriver.owns(e.attacker))summary.cpuCombos++;}}
         if(e.kind==='block')summary.blocks++;
         if(e.kind==='ability'){summary[e.slot==='special'?'specials':'ultimates']++;if(a.inputDriver.owns(e.player))summary[e.slot==='special'?'cpuSpecials':'cpuUltimates']++;}
         if(e.kind==='transformStart'){summary.transforms++;if(a.inputDriver.owns(e.player))summary.cpuTransforms++;}
       }
       if(a.phase==='ko'){summary.ko++;if(mode==='cpu'){if(a.winner===1)summary.cpuWins++;else if(a.winner===0)summary.humanWins++;else summary.draws++;}break;}
       if(i===43199)summary.timeout++;
     }
     assert(hit>0,'noninteractive match '+level+' '+stage.id+' '+p.id+q.id+' '+mode);
     check(a);for(const c of a.inputDriver.snapshot().players)if(c)for(const [k,n] of Object.entries(c.stats))accumulate(summary.actions,k,n);
     summary.matches++;summary.byMode[mode]++;totalGames++;
   }
   assert.equal(summary.matches,64);assert(summary.specials>0&&summary.ultimates>0&&summary.combos>0);
   assert(summary.actions.dash>0&&summary.actions.jump>0&&summary.actions.block>0);
   out[level]=summary;console.log('PASS',level,JSON.stringify(summary));
 }
 assert.equal(totalGames,256);console.log('PASS',totalGames,'matches;',totalTicks,'fixed simulation ticks;',Math.round(totalTicks/120),'simulated seconds');
 const soak={};
 for(const level of levels){
   const a=make(roster,'spectate',level,stage,'manual',91027);a.setTraining(true);let hits=0,transforms=0,ko=0;
   // Ten continuous minutes at 120 Hz, with normal energy, no health depletion.
   for(let j=0;j<72000;j++){
     a.step(STEP);for(const e of a.drainEvents()){if(e.kind==='hit')hits++;if(e.kind==='transformStart')transforms++;if(e.kind==='ko')ko++;}
     if(j%120===0){check(a);assert(a.inputDriver.history.length<=Math.ceil(.80/STEP)+2);assert(a.fighters.every(f=>f.hp===5000));}
   }
   assert(hits>20&&transforms>0&&ko===0);soak[level]={ticks:72000,hits,transforms};
   for(let j=0;j<12;j++){a.restart();assert(a.fighters.every(f=>f.hp===5000&&f.ability.energy===0&&!f.ability.transform));steps(a,120);}
   console.log('PASS 10-minute continuous soak + 12 resets',level,JSON.stringify(soak[level]));
 }

 if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'cpu-audit.json'),JSON.stringify({totalGames,totalTicks,levels:out,soak},null,2));
})().catch(err=>{console.error(err);process.exit(1)});
