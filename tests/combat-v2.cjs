// Run from the repository root with node tests/combat-v2.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const env={};env.window=env;vm.createContext(env);
for(const [,file] of fs.readFileSync('dist/index.html','utf8').matchAll(/src="([^"]+?\.js)/g)){
  if(!/^(assets\/characters\/|src\/(animation|physics|abilities|projectiles|combat|cpu)\.js)/.test(file)||file.includes('cinematic'))continue;
  vm.runInContext(fs.readFileSync('dist/'+file,'utf8'),env,{filename:file});
}
const ids=['luffy','enel','nick-slayer','mitsos'];
const arena=(i=0,j=1,d=105)=>new env.CombatArena([env.CHARACTERS[ids[i]],env.CHARACTERS[ids[j]]],{presentation:false,spawnPositions:[380,380+d]});
const run=(a,ms)=>{for(let n=0;n<Math.round(ms*.12);n++)a.step(1/120)};
const tap=(a,key,i=0)=>{a.input(i,key,true);a.input(i,key,false)};
for(let i=0;i<4;i++){
  const a=arena(i,1,136),[c,d]=a.fighters;
  tap(a,'special');run(a,65);tap(a,'kick',1);run(a,240);
  assert(c.hp<5000&&c.pendingStrike);
  run(a,1650);assert.equal(d.hp,5000-[200,250,200,230][i]);
  assert.equal(c.specialUntil-1/120,[3,5,3.5,4][i]);
  tap(a,'special');run(a,30);assert(!c.attack);
  tap(a,'punch');run(a,30);assert.equal(c.attack.key,'light');
  a.restart();assert.equal(c.specialUntil,0);
  c.ability.energy=100;tap(a,'ultimate');run(a,850);tap(a,'powerStrike');run(a,620);
  assert.equal(c.sprite().key,'powerStrike');
  assert.equal(d.hp,5000-[305,350,319,390][i]);
  assert.equal(d.reaction.kind,'knockdown');
  run(a,1500);assert(!d.reaction&&!d.invulnerable);
}
for(let i=0;i<4;i++){
  const a=arena(i,1,104),[c,d]=a.fighters;
  for(const key of ['punch','punch','uppercut','jump','punch','kick']){
    a.input(0,'crouch',key==='uppercut');
    tap(a,key==='uppercut'?'punch':key);
    run(a,16);
    if(key!=='jump')for(let j=0;j<68&&!c.attack?.confirmed;j++)run(a,8);
    run(a,60);
  }
  assert.equal(c.combo.count,5);assert.equal(d.reaction.kind,'knockdown');
  const hits=a.events.filter(e=>e.kind==='hit');
  assert.equal(hits.length,5);
  assert.equal(hits[1].damage,Math.round(hits[0].damage*.85));
  assert.equal(hits[4].damage,Math.round([108,114,115,125][i]*.55));
}
for(const [key,high,low] of [['punch','block',undefined],['kick','block','block'],['sweep','hit','block'],['powerStrike','block','hit']]){
  for(const crouch of [false,true]){
    const a=arena();a.input(1,'block',true);a.input(1,'crouch',crouch);
    if(key==='sweep')a.input(0,'crouch',true);
    tap(a,key==='sweep'?'kick':key);run(a,550);
    assert.equal(a.events[0]?.kind,crouch?low:high);
  }
}
{
  const a=arena(),d=a.fighters[1];a.input(1,'block',true);
  for(let n=0;n<4;n++){tap(a,'kick');run(a,570);}
  assert.equal(d.reaction.kind,'guardBreak');assert.equal(d.reaction.duration,1);
  run(a,1000);assert(!d.reaction);tap(a,'kick');run(a,600);assert.equal(d.guardHits,1);
  run(a,1600);assert.equal(d.guardHits,0);
}
{
  const a=arena(0,0);tap(a,'punch');tap(a,'punch',1);run(a,200);
  assert(a.fighters.every(c=>c.hp===4936));
}
{
  const a=arena(1,0,800);tap(a,'special');run(a,1300);assert.equal(a.fighters[1].hp,4750);
  a.restart();tap(a,'kick');run(a,225);tap(a,'jump');run(a,50);assert(a.fighters[0].body.grounded);
}
for(let difficulty of ['easy','normal','hard','expert'])for(let i=0;i<4;i++){
 let a=arena(i,(i+1)%4,390);let drv=new env.MatchInputDriver(a,{mode:'spectate',difficulty});a.setInputDriver(drv);
 for(let n=0;n<120*90&&a.phase==='fight';n++){a.step(1/120);if(!(n%12)){a.snapshot();for(const f of a.fighters){assert(Number.isFinite(f.body.x));f.sprite()}}}
 assert(a.events.filter(e=>e.kind==='hit').length>5);assert(a.fighters.every(f=>Number.isFinite(f.hp)));
}
console.log('Combat V2 checks passed, including 16 CPU simulations.');
