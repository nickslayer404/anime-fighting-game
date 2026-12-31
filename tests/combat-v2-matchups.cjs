// Run from the repository root with node tests/combat-v2-matchups.cjs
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
// Each fighter faces all three opponents from both sides with three shared seeds.
const results={};for(const difficulty of ['easy','normal','hard','expert']){
const win=[0,0,0,0],moves={},totals=[0,0,0,0];let stalled=0,draws=0;
for(let seed=1;seed<=3;seed++)for(let i=0;i<4;i++)for(let j=0;j<4;j++){
 if(i===j)continue;
 let a=arena(i,j,390);a.setInputDriver(new env.MatchInputDriver(a,{mode:'spectate',difficulty,seed}));
 for(let n=0;n<120*90&&a.phase==='fight';n++)a.step(1/120);
 if(a.phase==='fight')stalled++;else if(a.winner!==null)win[[i,j][a.winner]]++;else draws++;
 for(let e of a.events)if(e.kind==='hit'){moves[e.attackKey]=(moves[e.attackKey]||0)+1;totals[[i,j][e.attacker]]+=e.damage}
}results[difficulty]={win,draws,stalled,moves,totals}}
console.log(ids,results)
