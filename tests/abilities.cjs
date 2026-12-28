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
 let a=create(),p=a.fighters[i],q=a.fighters[1-i],u=p.ability,c=u.config;
 assert.equal(u.energy,25);assert(u.snapshot(a.time).special.ready);assert(!u.snapshot(a.time).ultimate.ready);
 steps(a,120);near(u.energy,25+c.energy.regen);
 u.energy=0;tap(a,i,'special');assert(!steps(a).some(e=>e.kind==='ability'));assert.equal(u.snapshot(a.time).feedback,'energy');assert(!p.attack);
 tap(a,i,'ultimate');steps(a);assert(!u.cast);
 // Successful special spends precisely 25, only creates contacts on authored active frames, never duplicate damage.
 a=create();p=a.fighters[i];q=a.fighters[1-i];u=p.ability;c=u.config;u.energy=50;close(a,true);
 a.input(i,'special',true);let ev=steps(a);assert.equal(ev.find(e=>e.kind==='ability').name,c.special.name);near(u.energy,25+c.energy.regen/120);assert.equal(p.attack.key,'special');
 assert.equal(p.hitboxes().length,0);assert.equal(q.hp,5000);
 const hit=until(a,e=>e.kind==='hit');assert.equal(hit.damage,c.special.move.damage);assert.equal(hit.effect,c.special.effect);assert.equal(q.hp,5000-hit.damage);assert(p.hitboxes().length);
 const hp=q.hp;assert(!steps(a,100).some(e=>e.kind==='hit'));assert.equal(q.hp,hp);
 // Cooldown enforced even with full energy, and holding the key cannot repeat after cooldown.
 u.energy=100;a.input(i,'special',true);assert(!steps(a,240).some(e=>e.kind==='ability'));assert.equal(u.energy,100);a.input(i,'special',false);
 tap(a,i,'special');assert(steps(a).some(e=>e.kind==='ability'));assert(u.energy<80);
 // Explicit cooldown fresh press (outside animation recovery, inside independently configured cooldown).
 a=create();p=a.fighters[i];u=p.ability;c=u.config;u.energy=100;tap(a,i,'special');steps(a);
 while(p.attack||a.time<p.cooldownUntil)steps(a);
 assert(a.time<u.cooldowns.special);let before=u.energy;tap(a,i,'special');assert(!steps(a).some(e=>e.kind==='ability'));assert.equal(u.snapshot(a.time).feedback,'cooldown');assert(u.energy>=before);
 // Block interaction and bounded range/mirroring.
 a=create();p=a.fighters[i];q=a.fighters[1-i];u=p.ability;c=u.config;close(a);a.input(1-i,'block',true);steps(a);tap(a,i,'special');let block=until(a,e=>e.kind==='block');assert.equal(block.damage,Math.round(c.special.move.damage*q.config.blockFactor));
 a=create();p=a.fighters[i];q=a.fighters[1-i];u=p.ability;c=u.config;p.body.x=150;q.body.x=1050;a.physics.face();tap(a,i,'special');assert(!steps(a,220).some(e=>e.kind==='hit'));assert.equal(q.hp,5000);
 // Normal hits and blocks earn energy beyond passive regen; special attacker receives no hit reward.
 a=create();p=a.fighters[i];q=a.fighters[1-i];u=p.ability;c=u.config;close(a);tap(a,i,'light');until(a,e=>e.kind==='hit');
 near(u.energy,25+a.time*c.energy.regen+c.energy.hitReward);near(q.ability.energy,25+a.time*q.ability.config.energy.regen+q.ability.config.energy.takenReward);
 // Ultimate activation, conflicting commands blocked, movement/attack modifiers, expiration.
 a=create();p=a.fighters[i];q=a.fighters[1-i];u=p.ability;c=u.config;u.energy=100;
 a.input(i,'ultimate',true);assert(steps(a).some(e=>e.kind==='ability'&&e.slot==='ultimate'));assert.equal(u.energy,0);assert(u.cast);assert(!u.transform);
 tap(a,i,'special');steps(a);assert(!p.attack);assert.equal(u.snapshot(a.time).feedback,'busy');
 until(a,e=>e.kind==='transformStart');assert.equal(u.transform.name,c.ultimate.name);near(u.snapshot(a.time).transform.remaining,c.ultimate.duration);
 assert.equal(u.modifiers.speed,c.ultimate.modifiers.speed);
 const dir=i===0?'left':'right';a.input(i,dir,true);steps(a,24);near(Math.abs(p.body.vx),p.body.config.walkSpeed*c.ultimate.modifiers.speed);a.input(i,dir,false);steps(a,30);
 close(a);tap(a,i,'light');const boosted=until(a,e=>e.kind==='hit');assert.equal(boosted.damage,Math.round(p.config.attacks.light.damage*c.ultimate.modifiers.damage));
 assert.equal(p.animator.rate,p.config.attacks.light.rate*c.ultimate.modifiers.attackRate);
 // Special is usable during the transformation once free; ultimate cannot stack even at 100.
 steps(a,150);u.energy=100;tap(a,i,'ultimate');steps(a);assert(u.transform);assert.equal(u.energy,100);a.input(i,'ultimate',false);tap(a,i,'ultimate');steps(a);assert.equal(u.snapshot(a.time).feedback,'transformed');
 const end=until(a,e=>e.kind==='transformEnd',1200);assert.equal(end.name,c.ultimate.name);assert.equal(u.transform,null);assert.equal(u.modifiers.speed,1);
 a.input(i,'ultimate',false);a.input(i,dir,true);steps(a,24);near(Math.abs(p.body.vx),p.body.config.walkSpeed);a.input(i,dir,false);
 // Reset and training modes.
 a.restart();assert.equal(u.energy,25);assert(!u.cast&&!u.transform);assert.equal(u.cooldowns.special,0);assert.equal(u.cooldowns.ultimate,0);
 a.setUnlimitedEnergy(true);assert(!a.unlimitedEnergy);a.setTraining(true);a.setUnlimitedEnergy(true);assert(a.unlimitedEnergy);
 tap(a,i,'ultimate');steps(a);assert(u.cast&&u.energy===100);until(a,e=>e.kind==='transformStart');assert(u.transform);a.restart();assert.equal(u.energy,100);assert(!u.cast&&!u.transform);
 a.setTraining(false);assert(!a.unlimitedEnergy);assert.equal(u.energy,25);assert(!u.transform);
 // Casting interrupted by regular hit without restoring cost.
 a=create();p=a.fighters[i];q=a.fighters[1-i];u=p.ability;c=u.config;u.energy=100;close(a);tap(a,i,'ultimate');steps(a);tap(a,1-i,'light');until(a,e=>e.kind==='hit');assert(!u.cast&&!u.transform);assert(u.energy<20);assert.equal(u.snapshot(a.time).feedback,'interrupted');assert(!steps(a,150).some(e=>e.kind==='transformStart'));
 console.log('PASS',p.body.character.id,'energy gauge/regeneration/rewards, cost, insufficient energy, active frames, range/block/mirror, cooldown, held keys, transformation/no stacking, modifiers, expiration, interruption, training/reset');
}
// Defensive modifier, freeze during hit-stop, KO ends transformations and restores normal next round.
for(const i of [0,1]){
 const a=create(),p=a.fighters[i],q=a.fighters[1-i],u=p.ability;
 u.energy=100;tap(a,i,'ultimate');until(a,e=>e.kind==='transformStart');close(a);
 tap(a,1-i,'light');const hit=until(a,e=>e.kind==='hit');
 assert.equal(hit.damage,Math.round(q.config.attacks.light.damage*u.config.ultimate.modifiers.defense));
 const e=u.energy,remaining=u.snapshot(a.time).transform.remaining;steps(a,2);assert.equal(u.energy,e);assert.equal(u.snapshot(a.time).transform.remaining,remaining);
 assert(u.transform);p.hp=0;a.endRound();assert(!u.transform);assert.equal(u.modifiers.speed,1);a.restart();
 assert.equal(u.energy,25);assert.equal(u.cooldowns.ultimate,0);assert(!u.transform);
}
console.log('PASS defense modifier, hit-stop freezes energy and duration, KO clears transformation');
// Local multiplayer simultaneous activation, targeted strike is locked at casting point.
let a=create();a.setTraining(true);a.setUnlimitedEnergy(true);tap(a,0,'ultimate');tap(a,1,'ultimate');assert.equal(steps(a).filter(e=>e.kind==='ability').length,2);steps(a,90);assert(a.fighters.every(p=>p.ability.transform));a.restart();
tap(a,1,'special');steps(a);let p=a.fighters[1],target=p.attack.ability.targetX;a.input(0,'left',true);steps(a,18);assert.equal(p.attack.ability.targetX,target);
a.input(0,'left',false);assert.equal(a.fighters[0].hp,5000);a.restart();
console.log('PASS simultaneous 2P ultimates, fixed telegraph target, round reset');
const invalid=JSON.parse(JSON.stringify(CHARACTERS.luffy));invalid.abilities.special.move.active[0].frame=900;
assert.throws(()=>new CombatArena([invalid,CHARACTERS.enel],{presentation:false}),/Missing\/invalid special frame/);
const missing=JSON.parse(JSON.stringify(CHARACTERS.enel));missing.abilities.ultimate.pose.frames=[900];assert.throws(()=>new CombatArena([CHARACTERS.luffy,missing],{presentation:false}),/Invalid ultimate\/pose/);
console.log('PASS missing asset references rejected');

