// Run from the repository root with node tests/combat-v2-render.cjs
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
const {createCanvas,loadImage}=require('@napi-rs/canvas');
for(const f of ['physics-view','ability-view','combat-view'])vm.runInContext(fs.readFileSync('dist/src/'+f+'.js','utf8'),env);
(async()=>{
const all={};
for(const owner of ids)for(const name of fs.readdirSync('dist/assets/characters/'+owner+'/combat-v2')){
 const file='assets/characters/'+owner+'/combat-v2/'+name,img=await loadImage('dist/'+file);
 assert.equal(img.width,1536);assert.equal(img.height,1280);all[file]=img;
}
const canvas=createCanvas(1200,625),ctx=canvas.getContext('2d'),view=new env.PhysicsView(ctx,1200,625);
let calls=0;
const seen=new Set(),baseDraw=ctx.drawImage.bind(ctx);
ctx.drawImage=(img,...args)=>{assert(img.bitmap);calls++;seen.add(img.bitmap);return baseDraw(img.bitmap,...args)};
env.Image=class {set src(p){this.bitmap=all[p];this.naturalWidth=all[p]?.width}};
for(let i=0;i<6;i++){
 const a=arena(i%4,i%4,380);
 const [left,right]=a.fighters;
 if(i>=4){left.ability.energy=right.ability.energy=100;tap(a,'ultimate');tap(a,'ultimate',1);run(a,850)}
 for(const key of ['powerStrike','sweep','uppercut','guardBreak','getUp','knockdown','crouchBlock']){
   for(const c of a.fighters){
     const skin=c.skin;
     c.attack=null;c.reaction=null;c.lowGuard=key==='crouchBlock';
     if(['guardBreak','getUp','knockdown'].includes(key))c.reaction={kind:key,elapsed:.12};
     else if(!c.lowGuard)c.attack={key,skin,age:.14,rate:1};
     const sprite=c.sprite();assert.equal(sprite.skin,skin);assert(sprite.image.bitmap);
   }
   ctx.clearRect(0,0,1200,625);view.draw(a.physics);
   const pixels=ctx.getImageData(0,0,1200,500).data;
   let one=0,two=0;
   for(let p=3;p<pixels.length;p+=4)if(pixels[p]>128){if(((p-3)/4)%1200<570)one++;else two++}
   assert(one>1000&&two>1000,skinName(i,key));
 }
}
function skinName(i,key){return i+' '+key}
assert.equal(seen.size,42);assert.equal(calls,84);
console.log('42 sheets rendered in both directions');
})();
