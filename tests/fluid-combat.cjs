const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../dist'),window={},context=vm.createContext({window});
for(const p of ['assets/characters/luffy/character.js','assets/characters/enel/character.js','assets/characters/nick-slayer/frames.js','assets/characters/nick-slayer/character.js',...['luffy','enel','nick-slayer'].map(x=>'assets/characters/'+x+'/abilities.js'),'src/animation.js','src/physics.js','src/abilities.js','src/projectiles.js','src/combat.js','assets/arenas/registry.js'])vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context);
const ids=Object.keys(window.CHARACTERS),step=(a,n=1)=>{for(let i=0;i<n;i++)a.advance(1000/120)},tap=(a,k,p=0)=>{a.input(p,k,true);a.input(p,k,false)},arena=id=>new window.CombatArena([window.CHARACTERS[id],window.CHARACTERS[id]],{presentation:false,spawnPositions:[300,900]});
for(const id of ids){
 for(const [key,expected] of [['punch',.9],['kick',.8],['heavy',.5],['block',.4],['ultimate',.7]]){
  for(const direction of ['left','right']){
   const a=arena(id),[f]=a.fighters;f.ability.energy=100;
   a.input(0,direction,true);if(key==='block')a.input(0,key,true);else tap(a,key);step(a);
   assert.equal(f.policy().speedScale,expected,id+' '+key);
   const x=f.body.x,attack=f.attack;step(a,5);assert(direction==='left'?f.body.x<x:f.body.x>x,id+' moving '+key);
   if(attack)assert.equal(f.attack,attack,'movement canceled attack');
   assert(!f.body.crouching);a.input(0,'jump',true);a.input(0,'crouch',true);step(a);assert(f.body.grounded,'action bypassed jump lock');assert.equal(f.body.crouching,key==='block');
  }
 }
 // Test all three phases with movement, one projectile event even with input spam.
 {const a=arena(id),[f]=a.fighters;tap(a,'heavy');a.input(0,'left',true);step(a);const attack=f.attack,phases=new Set();let releases=0;
 for(let n=0;n<300&&f.attack&&!attack.clock.finished;n++){phases.add(f.attack.phase);assert.equal(f.attack,attack);tap(a,'punch');tap(a,'heavy');step(a);releases+=a.drainEvents().filter(e=>e.kind==='projectileRelease').length;}
 assert.equal(phases.size,3);assert.equal(releases,id==='nick-slayer'?1:0);}
 // Incoming attacks during activation apply normal damage, not hitstun/lift.
 for(const lethal of [false,true]){
  const a=arena(id),[f,q]=a.fighters;f.ability.energy=100;f.body.x=500;q.body.x=500+f.body.halfWidth+q.body.halfWidth;a.physics.face();
  if(lethal)f.hp=1;tap(a,'ultimate');tap(a,'punch',1);
  let saw=false;for(let n=0;n<80;n++){step(a);if(f.hp<(lethal?1:5000)){saw=true;break;}}
  assert(saw,id+' no incoming contact');if(lethal){assert.equal(f.hp,0);assert.equal(a.matchState,'KO');assert(!f.ability.cast);}else{assert(f.ability.cast);assert(!f.reaction);assert.equal(f.body.vy,0);assert.equal(f.hp,5000-q.config.attacks.light.damage);assert.equal(f.ability.energy,0);step(a,100);assert(f.ability.transform);assert.equal(f.ability.transform.duration,10);}
 }
 {const a=arena(id),[f]=a.fighters;f.ability.energy=100;tap(a,'jump');step(a,8);assert(!f.body.grounded);const y=f.body.y;tap(a,'ultimate');a.input(0,'right',true);step(a);assert(f.ability.cast&&!f.body.grounded);step(a,6);assert(f.body.y<y&&f.body.x>300);step(a,150);assert(f.ability.transform&&f.body.grounded);}
 console.log('PASS',id,'moving attacks/block/ultimate both directions, recovery lock, armor damage + KO, airborne cast, phase events');
}
assert.equal(window.ARENAS.length,8);assert(!window.ARENAS.some(a=>a.id==='enies-lobby'));assert(window.ARENAS.some(a=>a.id==='dressrosa'));
const a=arena('nick-slayer'),[f]=a.fighters;a.input(0,'crouch',true);step(a,50);assert.equal(f.animator.current,'crouch');assert.equal(f.animator.index,3);a.input(0,'crouch',false);step(a,10);assert(f.animator.index<3);step(a,50);assert.equal(f.animator.current,'idle');
console.log('PASS crouch transition, hold and reverse; exactly eight stages');
