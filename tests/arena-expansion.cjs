const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {performance}=require('node:perf_hooks'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist'),out=process.env.ARENA_PREVIEW_DIR;
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(){const c=createCanvas(1,1),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
const window={},context=vm.createContext({window,Image:LocalImage,document:{createElement:canvas},console});
const scripts=['assets/characters/luffy/character.js','assets/characters/enel/character.js','assets/characters/nick-slayer/frames.js','assets/characters/nick-slayer/character.js','assets/characters/mitsos/frames.js','assets/characters/mitsos/character.js','assets/characters/luffy/abilities.js','assets/characters/enel/abilities.js','assets/characters/nick-slayer/abilities.js','assets/characters/mitsos/abilities.js','assets/characters/mitsos/vfx/manifest.js','assets/characters/nick-slayer/vfx/manifest.js','assets/characters/luffy/gear-second/form.js','assets/characters/enel/amaru/form.js','assets/characters/luffy/gear-second/combat/combat.js','assets/characters/enel/amaru/combat/combat.js','assets/characters/luffy/gear-second/cinematic/cinematic.js','assets/characters/enel/amaru/cinematic/cinematic.js','src/assets.js','src/animation.js','src/physics.js','src/abilities.js','src/projectiles.js','src/combat.js','src/physics-view.js','src/heavy-charge-view.js','src/nick-vfx.js','src/mitsos-vfx.js','src/ability-view.js','src/combat-view.js','assets/arenas/registry.js','src/stage.js'];
for(const p of scripts)vm.runInContext(fs.readFileSync(path.join(ROOT,p),'utf8'),context);
const tap=(a,p,k)=>{a.input(p,k,true);a.input(p,k,false)},step=(a,n=1)=>{for(let i=0;i<n;i++)a.advance(1000/120);},until=(a,fn,n=400)=>{for(let i=0;i<n&&!fn();i++)step(a);assert(fn(),'timeout');};
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const masters={
 onigashima:[1913,822,'03ccf209556fbc2f0000d2365bc5b27008833bb2dbbdd3e33d682ef72bcfbda0'],
 baratie:[1912,823,'122c31f687a83f25ae5cef12d765ab1de14e2a4933646cfe8bd393cc1dfddfa2'],
 thriller_bark:[1913,822,'2b54c7d508c86d3328a65958ffafa81f23bff1bcc46366dbe5db87e324596504']
};
function assertCoverage(renderer,p,arena){const a=renderer.camera.art,k=p.scale;
 assert(a.x*k+p.offsetX<=.001&&a.y*k+p.offsetY<=.001);
 assert((a.x+a.w)*k+p.offsetX>=renderer.camera.width-.001&&(a.y+a.h)*k+p.offsetY>=renderer.camera.height-.001);
 for(const f of arena.physics.players){assert(f.x*k+p.offsetX>=-.001&&f.x*k+p.offsetX<=renderer.camera.width+.001);assert(f.y*k+p.offsetY>=-.001&&f.y*k+p.offsetY<=renderer.camera.height+.001);}
}
(async()=>{
 const loader=new window.CharacterAssets();const roster=await Promise.all(Object.values(window.CHARACTERS).map(c=>loader.load(c)));assert.equal(roster.length,4);
 await Promise.all([window.NickVFX.load(loader),window.MitsosVFX.load(loader)]);
 const reg=new window.ArenaRegistry(window.ARENAS,()=>new LocalImage()),ids=reg.ids;assert.equal(ids.length,8);assert(!ids.includes('wano'));assert.equal(new Set(ids).size,8);
 for(const id of Object.keys(masters))assert(ids.includes(id));
 const screen=canvas();screen.width=960;screen.height=500;const ctx=screen.getContext('2d');
 let normal=0,transformed=0,aerial=0;const report=[];
 for(const id of ids){
  const asset=await reg.load(id),c=asset.config;
  const geometry=JSON.stringify(c.world);assert.equal(geometry,JSON.stringify(reg.get('skypiea').world));assert.equal(JSON.stringify(c.spawns),JSON.stringify(reg.get('skypiea').spawns));
  if(masters[id]){const [w,h,sha]=masters[id];assert.equal(asset.image.naturalWidth,w);assert.equal(asset.image.naturalHeight,h);assert.equal(hash(fs.readFileSync(path.join(ROOT,c.background))),sha);}
  const renderer=new window.StageRenderer(asset,960,500),cv=new window.CombatView(ctx,960,500);cv.stage=renderer;
  for(const p of roster)for(const q of roster){
   const a=new window.CombatArena([p,q],{presentation:false,world:c.world,spawnPositions:c.spawns.combat});
   const untouched=new window.CombatArena([p,q],{presentation:false});
   assert.equal(JSON.stringify(a.snapshot()),JSON.stringify(untouched.snapshot()));
   renderer.reset();cv.reset();let projection=renderer.draw(ctx,a.physics,16,{enabled:true});assertCoverage(renderer,projection,a);
   cv.draw(a,null,16,{environment:true,shakeStrength:0});normal++;
   // Real airborne attack state for each fighter and both forms; then verify the stage bounds.
   for(const form of [false,true]){
    a.restart();if(form){for(const f of a.fighters)f.ability.energy=100;tap(a,0,'ultimate');tap(a,1,'ultimate');until(a,()=>a.fighters.every(f=>f.ability.transform));transformed++;cv.draw(a,null,16,{environment:true,shakeStrength:0});}
    for(const i of [0,1]){tap(a,i,'jump');step(a,15);assert(!a.fighters[i].body.grounded);tap(a,i,'punch');step(a);assert.equal(a.fighters[i].attack?.key,'airLight');aerial++;step(a,100);}
    for(const x of [64,1136]){a.physics.players[0].x=x;a.physics.players[1].x=x===64?1136:64;a.physics.players[0].y=260;projection=renderer.draw(ctx,a.physics,16,{enabled:true});assertCoverage(renderer,projection,a);}
   }
  }
  if(masters[id]){
   const a=new window.CombatArena([roster[0],roster[3]],{presentation:false,world:c.world,spawnPositions:c.spawns.combat});
   renderer.reset();let before=JSON.stringify(a.snapshot());renderer.draw(ctx,a.physics,0,{enabled:false});const staticPixels=Buffer.from(ctx.getImageData(0,0,960,500).data);
   renderer.draw(ctx,a.physics,16,{enabled:true});const activePixels=Buffer.from(ctx.getImageData(0,0,960,500).data);assert(!activePixels.equals(staticPixels),'no VFX drawn '+id);
   let t=renderer.effects.time;renderer.draw(ctx,a.physics,250,{paused:true});assert.equal(renderer.effects.time,t);
   renderer.draw(ctx,a.physics,250,{enabled:false});assert.equal(renderer.effects.time,t);
   renderer.draw(ctx,a.physics,250,{reducedMotion:true});assert.equal(renderer.effects.time,t);
   assert.equal(JSON.stringify(a.snapshot()),before);
   renderer.reset();renderer.draw(ctx,a.physics,0,{enabled:false});const p0=Buffer.from(ctx.getImageData(0,0,960,500).data);
   for(let j=0;j<16;j++)renderer.draw(ctx,a.physics,250,{enabled:true,reducedFlash:true});
   const p1=Buffer.from(ctx.getImageData(0,0,960,500).data);assert(!p1.equals(p0));
   // Render-only microbenchmark, no simulation or image decode in the timed loop.
   const start=performance.now();for(let j=0;j<120;j++)renderer.draw(ctx,a.physics,1000/60,{enabled:true});const elapsed=(performance.now()-start)/120;
   for(const [w,h] of [[480,250],[1920,1000],[600,500],[1200,400]]){const r=new window.StageRenderer(asset,w,h);for(const reducedMotion of [false,true])assertCoverage(r,r.camera.update(a.physics,16,{reducedMotion}),a);}
   if(out){
    const dir=path.join(out,id);fs.mkdirSync(dir,{recursive:true});
    const pair=id==='baratie'?[roster[1],roster[2]]:[roster[0],roster[3]],game=new window.CombatArena(pair,{presentation:false,world:c.world,spawnPositions:c.spawns.combat});cv.reset();
    cv.draw(game,null,16,{environment:true,shakeStrength:0});fs.writeFileSync(path.join(out,id+'-normal.png'),screen.toBuffer('image/png'));
    for(const f of game.fighters)f.ability.energy=100;tap(game,0,'ultimate');tap(game,1,'ultimate');until(game,()=>game.fighters.every(f=>f.ability.transform));
    cv.draw(game,null,16,{environment:true,shakeStrength:0});fs.writeFileSync(path.join(out,id+'-ultimate.png'),screen.toBuffer('image/png'));
    // Actual Canvas engine at 12 FPS: normal-to-transform transition and movement.
    game.restart();cv.reset();for(let i=0;i<60;i++){if(i===10){for(const f of game.fighters)f.ability.energy=100;tap(game,0,'ultimate');tap(game,1,'ultimate');}if(i===27){tap(game,0,'jump');tap(game,1,'jump');}if(i===32){tap(game,0,'punch');tap(game,1,'kick');}step(game,10);cv.draw(game,null,1000/12,{environment:true,shakeStrength:0,reducedFlash:true});fs.writeFileSync(path.join(dir,String(i).padStart(3,'0')+'.png'),screen.toBuffer('image/png'));}
   }
   report.push({id,dimensions:Array.from(c.dimensions),msPerRender:Number(elapsed.toFixed(3)),sha:masters[id][2]});
  }
  console.log('PASS',id,'16 ordered matchups in normal and transformed forms, both players aerial attacks and corner camera coverage');
 }
 assert.equal(normal,128);assert.equal(transformed,128);assert.equal(aerial,512);
 console.log('PASS',normal,'normal +',transformed,'transformed matchups,',aerial,'aerial attacks; immutable master hashes, reduced motion/flash, pause, effects toggle and render-only state isolation');
 console.log('New arena render metrics',JSON.stringify(report));
})().catch(err=>{console.error(err);process.exitCode=1;});
