const {spawnSync}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const suites=['frames','state-machine','physics','combat','abilities','transformations','transformation-combat','transformation-cinematic','selection','arenas','visual-proportions','cpu','match-flow','preview-logic','project-paths','audio','heavy-charge','nick-slayer','fluid-combat','mitsos','arena-expansion','arena-pack','combat-polish','aura-review','ultimate-audio','combat-hud','held-guard'];
let failures=0;
for(const suite of suites){
  console.log('\n=== '+suite+' ===');
  const r=spawnSync(process.execPath,[path.join(root,'tests',suite+'.cjs')],{cwd:root,stdio:'inherit'});
  if(r.status!==0){failures++;console.error('FAIL',suite,r.error||r.status);}
}
console.log((suites.length-failures)+'/'+suites.length+' suites passed');
if(failures)process.exitCode=1;

