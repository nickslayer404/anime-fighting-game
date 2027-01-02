// Run from the repository root with node tests/held-guard.cjs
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

for(let i=0;i<4;i++)for(const transformed of [false,true])for(const side of [0,1]){
 const game=arena(i,i,110),guard=game.fighters[side];
 if(transformed){
   guard.ability.energy=100;tap(game,'ultimate',side);run(game,850);
   assert(guard.ability.transform);
 }
 game.input(side,'block',true);run(game,1000);
 const pose=guard.animator.index;
 assert.equal(guard.animator.loop,false);
 assert.equal(pose,i===1&&!transformed?3:guard.animator.animation.frames.length-1);
 game.drainEvents();
 tap(game,'punch',1-side);
 for(let n=0;n<180;n++){
   game.step(1/120);
   assert(guard.guarding);
   assert.equal(guard.animator.current,'block');
   assert.equal(guard.animator.index,pose,ids[i]+' restarted on impact');
 }
 assert(game.drainEvents().some(e=>e.kind==='block'));
 game.input(side,'crouch',true);run(game,400);
 const held=guard.sprite().index;
 for(let n=0;n<125;n++){
   game.step(1/120);assert.equal(guard.sprite().key,'crouchBlock');assert.equal(guard.sprite().index,held);
 }
 game.input(side,'crouch',false);run(game,25);
 assert.equal(guard.animator.index,pose);
 game.input(side,'block',false);run(game,50);
 assert(!guard.guarding);assert.notEqual(guard.animator.current,'block');
 game.input(side,'block',true);run(game,10);assert.equal(guard.animator.index,0);
}
console.log('PASS standing and crouched guard held through impact, release and re-entry for both sides and all forms');
