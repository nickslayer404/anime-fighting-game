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
const {createCanvas,loadImage}=require('@napi-rs/canvas');
(async()=>{
 const root='dist/assets/characters/luffy/v23/';
 const images={};
 for(const file of fs.readdirSync(root)) images[root.slice(5)+file]=await loadImage(root+file);
 env.Image=class {set src(p){this.pic=images[p];this.naturalWidth=this.pic?.width;}};
 const match=arena(0,0,500), fighter=match.fighters[0], a=fighter.animator;
 const ctx=createCanvas(1400,600).getContext('2d');
 const draw=ctx.drawImage.bind(ctx);
 let calls=0;
 ctx.drawImage=(img,...args)=>{assert(img.pic);draw(img.pic,...args);calls++};
 for(const [path,img] of Object.entries(images)){
   const wide=path.endsWith('/special.webp'),w=wide?640:256,cols=wide?2:6;
   assert.equal(img.width,cols*w);
   for(let i=0;i<(wide?10:6);i++){
     ctx.clearRect(0,0,1400,600);
     draw(img,i%cols*w,Math.floor(i/cols)*256,w,256,0,0,w,256);
     assert(ctx.getImageData(0,0,w,256).data.some((v,j)=>j%4===3&&v>128));
   }
 }
 assert.equal(Object.keys(images).length,18);
 for(const action of ['punch','kick','special','ultimate']){
   match.restart();fighter.ability.energy=100;tap(match,action);run(match,60);
   for(const side of [1,-1]) a.draw(ctx,700,400,side,2.65,fighter.body);
 }
 assert.equal(calls,8);console.log('Luffy V2.3: 112 cells decoded and action renders in both directions passed');
})();
