const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../dist'),window={},context=vm.createContext({window});
const files=['assets/characters/luffy/character.js','assets/characters/enel/character.js','assets/characters/nick-slayer/frames.js','assets/characters/nick-slayer/character.js','assets/characters/luffy/abilities.js','assets/characters/enel/abilities.js','assets/characters/nick-slayer/abilities.js','assets/vfx/nick-slayer/manifest.js','assets/characters/luffy/ai.js','assets/characters/enel/ai.js','assets/characters/luffy/gear-second/form.js','assets/characters/enel/amaru/form.js','assets/characters/luffy/gear-second/combat/combat.js','assets/characters/enel/amaru/combat/combat.js','assets/characters/luffy/gear-second/cinematic/cinematic.js','assets/characters/enel/amaru/cinematic/cinematic.js','src/animation.js','src/physics.js','src/abilities.js','src/projectiles.js','src/combat.js','src/physics-view.js','src/nick-vfx.js','src/ability-view.js','src/cpu.js','src/combat-view.js','src/roster.js','assets/arenas/registry.js','src/stage.js'];
for(const name of files)vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context);
const {CHARACTERS,CombatArena,NickVFX,AbilityView}=window, id='nick-slayer',N=CHARACTERS[id],ids=['luffy','enel',id];
const step=a=>a.advance(1000/120),tap=(a,p,k)=>{a.input(p,k,true);a.input(p,k,false);};
const steps=(a,n)=>{for(let i=0;i<n;i++)step(a);};
function arena(other='enel',reverse=false,world={}){return new CombatArena([N,CHARACTERS[other]],{presentation:false,world,spawnPositions:reverse?[850,350]:[350,850]});}
function place(a,x,y){a.fighters[0].body.x=x;a.fighters[1].body.x=y;a.physics.face();}
function until(a,fn,n=400){for(let i=0;i<n&&!fn();i++)step(a);assert(fn(),'timed out');}
async function checkSprites(){
 const cache=new Map(),load=async file=>{if(!cache.has(file))cache.set(file,await loadImage(path.join(root,file)));return cache.get(file);};
 const verify=async (a,base)=>{let count=0;for(const seq of Object.values(a))for(const f of seq.frames){
  const image=await load(base+f.src),[x,y,w,h]=f.rect;assert(x+w<=image.width&&y+h<=image.height);assert(f.pivot[0]>=0&&f.pivot[0]<=w&&f.pivot[1]>=0&&f.pivot[1]<=h);
  const c=createCanvas(w,h),ctx=c.getContext('2d');ctx.drawImage(image,x,y,w,h,0,0,w,h);const data=ctx.getImageData(0,0,w,h).data;let visible=0;
  for(let i=0;i<w*h;i++){const a=data[i*4+3],xx=i%w,yy=Math.floor(i/w);if(xx<2||yy<2||xx>=w-2||yy>=h-2)assert.equal(a,0,'transparent padding');if(a>=32)visible++;}
  assert(visible>5);count++;
  // Actual source bitmap is used to test both directions and ground anchoring.
  f.bitmap=c; f.alphaBounds=[0,0,w,h];
 }return count;};
 assert.equal(await verify(N.animations,N.assetRoot),120);
 assert.equal(await verify(window.NICK_SLAYER_VFX,'assets/vfx/nick-slayer/'),24);
 await NickVFX.load({image:load});
 const a=new window.Animator(N),c=createCanvas(400,300),ctx=c.getContext('2d');
 for(const [key,seq] of Object.entries(N.animations)){a.play(key,{restart:true});for(let i=0;i<seq.frames.length;i++){a.seek(i);ctx.clearRect(0,0,400,300);a.draw(ctx,200,260,1,1.5);const right=ctx.getImageData(0,0,400,300).data;ctx.clearRect(0,0,400,300);a.draw(ctx,200,260,-1,1.5);const left=ctx.getImageData(0,0,400,300).data;assert(right.some(x=>x)&&left.some(x=>x));}}
 console.log('PASS 120 authored character + 24 VFX crops, transparent padding, nonempty alpha, pivots, Canvas both facings');
}
(async()=>{
 await checkSprites();
 assert.deepEqual(['walkSpeed','runSpeed','dashSpeed','airSpeed'].map(k=>N.movement[k]),[257,504,740,365]);
 assert.equal(N.combat.maxHealth,5000);assert.equal(N.combat.attacks.light.damage,66);assert.equal(N.combat.attacks.heavy.damage,130);
 assert.equal(N.abilities.special.projectile.speed,550);assert.equal(N.abilities.special.projectile.range,650);
 assert.equal(N.abilities.ultimate.modifiers.defense,.95);assert(Math.abs(1.10*N.abilities.ultimate.modifiers.attackRate-1.25)<1e-12);
 // Verify actual attack-clock speed relative to the original mean (not rounded config).
 for(const [type,key,air] of [['light','punch',false],['heavy','kick',false],['airLight','punch',true],['airHeavy','kick',true]]){
  const base=['luffy','enel'].map(id=>{const c=CHARACTERS[id],m=c.combat.attacks[type];return c.animations[m.animation].frames.reduce((n,f)=>n+f.duration,0)/m.rate;}).reduce((a,b)=>a+b)/2;
  for(const transformed of [false,true]){
   const game=arena(id),[f]=game.fighters;
   if(transformed){f.ability.energy=100;tap(game,0,'ultimate');until(game,()=>f.ability.transform);}
   if(air){tap(game,0,'jump');steps(game,15);}
   tap(game,0,key);step(game);assert.equal(f.attack.key,type);
   const duration=f.attack.clock.duration/f.attack.clock.rate;
   assert(Math.abs(base/duration-(transformed?1.25:1.10))<1e-10);
  }
 }
 console.log('PASS actual base and transformed attack-clock rates: 110% and 125%, including aerials');
 // Jump, fall, landing, run, crouch, guard, every aerial attack.
 {const a=arena(),f=a.fighters[0];tap(a,0,'jump');const seen=new Set();for(let i=0;i<180;i++){step(a);seen.add(f.animator.current);}for(const id of ['jump','fall','landing','idle'])assert(seen.has(id),id);
  a.input(0,'crouch',true);steps(a,4);assert(f.body.crouching);a.input(0,'crouch',false);a.input(0,'block',true);steps(a,65);assert.equal(f.animator.current,'block');assert.equal(f.animator.index,3);a.input(0,'block',false);
  for(const [key,anim] of [['punch','airPunch'],['kick','airKick']]){a.restart();tap(a,0,'jump');steps(a,15);tap(a,0,key);step(a);assert.equal(f.animator.current,anim);}
 }
 // basic hit, energy, combo chain, zero cooldown
 for(const [key,damage,gauge] of [['punch',66,5],['kick',130,7]]){
  const a=arena(),f=a.fighters[0],q=a.fighters[1];place(a,500,594);tap(a,0,key);until(a,()=>q.hp<5000);assert.equal(5000-q.hp,damage);assert.equal(f.ability.energy,gauge);until(a,()=>!f.attack);assert.equal(f.cooldownUntil,a.time);
 }
 {const a=arena(id),[f,q]=a.fighters;place(a,500,592);tap(a,0,'punch');until(a,()=>f.attack?.confirmed);tap(a,0,'punch');until(a,()=>f.combo.count===2);tap(a,0,'kick');until(a,()=>f.combo.count===3);assert(q.hp<5000);assert(f.attack.chain<=3);}
 // Wall pressure with rapid legal taps cannot exceed the three-hit stun chain.
 {const a=arena(id),[f,q]=a.fighters;place(a,950,1090);let max=0,freed=false;
  for(let i=0;i<720;i++){if(i%12===0)tap(a,0,'punch');step(a);
    if(!q.reaction&&q.invulnerable>0)freed=true;
    max=Math.max(max,f.combo.count);}
  assert(max<=3);assert(freed,'opponent eventually exits hitstun');
 }
 console.log('PASS base HP, punch/kick damage, gauge, authored movement/guard/air, 3-hit chain');
 // Every opposing character and both facings, exact phase clocks and a single independent projectile.
 for(const other of ids)for(const reverse of [false,true])for(const transformed of [false,true]){
  const a=arena(other,reverse),[f,q]=a.fighters;
  if(transformed){f.ability.energy=100;tap(a,0,'ultimate');until(a,()=>f.ability.transform);assert.equal(f.animator.form,null);}
  const start=a.time;tap(a,0,'heavy');let release=0,impact=0,phaseCounts={preparation:0,active:0,recovery:0},elapsedMax=0;
  for(let i=0;i<400;i++){const t=a.time;step(a);if(f.attack&&a.time>t){phaseCounts[f.attack.phase]++;elapsedMax=Math.max(elapsedMax,f.attack.elapsed);assert(f.hitboxes().length===0);}
   assert(a.projectiles.items.length<=1);for(const e of a.drainEvents()){if(e.kind==='projectileRelease'){release++;assert(Math.abs(a.time-start-1.25)<.018);assert.equal(e.direction,reverse?-1:1);}if(e.kind==='projectileImpact')impact++;}
   if(!f.attack&&a.projectiles.items.length===0&&release)break;
  }
  assert.equal(release,1);assert.equal(impact,1);assert.equal(5000-q.hp,transformed?220:200);assert.equal(f.ability.energy,transformed?0:10);
  assert(Math.abs(elapsedMax-2)<.01);for(const [k,n] of Object.entries({preparation:149,active:30,recovery:61}))assert(Math.abs(phaseCounts[k]-n)<=2,k+' '+phaseCounts[k]);
 }
 // Block, miss, interruption before launch, independent post-release behavior.
 {const a=arena(id),[f,q]=a.fighters;a.input(1,'block',true);tap(a,0,'heavy');steps(a,340);assert.equal(q.hp,5000-Math.round(200*q.config.blockFactor));assert.equal(f.ability.energy,0);assert.equal(a.projectiles.items.length,0);}
 {const a=arena(),[f,q]=a.fighters;place(a,120,1050);tap(a,0,'heavy');steps(a,420);assert.equal(q.hp,5000);assert.equal(f.ability.energy,0);assert.equal(a.projectiles.items.length,0);}
 {const a=arena(id),[f,q]=a.fighters;place(a,500,592);tap(a,0,'heavy');steps(a,20);tap(a,1,'punch');until(a,()=>f.reaction);assert(!f.attack);steps(a,230);assert(!a.drainEvents().some(e=>e.kind==='projectileRelease'));}
 {const a=arena(),[f,q]=a.fighters;tap(a,0,'heavy');until(a,()=>a.projectiles.items.length===1);f.attack=null;until(a,()=>q.hp<5000);assert.equal(q.hp,4800);}
 // Jump over a projectile from a distance; gauge remains zero.
 {const a=arena(id),[f,q]=a.fighters;tap(a,0,'heavy');until(a,()=>a.projectiles.items.length===1);steps(a,35);tap(a,1,'jump');steps(a,190);assert.equal(q.hp,5000);assert.equal(f.ability.energy,0);}
 {const a=arena(id),[f,q]=a.fighters;tap(a,0,'heavy');tap(a,1,'heavy');until(a,()=>a.projectiles.items.length===2);until(a,()=>f.hp<5000&&q.hp<5000);assert.equal(f.hp,4800);assert.equal(q.hp,4800);a.restart();assert.equal(a.projectiles.items.length,0);}
 console.log('PASS Monster Toss 12 normal/transformed/facing matchups; fixed 2s phases, frame-9 release, hit/guard/dodge/miss/interruption/independence/mirror/reset');
 // Ultimate: 10 second duration, normal sprites, exact damage resistance, no gauge gain.
 {const a=arena(id),[f,q]=a.fighters;tap(a,0,'ultimate');steps(a,10);assert(!f.ability.cast);f.ability.energy=100;tap(a,0,'ultimate');step(a);assert(f.ability.cast);assert.equal(f.animator.current,'activation');until(a,()=>f.ability.transform);const start=a.time;assert.equal(f.animator.form,null);assert.equal(f.ability.energy,0);assert.equal(f.hp,5000);
  place(a,500,592);tap(a,1,'punch');until(a,()=>f.hp<5000);assert.equal(5000-f.hp,Math.round(66*.95));assert.equal(f.ability.energy,0);
  tap(a,0,'ultimate');until(a,()=>!f.ability.transform,1500);assert(Math.abs(a.time-start-10)<.01);assert.equal(f.ability.energy,0);assert.equal(f.animator.form,null);}
 // A projectile launched under Monster Power remains gauge-ineligible after expiry.
 {const a=arena(id),[f,q]=a.fighters;place(a,350,930);f.ability.energy=100;tap(a,0,'ultimate');until(a,()=>f.ability.transform);
  // Start late enough that the 1.25s charge releases before expiration, but the projectile lands afterwards.
  steps(a,1010);tap(a,0,'heavy');until(a,()=>a.projectiles.items.length===1);
  assert(f.ability.transform);assert.equal(a.projectiles.items[0].gaugeEligible,false);
  until(a,()=>!f.ability.transform);assert.equal(f.ability.energy,0);until(a,()=>q.hp<5000);
  assert.equal(q.hp,4780);assert.equal(f.ability.energy,0);
 }
 // Actual damage while awakened cannot fill the gauge, including training unlimited gauge.
 for(const unlimited of [false,true]){
  const a=arena(id),[f,q]=a.fighters;a.setTraining(unlimited);a.setUnlimitedEnergy(unlimited);f.ability.energy=100;
  tap(a,0,'ultimate');until(a,()=>f.ability.transform);place(a,500,594);tap(a,0,'punch');until(a,()=>f.attack?.confirmed);assert.equal(f.ability.energy,0);
  assert(f.ability.transform);f.ability.gain(100);assert.equal(f.ability.energy,0);
 }
 console.log('PASS gauge lock even in unlimited training; late awakened projectiles cannot grant gauge after expiry');
 // VFX layer draw calls: no mutation, fade/flash, independent projectile/impact.
 {const a=arena(id),[f]=a.fighters;const ctx=createCanvas(960,500).getContext('2d'),v=new AbilityView(ctx,960,500),p={scale:.8,offsetX:0,offsetY:0};let paints=[];const native=ctx.drawImage.bind(ctx);ctx.drawImage=(...args)=>{paints.push(ctx.globalAlpha);return native(...args);};const draw=()=>{const before=JSON.stringify(a.snapshot());v.attacks(a,p,false,true);assert.equal(JSON.stringify(a.snapshot()),before);};tap(a,0,'heavy');step(a);draw();assert.equal(paints.length,1);assert(paints[0]<=.30);until(a,()=>a.projectiles.items.length);paints=[];draw();assert.equal(paints.length,1);a.restart();paints=[];draw();assert.equal(paints.length,0);f.ability.energy=100;tap(a,0,'ultimate');until(a,()=>f.ability.transform);v.aura(f,p,false,true,a.time);assert(paints.at(-1)<=.24);}
 // KO and winner use authored end sequences, reset cleans projectile + form.
 {const a=arena(id),[f,q]=a.fighters;place(a,500,592);q.hp=1;tap(a,0,'punch');until(a,()=>a.matchState==='KO');assert.equal(f.animator.current,'victory');assert.equal(q.animator.current,'defeat');steps(a,240);assert.equal(a.matchState,'RESULTS');a.restart();assert.equal(f.hp,5000);assert.equal(q.hp,5000);}
 console.log('PASS Monster Power gauge/10s/base art/5% resistance, reduced-flash VFX, victory/defeat/reset');
 // All six arenas, all nine ordered pairings, all four CPU difficulty settings.
 const stages=window.ARENAS;assert.equal(stages.length,6);
 // Draw every ordered pairing over the supplied arena backgrounds, not mock art.
 for(const id of ['luffy','enel']){
  const c=CHARACTERS[id],image=await loadImage(path.join(root,c.assetRoot,c.source));
  for(const f of c.animations.idle.frames){
   const [x,y,w,h]=f.rect,bitmap=createCanvas(w,h),ctx=bitmap.getContext('2d');ctx.drawImage(image,x,y,w,h,0,0,w,h);
   f.bitmap=bitmap;f.alphaBounds=[0,0,w,h];
  }
 }
 const screen=createCanvas(960,500),ctx=screen.getContext('2d');
 for(const stage of stages){
  const image=await loadImage(path.join(root,stage.background));assert.deepEqual([image.width,image.height],Array.from(stage.dimensions));
  const renderer=new window.StageRenderer({config:stage,image},960,500);
  for(const aId of ids)for(const bId of ids){
   const a=new CombatArena([CHARACTERS[aId],CHARACTERS[bId]],{presentation:false,world:stage.world,spawnPositions:stage.spawns.combat});
   renderer.reset();ctx.clearRect(0,0,960,500);const p=renderer.draw(ctx,a.physics,16,{enabled:true});
   const before=ctx.getImageData(0,0,960,500).data;
   new window.PhysicsView(ctx,960,500).draw(a.physics,false,p);
   const after=ctx.getImageData(0,0,960,500).data;assert(after.every((v,i)=>i%4!==3||v===255));assert(after.some((v,i)=>v!==before[i]));
   for(const f of a.physics.players){assert.equal(f.y,stage.world.ground);assert(f.x*p.scale+p.offsetX>=0&&f.x*p.scale+p.offsetX<=960);assert(f.y*p.scale+p.offsetY>=0&&f.y*p.scale+p.offsetY<=500);}
  }
 }
 console.log('PASS 54 actual Canvas arena/character combinations, grounded sprites and complete background coverage');
 const difficulties=['easy','normal','hard','expert'];
 for(const stage of stages)for(const level of difficulties)for(const aId of ids)for(const bId of ids){
  const a=new CombatArena([CHARACTERS[aId],CHARACTERS[bId]],{presentation:false,world:stage.world,spawnPositions:stage.spawns.combat});
  a.setInputDriver(new window.MatchInputDriver(a,{mode:'spectate',difficulty:level,seed:1234}));
  // 12 seconds, legal virtual inputs and fixed timestep; full legacy suite tests long duration.
  for(let i=0;i<1440;i++){step(a);if(a.matchState==='RESULTS')a.restart();assert(a.fighters.every(f=>f.hp>=0&&f.hp<=5000&&f.ability.energy>=0&&f.ability.energy<=100));}
 }
 console.log('PASS 216 CPU simulations (all six stages, 3×3 pairings, four difficulties)');
})().catch(err=>{console.error(err);process.exitCode=1;});
