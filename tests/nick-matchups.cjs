// Run from the repository root with node tests/nick-matchups.cjs normal 101 120
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const env={};env.window=env;vm.createContext(env);
for(const [,file] of fs.readFileSync('dist/index.html','utf8').matchAll(/src="([^"]+?\.js)/g)){
  if(!/^(assets\/characters\/|src\/(animation|physics|abilities|projectiles|combat|cpu)\.js)/.test(file)||file.includes('cinematic'))continue;
  vm.runInContext(fs.readFileSync('dist/'+file,'utf8'),env,{filename:file});
}
const ids=['luffy','enel','nick-slayer','mitsos'];
const arena=(i=0,j=1,d=105)=>new env.CombatArena([env.CHARACTERS[ids[i]],env.CHARACTERS[ids[j]]],{presentation:false,spawnPositions:[600-d/2,600+d/2]});
const run=(a,ms)=>{for(let n=0;n<Math.round(ms*.12);n++)a.step(1/120)};
const tap=(a,key,i=0)=>{a.input(i,key,true);a.input(i,key,false)};

const [level='normal',start='101',end='120']=process.argv.slice(2);
assert(['easy','normal','hard','expert'].includes(level));
assert(Number.isSafeInteger(+start)&&Number.isSafeInteger(+end)&&+end>=+start);
const results=[];
for(let seed=+start;seed<=+end;seed++)for(let other of [0,1,3])for(let side=0;side<2;side++){
 const a=arena(side?other:2,side?2:other,360);
 const drv=new env.MatchInputDriver(a,{mode:'spectate',difficulty:level,seed});a.setInputDriver(drv);
 for(let n=0;n<120*120&&a.phase==='fight';n++)a.step(1/120);
 const counts={};
 for(let e of a.events)if(e.kind==='hit'&&e.attacker===side)counts[e.attackKey]=(counts[e.attackKey]||0)+1;
 results.push({level,seed,side,other,win:a.phase==='fight'?'timeout':a.winner===null?'draw':a.winner===side?'win':'loss',hp:a.fighters[side].hp-a.fighters[1-side].hp,counts,stats:drv.controllers[side].stats});
}
for(const i of [0,1,3]){
 const games=results.filter(g=>g.other===i);
 console.log(level,ids[i],games.length,'games',
   games.filter(g=>g.win==='win').length,'wins',
   games.filter(g=>g.win==='draw').length,'draws',
   games.filter(g=>g.win==='timeout').length,'timeouts');
}