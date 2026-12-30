const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../dist'),window={},context=vm.createContext({window});
const files=['assets/characters/luffy/character.js','assets/characters/enel/character.js','assets/characters/nick-slayer/frames.js','assets/characters/nick-slayer/character.js','assets/characters/mitsos/frames.js','assets/characters/mitsos/character.js','assets/characters/luffy/abilities.js','assets/characters/enel/abilities.js','assets/characters/nick-slayer/abilities.js','assets/characters/mitsos/abilities.js','assets/vfx/mitsos/manifest.js','assets/vfx/nick-slayer/manifest.js','assets/characters/luffy/ai.js','assets/characters/enel/ai.js','assets/characters/luffy/gear-second/form.js','assets/characters/enel/amaru/form.js','assets/characters/luffy/gear-second/combat/combat.js','assets/characters/enel/amaru/combat/combat.js','assets/characters/luffy/gear-second/cinematic/cinematic.js','assets/characters/enel/amaru/cinematic/cinematic.js','src/animation.js','src/physics.js','src/abilities.js','src/projectiles.js','src/combat.js','src/physics-view.js','src/nick-vfx.js','src/mitsos-vfx.js','src/ability-view.js','src/cpu.js','src/combat-view.js','src/roster.js','assets/arenas/registry.js','src/stage.js'];
for(const name of files)vm.runInContext(fs.readFileSync(path.join(root,name),'utf8'),context);
const {CHARACTERS,CombatArena,MitsosVFX,AbilityView}=window, id='mitsos',N=CHARACTERS[id],ids=Object.keys(CHARACTERS);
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
 assert.equal(await verify(N.animations,N.assetRoot),118);
 assert.equal(await verify(window.MITSOS_VFX,'assets/vfx/mitsos/'),36);
 await MitsosVFX.load({image:load});
 const a=new window.Animator(N),c=createCanvas(400,300),ctx=c.getContext('2d');
 for(const [key,seq] of Object.entries(N.animations)){a.play(key,{restart:true});for(let i=0;i<seq.frames.length;i++){a.seek(i);ctx.clearRect(0,0,400,300);a.draw(ctx,200,260,1,1.5);const right=ctx.getImageData(0,0,400,300).data;ctx.clearRect(0,0,400,300);a.draw(ctx,200,260,-1,1.5);const left=ctx.getImageData(0,0,400,300).data;assert(right.some(x=>x)&&left.some(x=>x));}}
 console.log('PASS 118 authored character + 36 VFX crops, transparent padding, nonempty alpha, pivots, Canvas both facings');
}
(async()=>{
 await checkSprites();
 assert.deepEqual(['walkSpeed','runSpeed','dashSpeed','airSpeed'].map(k=>N.movement[k]),[230,450,650,330]);
 assert.equal(N.combat.maxHealth,5000);
 assert.deepEqual(['light','heavy','airLight','airHeavy'].map(k=>N.combat.attacks[k].damage),[80,140,72,125]);
 assert.equal(N.abilities.special.projectile.speed,500);assert.equal(N.abilities.special.projectile.range,600);
 const u=N.abilities.ultimate;assert.equal(u.duration,10);assert.equal(u.modifiers.defense,.85);assert.equal(u.modifiers.attackRate,1.15);assert.equal(u.modifiers.speed,1.1);assert.equal(u.modifiers.damage,1.2);
 for(const [type,key,air] of [['light','punch',false],['heavy','kick',false],['airLight','punch',true],['airHeavy','kick',true]]){
  const base=['luffy','enel'].map(id=>{const c=CHARACTERS[id],m=c.combat.attacks[type];return c.animations[m.animation].frames.reduce((n,f)=>n+f.duration,0)/m.rate;}).reduce((a,b)=>a+b)/2;
  for(const transformed of [false,true]){
   const game=arena(id),[f]=game.fighters;
   if(transformed){f.ability.energy=100;tap(game,0,'ultimate');until(game,()=>f.ability.transform);}
   if(air){tap(game,0,'jump');steps(game,15);}
   tap(game,0,key);step(game);assert.equal(f.attack.key,type);
   assert(Math.abs(base/(f.attack.clock.duration/f.attack.clock.rate)-(transformed?1.0925:.95))<1e-10);
   assert.equal(f.animator.form,transformed?'rage-mode':null);
   assert(f.animator.frame.rageEyes.length>0);
  }
 }
 for(const [key,damage,gauge] of [['punch',80,5],['kick',140,7]])for(const transformed of [false,true]){
  const a=arena(),f=a.fighters[0],q=a.fighters[1];if(transformed){f.ability.energy=100;tap(a,0,'ultimate');until(a,()=>f.ability.transform);}
  place(a,500,594);tap(a,0,key);until(a,()=>q.hp<5000);assert.equal(5000-q.hp,Math.round(damage*(transformed?1.2:1)));assert.equal(f.ability.energy,transformed?0:gauge);
 }
 for(const other of ids)for(const reverse of [false,true])for(const transformed of [false,true]){
  const a=arena(other,reverse),[f,q]=a.fighters;
  if(transformed){f.ability.energy=100;tap(a,0,'ultimate');until(a,()=>f.ability.transform);}
  const start=a.time;tap(a,0,'heavy');let release=0,impact=0,elapsedMax=0;
  for(let i=0;i<460;i++){const t=a.time;step(a);if(f.attack&&a.time>t)elapsedMax=Math.max(elapsedMax,f.attack.elapsed);
   assert(a.projectiles.items.length<=1);for(const e of a.drainEvents()){if(e.kind==='projectileRelease'){release++;assert(Math.abs(a.time-start-1.00)<.018);assert.equal(e.direction,reverse?-1:1);assert.equal(f.attack.clock.index,5);assert.equal(f.animator.index,5);assert.equal(e.effect,'wrench');}if(e.kind==='projectileImpact')impact++;}
   if(!f.attack&&a.projectiles.items.length===0&&release)break;
  }
  assert.equal(release,1);assert.equal(impact,1);assert.equal(5000-q.hp,transformed?276:230);assert.equal(f.ability.energy,transformed?0:10);assert(Math.abs(elapsedMax-1.75)<.01);
 }
 console.log('PASS 16 Wrench Toss match/form/direction cases; exact 1.75s phase, frame-6 release, hit and gauge');
 // Visual-only renderer: verify every preparation pose, mirrored anchors, exact 2x
 // relative sprite size, shared flight center, reduced flash and impact/reset lifecycle.
 for(const reverse of [false,true])for(const transformed of [false,true]){
  const a=arena(id,reverse),[f]=a.fighters,view=new MitsosVFX(),calls=[],seen=new Set(),projection={scale:.77,offsetX:23,offsetY:44};
  if(transformed){f.ability.energy=100;tap(a,0,'ultimate');until(a,()=>f.ability.transform);}
  view.paint=(ctx,name,frame,x,y,direction,scale,opacity,p)=>{calls.push({name,frame,x,y,direction,scale,opacity,p});return true;};
  tap(a,0,'heavy');let hit=false,flight=false;
  for(let i=0;i<460;i++){
   step(a);const events=a.drainEvents();for(const e of events){view.event(e);if(e.kind==='projectileImpact')hit=true;}
   calls.length=0;view.charge(null,f,projection,{reducedFlash:true});
   const pose=f.animator.index,side=reverse?-1:1,anchors={2:[28,58],3:[26,54]};
   if(f.attack?.phase==='preparation'&&anchors[pose]){
    seen.add(pose);assert.equal(calls.length,1);const c=calls[0],k=N.scale*f.animator.scaleMultiplier,[x,y]=anchors[pose];
    assert.equal(c.name,'mechanic-sparks');assert.equal(c.direction,side);assert.equal(c.x,f.body.x+side*(x-f.animator.frame.pivot[0])*k);assert.equal(c.y,f.body.y+(y-f.animator.frame.pivot[1])*k);assert(c.opacity<=.30);
   }else assert.equal(calls.length,0,'ghost sparks with no visible held wrench');
   view.projectiles(null,a,projection,{reducedFlash:true});
   for(const item of a.projectiles.items){
    flight=true;const c=calls.find(x=>x.name==='wrench-projectile');const spark=calls.find(x=>x.name==='mechanic-sparks'&&x.x===item.x&&x.y===item.y);
    assert(c&&spark);assert.equal(c.scale,4);assert.equal(c.x,item.x);assert.equal(c.y,item.y);assert.equal(c.direction,side);assert.equal(spark.direction,side);assert.equal(spark.frame,c.frame);assert.equal(spark.opacity,.30);
    assert.equal(item.width,34);assert.equal(item.height,34);assert.equal(item.speed,500);assert.equal(item.range,600);
   }
   if(hit){assert(!calls.some(x=>x.name==='wrench-projectile'||x.name==='mechanic-sparks'));assert(calls.some(x=>x.name==='wrench-impact'));break;}
  }
  assert.equal(seen.size,2);assert(flight&&hit);view.reset();calls.length=0;view.projectiles(null,a,projection);assert.equal(calls.length,0);
 }
 console.log('PASS visual V1 exact 2x wrench dimensions, frame-local sparks both facings/base/Rage, projectile center, reduced flash, impact and reset');

 {const a=arena(id),[f,q]=a.fighters;a.input(1,'block',true);tap(a,0,'heavy');steps(a,360);assert.equal(q.hp,5000-Math.round(230*q.config.blockFactor));assert.equal(f.ability.energy,0);}
 {const a=arena(),[f,q]=a.fighters;place(a,120,1050);tap(a,0,'heavy');steps(a,420);assert.equal(q.hp,5000);assert.equal(f.ability.energy,0);}
 {const a=arena(id),[f,q]=a.fighters;place(a,500,595);tap(a,0,'heavy');steps(a,20);tap(a,1,'punch');until(a,()=>f.reaction);assert(!f.attack);steps(a,260);assert(!a.drainEvents().some(e=>e.kind==='projectileRelease'));}
 {const a=arena(id),[f,q]=a.fighters;tap(a,0,'heavy');tap(a,1,'heavy');until(a,()=>a.projectiles.items.length===2);until(a,()=>f.hp<5000&&q.hp<5000);assert.equal(f.hp,4770);assert.equal(q.hp,4770);a.restart();assert.equal(a.projectiles.items.length,0);}
 {const a=arena(id),[f,q]=a.fighters;f.ability.energy=100;tap(a,0,'ultimate');step(a);assert.equal(f.animator.current,'activation');until(a,()=>f.ability.transform);const start=a.time;assert.equal(f.animator.form,'rage-mode');place(a,500,595);tap(a,1,'punch');until(a,()=>f.hp<5000);assert.equal(5000-f.hp,68);assert.equal(f.ability.energy,0);until(a,()=>!f.ability.transform,1500);assert(Math.abs(a.time-start-10)<.01);assert.equal(f.animator.current,'return');assert.equal(f.ability.modifiers.damage,1);assert.equal(f.ability.energy,0);steps(a,100);assert.equal(f.animator.form,null);}
 {const a=arena(id),[f,q]=a.fighters;place(a,350,930);f.ability.energy=100;tap(a,0,'ultimate');until(a,()=>f.ability.transform);steps(a,990);tap(a,0,'heavy');until(a,()=>a.projectiles.items.length===1);assert.equal(a.projectiles.items[0].gaugeEligible,false);until(a,()=>!f.ability.transform);until(a,()=>q.hp<5000);assert.equal(q.hp,4724);assert.equal(f.ability.energy,0);}
 for(const transformed of [false,true]){
  const a=arena(id),[f]=a.fighters;if(transformed){f.ability.energy=100;tap(a,0,'ultimate');until(a,()=>f.ability.transform);}
  tap(a,0,'jump');const seen=new Set();for(let i=0;i<180;i++){step(a);seen.add(f.animator.current);if(transformed)assert.equal(f.animator.form,'rage-mode');}for(const id of ['jump','fall','landing','idle'])assert(seen.has(id),id);
 }
 console.log('PASS Rage Mode 10s, actual 95/109.25% attack rates, damage/defense, recovery, fall, late projectile gauge lock, block/miss/interruption/mirror');
 // Validate all transforms and all ordered matchups in every arena, with legal CPU inputs.
 for(const stage of window.ARENAS)for(const aId of ids)for(const bId of ids){
  const a=new CombatArena([CHARACTERS[aId],CHARACTERS[bId]],{presentation:false,world:stage.world,spawnPositions:stage.spawns.combat});
  for(const f of a.fighters)f.ability.energy=100;tap(a,0,'ultimate');tap(a,1,'ultimate');until(a,()=>a.fighters.every(f=>f.ability.transform));
  a.restart();for(const level of ['easy','normal','hard','expert']){
   a.setInputDriver(new window.MatchInputDriver(a,{mode:'spectate',difficulty:level,seed:1234}));
   for(let i=0;i<600;i++){step(a);assert(a.fighters.every(f=>f.hp>=0&&f.hp<=5000&&f.ability.energy>=0&&f.ability.energy<=100));}
   a.restart();
  }
 }
 console.log('PASS 128 ordered arena matchups, simultaneous ultimates, 512 CPU runs and rematches');
})().catch(err=>{console.error(err);process.exitCode=1;});