// Stress the modular ability integration with both controllers, including random requests.
a=create();a.setTraining(true);a.setUnlimitedEnergy(true);let seed=61802;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),actions=['left','right','jump','crouch','light','heavy','block','special','ultimate'];
for(let i=0;i<12000;i++){if(i%7===0)a.input(Math.floor(rnd()*2),actions[Math.floor(rnd()*actions.length)],rnd()>.42);if(i%1100===0)a.restart();steps(a);assert(a.fighters.every(p=>p.ability.energy===100));}
console.log('PASS 12,000 randomized ability/physics/combat steps and resets');
function replay(hz){const a=create();a.setTraining(true);a.setUnlimitedEnergy(true);tap(a,0,'ultimate');tap(a,1,'ultimate');for(let i=0;i<2*hz;i++)a.advance(1000/hz);return a.snapshot();}
const baseline=replay(60);for(const hz of [30,144,240]){const next=replay(hz);for(let i=0;i<2;i++){near(next.players[i].ability.energy,baseline.players[i].ability.energy);near(next.players[i].ability.transform.remaining,baseline.players[i].ability.transform.remaining);near(next.players[i].ability.ultimate.cooldown,baseline.players[i].ability.ultimate.cooldown);}}
console.log('PASS fixed-step energy and transformation timing at 30, 60, 144, 240 Hz');
