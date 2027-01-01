const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist'),output=process.env.FRAME_CHECK_DIR;
const legacy=process.env.VISUAL_BASELINE==='1';
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(){const c=createCanvas(1,1),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
const window={},context=vm.createContext({window,Image:LocalImage,document:{createElement:canvas},console});
for(const [id,form] of [['luffy','gear-second'],['enel','amaru']])for(const src of ['character.js','abilities.js',form+'/form.js',form+'/combat/combat.js',form+'/cinematic/cinematic.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'assets/characters',id,src),'utf8'),context);
for(const src of ['src/assets.js','src/animation.js','src/physics.js','src/abilities.js','src/combat.js','src/ability-view.js','assets/arenas/registry.js','src/stage.js','src/physics-view.js','src/combat-view.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,src),'utf8'),context);
// Visually annotated crown/headwear and soles on each of the 6 actual idle crops.
// Exclude Enel's overhead drums, Gear Second steam, Amaru lightning and attack extension.
const landmarks={
 luffy:{normal:[[4,106],[4,105],[4,106],[4,106],[4,105],[4,105]],'gear-second':[[21,150],[15,143],[15,142],[23,142],[26,143],[26,147]]},
 enel:{normal:[[27,160],[27,160],[27,160],[27,160],[27,161],[27,161]],amaru:[[26,148],[26,148],[26,148],[26,149],[26,148],[26,149]]}
};
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
const makeCanvas=(w,h)=>{const c=canvas();c.width=w;c.height=h;return c;};
function solid(c){const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=3;i<data.length;i+=4)assert.equal(data[i],255,'transparent background');}
function state(a,transformed){if(transformed){for(let i=0;i<2;i++){const f=a.fighters[i];f.ability.energy=100;a.input(i,'ultimate',true);a.input(i,'ultimate',false);}for(let n=0;n<150;n++){a.advance(1000/120);a.drainEvents();}assert(a.fighters.every(f=>f.ability.transform));}}
(async()=>{
 const loader=new window.CharacterAssets(),roster=await Promise.all(Object.values(window.CHARACTERS).map(c=>loader.load(c))),registry=new window.ArenaRegistry(window.ARENAS,()=>new LocalImage());
 const metrics={};
 for(const c of roster){metrics[c.id]={scale:c.scale};for(const [form,points] of Object.entries(landmarks[c.id])){const a=form==='normal'?c.animations.idle:c.forms[form].animations.idle;assert.equal(a.frames.length,points.length);for(const [i,[top,sole]] of points.entries()){assert(top>=0&&sole<a.frames[i].bitmap.height);assert(Math.abs(sole-a.frames[i].pivot[1])<=2,'foot pivot drift');}metrics[c.id][form]={bodySource:mean(points.map(([y,b])=>b-y+1)),bodyWorld:mean(points.map(([y,b])=>b-y+1))*c.scale*a.scale,animationScale:a.scale};}}
 const ratio=metrics.luffy.normal.bodyWorld/metrics.enel.normal.bodyWorld;
 const transformedRatio=metrics.luffy['gear-second'].bodyWorld/metrics.enel.normal.bodyWorld;
 if(!legacy){assert(Math.abs(metrics.luffy.normal.bodyWorld-239.75)<1,'Luffy vs Nick standing height');for(const [id,form] of [['luffy','gear-second'],['enel','amaru']])assert(Math.abs(metrics[id][form].bodyWorld/metrics[id].normal.bodyWorld-1)<.06);}
 const sheet=makeCanvas(960,6*270),sc=sheet.getContext('2d');sc.fillStyle='#151923';sc.fillRect(0,0,sheet.width,sheet.height);
 const camera=[],hitboxAudit=[];let combos=0;
 for(const [row,id] of registry.ids.entries()){
   const asset=await registry.load(id),{config}=asset;
   for(const [n,transformed] of [false,true].entries()){
     const a=new window.CombatArena(roster,{presentation:false,world:config.world,spawnPositions:config.spawns.combat});state(a,transformed);
     const c=makeCanvas(960,500),ctx=c.getContext('2d'),v=new window.CombatView(ctx,960,500);v.stage=new window.StageRenderer(asset,960,500);
     v.draw(a,null,16,{environment:false,shakeStrength:0,cinematic:false,debug:false});solid(c);const p=v.stage.camera.projection;
     if(!transformed)camera.push({id,zoom:p.zoom,scale:p.scale,worldWidth:p.width,worldHeight:p.height});
     if(output){fs.writeFileSync(path.join(output,(legacy?'before-':'after-')+id+(transformed?'-forms':'')+'.png'),c.toBuffer('image/png'));}
     sc.drawImage(c,480*n,row*270,480,250);sc.fillStyle='#fff';sc.font='bold 14px sans-serif';sc.fillText(config.name+' · '+(transformed?'Transformed':'Normal'),480*n+9,row*270+266);
     for(const f of a.fighters){
       const b=f.hurtbox(),m=metrics[f.body.character.id],form=transformed?f.animator.form:'normal';
       if(row===0)hitboxAudit.push({id:f.body.character.id,form,bodyHeight:m[form]?.bodyWorld,hurtHeight:b.bottom-b.top,hurtWidth:b.right-b.left});
     }
     if(!legacy){v.draw(a,null,16,{environment:false,shakeStrength:0,cinematic:false,debug:true});if(output&&row===0)fs.writeFileSync(path.join(output, 'debug-'+(transformed?'forms':'normal')+'.png'),c.toBuffer('image/png'));}
   }
   for(const p of roster)for(const q of roster){
     const a=new window.CombatArena([p,q],{presentation:false,world:config.world,spawnPositions:config.spawns.combat});
     if(!legacy){
       const old=new window.CombatArena([p,q].map(c=>({...c,scale:2,shadowScale:1})),{presentation:false,world:config.world,spawnPositions:config.spawns.combat});
       const live=new window.CombatArena([p,q],{presentation:false,world:config.world,spawnPositions:config.spawns.combat});
       for(const game of [old,live]){
         game.physics.players[0].x=545;game.physics.players[1].x=655;game.physics.face();
         game.input(0,'punch',true);game.input(0,'punch',false);
       }
       for(let n=0;n<150;n++){
         for(const game of [old,live])game.advance(1000/120);
         assert.equal(JSON.stringify(live.snapshot()),JSON.stringify(old.snapshot()),'scale changed simulation');
         assert.equal(JSON.stringify(live.fighters.map(f=>[f.hurtbox(),f.hitboxes()])),JSON.stringify(old.fighters.map(f=>[f.hurtbox(),f.hitboxes()])));
         assert.equal(JSON.stringify(live.drainEvents()),JSON.stringify(old.drainEvents()));
       }
     }
     const c=makeCanvas(960,500),ctx=c.getContext('2d'),r=new window.StageRenderer(asset,960,500);
     for(const transformed of [false,true]){
       state(a,transformed);
       for(const gap of [110,360,760,1072]){a.physics.players[0].x=600-gap/2;a.physics.players[1].x=600+gap/2;a.physics.face();
         let pr;for(let t=0;t<45;t++)pr=r.camera.update(a.physics,16);
         if(!legacy){for(const f of a.physics.players){const x=f.x*pr.scale+pr.offsetX,y=f.y*pr.scale+pr.offsetY;assert(x>=-.001&&x<=960.001&&y>=-.001&&y<=500.001,'root clipped');}assert(pr.zoom<=1.00001);}
         if(gap===110)var close=pr.zoom;if(gap===1072&&!legacy){
           assert(pr.zoom<close-.025,'zoom must respond to separation');
           const fixed=r.camera.update(a.physics,16,{reducedMotion:true,maxZoom:1.18});
           assert(Math.abs(fixed.zoom-1200/(1608+144))<1e-6);assert(fixed.width>=1608);assert(-204*fixed.scale+fixed.offsetX>=0 && 1404*fixed.scale+fixed.offsetX<=960);
         }
         const projection=r.draw(ctx,a.physics,16,{enabled:false});new window.PhysicsView(ctx,960,500).draw(a.physics,false,projection);solid(c);
       }
     }
     combos++;
   }
 }
 const audit={metrics,ratio,transformedRatio,camera,hitboxAudit,combos};
 console.log(JSON.stringify(audit,null,2));if(output){fs.writeFileSync(path.join(output,(legacy?'before':'after')+'-canvas.png'),sheet.toBuffer('image/png'));fs.writeFileSync(path.join(output,(legacy?'before':'after')+'-audit.json'),JSON.stringify(audit,null,2));}
 console.log('PASS',combos,'arena matchups, normal/transformed, body measurements and camera coverage');
})().catch(err=>{console.error(err);process.exit(1)});
