const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../dist'),window={},context=vm.createContext({window});
for(const p of ['src/animation.js','src/physics.js','src/abilities.js','src/combat.js','assets/characters/luffy/character.js','assets/characters/enel/character.js','assets/characters/luffy/abilities.js','assets/characters/enel/abilities.js','assets/characters/luffy/gear-second/form.js','assets/characters/enel/amaru/form.js','assets/characters/luffy/gear-second/combat/combat.js','assets/characters/enel/amaru/combat/combat.js'])vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context);
const {CombatArena,CombatGeometry,CHARACTERS}=window;
const create=()=>new CombatArena([CHARACTERS.luffy,CHARACTERS.enel],{presentation:false});
const tap=(a,p,k)=>{k=({light:'punch',heavy:'kick',special:'heavy'}[k]||k);a.input(p,k,true);a.input(p,k,false)};
function close(a,reverse=false){const [p,q]=a.physics.players;p.x=600-(p.halfWidth+q.halfWidth)/2;q.x=600+(p.halfWidth+q.halfWidth)/2;if(reverse)[p.x,q.x]=[q.x,p.x];a.physics.face();}
function step(a,n=1){let events=[];for(let i=0;i<n;i++){a.advance(1000/120);events.push(...a.drainEvents());assert(!a.physics.snapshot().overlap);for(const c of a.fighters){assert(c.hp>=0&&c.hp<=5000);assert(Number.isFinite(c.body.x+c.body.y+c.body.vx+c.body.vy));}}return events}
function awaitEvent(a, kind='hit', max=180){for(let i=0;i<max;i++){const e=step(a).find(e=>e.kind===kind);if(e)return e;}throw new Error('No '+kind+' within '+max+' ticks')}
for(const i of [0,1]){
 let a=create();close(a);let p=a.fighters[i],q=a.fighters[1-i];
 tap(a,i,'light');step(a,3);assert.equal(q.hp,5000);assert.equal(p.hitboxes().length,0);
 const hit=awaitEvent(a);assert.equal(hit.damage,p.config.attacks.light.damage);assert(p.hitboxes().length);assert.equal(q.hp,5000-hit.damage);assert.equal(q.stateName,'hit');
 const frozen=a.time,x=q.body.x;step(a,2);assert.equal(a.time,frozen);assert.equal(q.body.x,x);
 assert(!step(a,120).some(e=>e.kind==='hit'));assert.equal(q.hp,5000-hit.damage);
 a=create();p=a.fighters[i];q=a.fighters[1-i];tap(a,i,'light');assert(!step(a,100).some(e=>e.kind==='hit'));assert.equal(q.hp,5000);
 // Held input never auto-repeats, and the non-chain cooldown is respected.
 close(a);a.input(i,'punch',true);awaitEvent(a);assert(!step(a,100).some(e=>e.kind==='hit'));a.input(i,'punch',false);close(a);
 tap(a,i,'heavy');const heavy=awaitEvent(a);assert.equal(heavy.damage,p.config.attacks.heavy.damage);assert(q.body.vx*p.body.facing>0);assert(q.body.vy<0);
 step(a,100);
 // Block chip, guard direction, nonlethal chip and release.
 a=create();close(a,true);p=a.fighters[i];q=a.fighters[1-i];a.input(1-i,'block',true);step(a,2);assert(q.guarding);
 tap(a,i,'light');const guard=awaitEvent(a,'block');assert.equal(guard.damage,Math.round(p.config.attacks.light.damage*q.config.blockFactor));assert.equal(q.hp,5000-guard.damage);assert(!q.reaction);
 step(a,100);q.hp=1;close(a,true);tap(a,i,'heavy');awaitEvent(a,'block');assert.equal(q.hp,1);a.input(1-i,'block',false);step(a,100);assert(!q.guarding);
 // Air attacks with both characters jumping at the same time.
 for(const type of ['light','heavy']){a=create();close(a);p=a.fighters[i];q=a.fighters[1-i];tap(a,i,'jump');tap(a,1-i,'jump');step(a,6);assert(!p.body.grounded);tap(a,i,type);step(a,1);assert.equal(p.attack.key,type==='light'?'airLight':'airHeavy');assert.equal(awaitEvent(a).damage,p.attack.move.damage);}
 // True buffered 3-hit chain, no teleporting during the chain.
 a=create();close(a);p=a.fighters[i];q=a.fighters[1-i];tap(a,i,'light');
 const e1=awaitEvent(a);tap(a,i,'light');const e2=awaitEvent(a);tap(a,i,'heavy');const e3=awaitEvent(a);
 assert.equal(e1.combo,1);assert.equal(e2.combo,2);assert.equal(e3.combo,3);
 assert.equal(e2.damage,Math.round(p.config.attacks.light.damage*(1-p.config.comboScaleStep)));
 assert.equal(e3.damage,Math.round(p.config.attacks.heavy.damage*(1-2*p.config.comboScaleStep)));
 assert.equal(q.hp,5000-e1.damage-e2.damage-e3.damage);assert.equal(p.combo.count,3);
 step(a,200);assert.equal(p.combo.count,0);
 // Recovery has an invulnerable period, and active overlapping boxes cannot damage during it.
 a=create();close(a);p=a.fighters[i];q=a.fighters[1-i];tap(a,i,'light');awaitEvent(a);
 for(let j=0;j<120&&!q.invulnerable;j++)step(a);assert(q.invulnerable>0);
 close(a);p.begin('light',a.time);p.animator.seek(p.attack.move.active[0].frame);
 const hp=q.hp;assert(p.hitboxes().some(b=>CombatGeometry.overlap(b,q.hurtbox())));assert.equal(step(a,1).length,0);assert.equal(q.hp,hp);
 step(a,80);assert.equal(q.invulnerable,0);
 // KO, victory/defeat, restart and training.
 a=create();close(a);p=a.fighters[i];q=a.fighters[1-i];q.hp=p.config.attacks.light.damage;tap(a,i,'light');awaitEvent(a);
 assert.equal(a.phase,'ko');assert.equal(a.winner,i);assert.equal(p.stateName,'victory');assert.equal(q.stateName,'defeat');assert.equal(q.hp,0);
 tap(a,1-i,'heavy');step(a,100);assert.equal(p.hp,5000);
 a.restart();assert.equal(a.phase,'fight');assert.equal(a.round,2);assert(a.fighters.every(c=>c.hp===5000&&!c.attack));
 a.setTraining(true);close(a);tap(a,i,'light');awaitEvent(a);assert(a.fighters.every(c=>c.hp===5000));assert.equal(a.phase,'fight');
 console.log('PASS',p.body.character.id,'startup/active/recovery, whiff, one-hit, cooldown, hit-stop, heavy lift, mirrored block/chip, aerial light/heavy, 3-hit buffered combo/scaling, recovery invulnerability, KO/restart/training.');
}
// A whiffed attack still enforces a cooldown; a freshly buffered input can execute afterward.
for(const i of [0,1]){
 const a=create(),p=a.fighters[i];tap(a,i,'heavy');
 for(let n=0;n<160&&(!p.cooldownUntil||p.attack);n++)step(a);
 assert(p.cooldownUntil>a.time&&!p.attack);tap(a,i,'light');step(a);
 assert.equal(p.attack,null);assert(p.queue);
 for(let n=0;n<100&&!p.attack;n++)step(a);
 assert(p.attack);assert(a.time>=p.cooldownUntil-1e-8);
 a.restart();close(a);tap(a,i,'jump');tap(a,i,'light');step(a);
 assert.equal(p.attack.key,'airLight');assert(!p.body.grounded);
}
console.log('PASS explicit cooldown, buffered attack after cooldown, simultaneous jump + attack');
// A future character with a missing authored combat frame must be rejected, never silently replaced.
{
 const invalid=JSON.parse(JSON.stringify(CHARACTERS.luffy));invalid.combat.attacks.light.active[0].frame=999;
 assert.throws(()=>new CombatArena([invalid,CHARACTERS.enel],{presentation:false}),/Invalid hitbox\/frame/);
 const missing=JSON.parse(JSON.stringify(CHARACTERS.enel));missing.combat.reactionFrames.heavy=[999];
 assert.throws(()=>new CombatArena([CHARACTERS.luffy,missing],{presentation:false}),/Missing reaction frames/);
}
console.log('PASS missing attack/reaction frames rejected');
// Simultaneous hits produce a double KO, independent of player order.
let a=create();close(a);for(const p of a.fighters){p.hp=1;p.begin('light',a.time);p.animator.seek(p.attack.move.active[0].frame);}
const trade=step(a);assert.equal(trade.filter(e=>e.kind==='hit').length,2);assert.equal(a.phase,'ko');assert.equal(a.winner,null);
console.log('PASS simultaneous trade / double KO');
(function(){
 function replay(hz){const a=create();close(a);tap(a,0,'light');for(let i=0;i<hz;i++)a.advance(1000/hz);return a.snapshot();}
 const baseline=replay(60);for(const hz of [30,144,240]){const next=replay(hz);for(let i=0;i<2;i++)for(const k of ['hp','x','y','vx','vy'])assert(Math.abs(next.players[i][k]-baseline.players[i][k])<1e-6);}
})();
console.log('PASS fixed-step combat at 30, 60, 144, 240 Hz');
a=create();let seed=3319;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),actions=['left','right','jump','crouch','punch','kick','block'];
for(let i=0;i<12000;i++){if(a.phase==='ko')a.restart();if(i%5===0)a.input(Math.floor(rand()*2),actions[Math.floor(rand()*actions.length)],rand()>.42);step(a);}
console.log('PASS 12,000 random combat steps: health bounds, finite physics and no pushbox overlap');
