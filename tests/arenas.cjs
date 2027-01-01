const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist');
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(){const c=createCanvas(1,1),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
const window={},context=vm.createContext({window,Image:LocalImage,document:{createElement:canvas},console});
const chars=['luffy','enel'],forms=['gear-second','amaru'],expected={activation:8,victory:6,defeat:6,return:8};
for(const [i,c] of chars.entries())for(const p of ['character.js','abilities.js',forms[i]+'/form.js',forms[i]+'/combat/combat.js',forms[i]+'/cinematic/cinematic.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'assets/characters',c,p),'utf8'),context);
for(const p of ['assets','animation','physics','abilities','combat','ability-view'])vm.runInContext(fs.readFileSync(path.join(ROOT,'src',p+'.js'),'utf8'),context);
for(const f of ['assets/arenas/registry.js','src/stage.js','src/physics-view.js','src/combat-view.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),context);
const tap=(a,p,k)=>{k=({light:'punch',heavy:'kick',special:'heavy'}[k]||k);a.input(p,k,true);a.input(p,k,false)};
function steps(a,n=1,fn=()=>{}){for(let i=0;i<n;i++){a.advance(1000/120);a.drainEvents();fn();}}
const alpha=(c)=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
function visible(data){let n=0;for(let i=3;i<data.length;i+=4)if(data[i]>=32)n++;return n;}
(async()=>{
 const loader=new window.CharacterAssets();const roster=await Promise.all(Object.values(window.CHARACTERS).map(c=>loader.load(c)));
 const registry=new window.ArenaRegistry(window.ARENAS,()=>new LocalImage());
 assert.equal(registry.ids.length,8);assert.equal(registry.random(()=>0),'skypiea');assert.equal(registry.random(()=>.999),'thriller_bark');
 const ids=registry.ids,report=[],outdir=process.env.FRAME_CHECK_DIR;
 const composite=createCanvas(960,4*270),cc=composite.getContext('2d');cc.fillStyle='#141820';cc.fillRect(0,0,960,1080);
 const close=a=>{const [p,q]=a.physics.players;p.x=600-(p.halfWidth+q.halfWidth)/2;q.x=600+(p.halfWidth+q.halfWidth)/2;a.physics.face();};
 const projections=(renderer,a,p)=>{const r=renderer.camera.art,k=p.scale;assert(r.x*k+p.offsetX<=.001);assert(r.y*k+p.offsetY<=.001);assert((r.x+r.w)*k+p.offsetX>=renderer.camera.width-.001);assert((r.y+r.h)*k+p.offsetY>=renderer.camera.height-.001);assert(p.zoom>=.65-1e-8&&p.zoom<=1.18+1e-8);for(const f of a.physics.players){const x=f.x*k+p.offsetX,y=f.y*k+p.offsetY;assert(x>=-.001&&x<=renderer.camera.width+.001,'fighter root outside view');assert(y>=-.001&&y<=renderer.camera.height+.001,'fighter feet outside view');}};
 let combinations=0;
 for(const [index,id] of ids.entries()){
  const begin=performance.now(),asset=await registry.load(id),c=asset.config,art=window.stageArt(c);
  assert.equal(asset.image.naturalWidth,c.dimensions[0]);assert.equal(asset.image.naturalHeight,c.dimensions[1]);
  const thumb=await loadImage(path.join(ROOT,c.thumbnail));assert.equal(thumb.width,800);assert.equal(thumb.height,450);assert(Math.abs(art.y+c.groundPixel*art.h/c.dimensions[1]-c.world.ground)<1e-8);
  assert.equal(await registry.load(id),asset);assert(registry.cache.size<=2);
  const stageCanvas=canvas();stageCanvas.width=960;stageCanvas.height=500;const ctx=stageCanvas.getContext('2d'),renderer=new window.StageRenderer(asset,960,500);
  let frameCount=0;
  for(const p of roster)for(const q of roster){
   const a=new window.CombatArena([p,q],{presentation:false,world:c.world,spawnPositions:c.spawns.combat}),baseline=new window.CombatArena([p,q],{presentation:false});
   assert.equal(a.fighters[0].body.x,420);assert.equal(a.fighters[1].body.x,780);assert.deepEqual(JSON.parse(JSON.stringify(a.snapshot())),JSON.parse(JSON.stringify(baseline.snapshot())));
   const cv=new window.CombatView(ctx,960,500);cv.stage=renderer;renderer.reset();
   // Projection and stage effects are presentation only, tick-by-tick equality.
   for(const game of [a,baseline]){close(game);tap(game,0,'light');}
   for(let j=0;j<90;j++){for(const game of [a,baseline])game.advance(1000/120);assert.equal(JSON.stringify(a.snapshot()),JSON.stringify(baseline.snapshot()));assert.equal(JSON.stringify(a.drainEvents()),JSON.stringify(baseline.drainEvents()));if(j%15===0){const pr=renderer.draw(ctx,a.physics,16,{enabled:true});projections(renderer,a,pr);frameCount++;}}
   assert(a.fighters[1].hp<5000);
   a.restart();for(const f of a.fighters)f.ability.energy=100;tap(a,0,'ultimate');tap(a,1,'ultimate');steps(a,90);assert(a.fighters.every(f=>f.ability.transform));assert.notEqual(a.fighters[0].ability.transform,a.fighters[1].ability.transform);
   // Near corners and airborne, including wide special art, check coverage.
   for(const x of [-204,64,300,600,900,1136,1404]){
     a.physics.players[0].x=x;a.physics.players[1].x=x===1404?-204:Math.min(1404,x+140);a.physics.players[0].y=260;
     for(let j=0;j<10;j++){const pr=renderer.draw(ctx,a.physics,16,{enabled:true});projections(renderer,a,pr);}
   }
   a.restart();a.fighters[1].hp=1;close(a);tap(a,0,'heavy');for(let j=0;j<100&&a.phase==='fight';j++)steps(a);assert.equal(a.phase,'ko');a.restart();assert(a.fighters.every(f=>f.hp===5000&&f.ability.energy===0));assert.equal(a.physics.players[0].x,420);
   a.setTraining(true);a.setUnlimitedEnergy(true);close(a);tap(a,1,'light');steps(a,90);assert(a.fighters.every(f=>f.hp===5000&&f.ability.energy===100));
   const m=new window.PhysicsArena([p,q],{...c.world,spawnPositions:c.spawns.movement});assert.equal(m.players[0].x,384);assert.equal(m.players[1].x,816);
   m.input(0,'left',true);m.input(1,'right',true);
   for(let j=0;j<600;j++)m.advance(1000/120);
   assert.equal(m.players[0].box.left,-204);assert.equal(m.players[1].box.right,1404);
   combinations++;
  }
  const a=new window.CombatArena(roster,{presentation:false,world:c.world,spawnPositions:c.spawns.combat});
  renderer.reset();const pr=renderer.draw(ctx,a.physics,16,{enabled:true});projections(renderer,a,pr);new window.PhysicsView(ctx,960,500).draw(a.physics,false,pr);
  const pixels=ctx.getImageData(0,0,960,500).data;assert(pixels.every((v,i)=>i%4!==3||v===255),'stage contains transparent edge '+id);
  if(outdir)fs.writeFileSync(path.join(outdir,id+'-stage.png'),stageCanvas.toBuffer('image/png'));
  cc.drawImage(stageCanvas,480*(index%2),270*Math.floor(index/2),480,250);cc.fillStyle='#fff';cc.font='bold 14px sans-serif';cc.fillText(c.name,480*(index%2)+8,270*Math.floor(index/2)+265);
  const effectsTime=renderer.effects.time;renderer.draw(ctx,a.physics,100,{enabled:false});assert.equal(renderer.effects.time,effectsTime);const reduced=renderer.draw(ctx,a.physics,100,{enabled:true,reducedMotion:true});assert(reduced.x<=c.world.minX&&reduced.x+reduced.width>=c.world.maxX);assert.equal(renderer.effects.time,effectsTime);
  for(const [w,h] of [[480,250],[1920,1000],[600,500],[1200,400]]){const r=new window.StageRenderer(asset,w,h);for(const reducedMotion of [false,true])projections(r,a,r.camera.update(a.physics,16,{reducedMotion}));}
  report.push({id,source:Array.from(c.dimensions),thumbnail:[thumb.width,thumb.height],ground:c.groundPixel,bytes:fs.statSync(path.join(ROOT,c.background)).size,thumbBytes:fs.statSync(path.join(ROOT,c.thumbnail)).size,elapsedMs:Math.round(performance.now()-begin)});
  console.log('PASS',id,'4 combinations, unchanged simulations, transforms/KO/rematch/training, camera coverage/ground, effects toggle; rendered checks',frameCount);
 }
 assert.equal(combinations,32);if(outdir){fs.writeFileSync(path.join(outdir,'v09-arena-canvas-previews.png'),composite.toBuffer('image/png'));fs.writeFileSync(path.join(outdir,'arena-audit.json'),JSON.stringify(report,null,2));}console.log(JSON.stringify(report));console.log('PASS 32 arena/character combinations');
})().catch(err=>{console.error(err);process.exit(1)});

