const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../dist'),window={},context=vm.createContext({window});
for(const p of ['src/animation.js','src/physics.js','src/abilities.js','src/combat.js','assets/characters/luffy/character.js','assets/characters/enel/character.js','assets/characters/luffy/abilities.js','assets/characters/enel/abilities.js','assets/characters/luffy/gear-second/form.js','assets/characters/enel/amaru/form.js','assets/characters/luffy/gear-second/combat/combat.js','assets/characters/enel/amaru/combat/combat.js'])vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context);
const {CombatArena,CHARACTERS}=window;
const create=()=>new CombatArena([CHARACTERS.luffy,CHARACTERS.enel],{presentation:false});
const tap=(a,p,k)=>{a.input(p,k,true);a.input(p,k,false)};
function steps(a,n=1){let events=[];for(let i=0;i<n;i++){a.advance(1000/120);events.push(...a.drainEvents());assert(!a.physics.snapshot().overlap);for(const c of a.fighters){assert(c.hp>=0&&c.hp<=5000);assert(c.ability.energy>=0&&c.ability.energy<=100);assert(Number.isFinite(c.body.x+c.body.y+c.body.vx+c.body.vy));if(c.ability.cast)assert(!c.attack&&!c.reaction);}}return events}
function until(a,fn,n=500){for(let i=0;i<n;i++){const e=steps(a).find(fn);if(e)return e;}throw new Error('Event timeout')}
function close(a,reverse=false){const [p,q]=a.physics.players;p.x=600-(p.halfWidth+q.halfWidth)/2;q.x=600+(p.halfWidth+q.halfWidth)/2;if(reverse)[p.x,q.x]=[q.x,p.x];a.physics.face()}
const near=(x,y,t=.00001)=>assert(Math.abs(x-y)<t,`${x} != ${y}`);
for(const i of [0,1]){
 const fresh=()=>{const a=create();close(a);return a;};
 let a=fresh(),p=a.fighters[i],q=a.fighters[1-i],u=p.ability;
 assert.equal(u.energy,0);steps(a,120);assert.equal(u.energy,0);
 tap(a,i,'ultimate');steps(a);assert(!u.cast);
 for(const [key,reward] of [['punch',5],['kick',7],['heavy',10]]){
   a=fresh();p=a.fighters[i];q=a.fighters[1-i];u=p.ability;tap(a,i,key);
   const hit=until(a,e=>e.kind==='hit');assert.equal(u.energy,reward);assert.equal(q.ability.energy,0);
   if(key==='heavy')assert.equal(hit.damage,i===0?200:250);
   steps(a,300);assert.equal(u.energy,reward);
   a=fresh();p=a.fighters[i];q=a.fighters[1-i];a.input(1-i,'block',true);steps(a);tap(a,i,key);
   until(a,e=>e.kind==='block');assert.equal(p.ability.energy,0);assert.equal(q.ability.energy,0);
 }
 a=create();p=a.fighters[i];q=a.fighters[1-i];p.body.x=i===0?120:1080;q.body.x=i===0?1080:120;a.physics.face();
 const cfg=p.ability.config.special.move.phases;tap(a,i,'heavy');steps(a);
 const first=p.attack;assert.equal(first.phase,'preparation');assert.equal(p.hitboxes().length,0);
 let phases=new Set(),ticks=0,phaseTicks={preparation:0,active:0,recovery:0};
 while(p.attack===first&&!first.clock.finished){phases.add(first.phase);phaseTicks[first.phase]++;if(first.phase!=='active')assert.equal(p.hitboxes().length,0);tap(a,i,'punch');tap(a,i,'kick');tap(a,i,'heavy');steps(a);ticks++;assert(ticks<400);}
 steps(a);assert(!p.attack);assert.equal(p.ability.energy,0);assert.equal(q.hp,5000);
 assert(phases.has('active')&&phases.has('recovery'));for(const phase of phases)near(phaseTicks[phase]/120,cfg[phase],2/120);near(ticks/120,cfg.preparation+cfg.active+cfg.recovery,2/120);
 steps(a,10);assert(!p.attack);tap(a,i,'heavy');steps(a);assert(!p.attack);
 near(p.specialUntil,(i===0?3:5)+1/120);
 while(a.time<p.specialUntil)steps(a);tap(a,i,'heavy');steps(a);assert(p.attack);
 a=fresh();p=a.fighters[i];q=a.fighters[1-i];tap(a,i,'heavy');steps(a,4);tap(a,1-i,'punch');until(a,e=>e.kind==='hit');assert(!p.attack&&p.reaction);assert.equal(p.ability.energy,0);
 for(const [action,reward] of [['punch',5],['kick',7]]){
   a=fresh();p=a.fighters[i];tap(a,i,'jump');tap(a,1-i,'jump');steps(a,6);tap(a,i,action);
   until(a,e=>e.kind==='hit');assert.equal(p.ability.energy,reward);
 }
 a=fresh();p=a.fighters[i];u=p.ability;u.energy=98;tap(a,i,'punch');until(a,e=>e.kind==='hit');assert.equal(u.energy,100);steps(a,200);
 tap(a,i,'ultimate');steps(a);assert(u.cast);assert.equal(u.energy,0);until(a,e=>e.kind==='transformStart');assert.equal(u.transform.duration,10);
 u.gain(100);assert.equal(u.energy,0);close(a);tap(a,i,'punch');until(a,e=>e.kind==='hit');assert.equal(u.energy,0);steps(a,100);tap(a,i,'ultimate');steps(a);assert(u.transform&&!u.cast);
 until(a,e=>e.kind==='transformEnd',1500);assert.equal(u.energy,0);assert(!u.transform);
 a.restart();assert.equal(u.energy,0);assert(!u.transform&&!u.cast);
 a.setTraining(true);a.setUnlimitedEnergy(true);assert.equal(u.energy,100);tap(a,i,'ultimate');until(a,e=>e.kind==='transformStart');assert.equal(u.energy,0);until(a,e=>e.kind==='transformEnd',1500);assert.equal(u.energy,100);
 console.log('PASS',p.body.character.id,'all gauge awards, blocks, heavy phases, spam, prep interruption, clamp, ultimate lock, expiration, reset and training');
}
const invalid=JSON.parse(JSON.stringify(CHARACTERS.luffy));invalid.abilities.special.move.active[0].frame=900;
assert.throws(()=>new CombatArena([invalid,CHARACTERS.enel],{presentation:false}),/Missing\/invalid special frame/);
for(const hz of [30,60,144,240]){
 const a=create();for(const p of a.fighters)p.ability.energy=100;tap(a,0,'ultimate');tap(a,1,'ultimate');
 for(let i=0;i<2*hz;i++)a.advance(1000/hz);assert(a.fighters.every(p=>p.ability.transform&&p.ability.energy===0));
 for(let i=0;i<10*hz;i++)a.advance(1000/hz);assert(a.fighters.every(p=>!p.ability.transform&&p.ability.energy===0));
}
console.log('PASS simultaneous transformations and fixed-step 30–240 Hz');
