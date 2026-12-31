const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const {performance}=require('node:perf_hooks'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist'),output=process.env.AURA_PREVIEW_DIR,base=process.env.POLISH_BASELINE_REF;
const charIds=['luffy','enel','nick-slayer','mitsos'],expected={luffy:[.65,.25,.45,200],enel:[1,.25,.55,250],'nick-slayer':[.85,.25,.50,200],mitsos:[1,.25,.50,230]};
const scripts=['assets/characters/luffy/character.js','assets/characters/enel/character.js','assets/characters/nick-slayer/frames.js','assets/characters/nick-slayer/character.js','assets/characters/mitsos/frames.js','assets/characters/mitsos/character.js',...charIds.map(id=>'assets/characters/'+id+'/abilities.js'),'assets/characters/mitsos/vfx/manifest.js','assets/characters/nick-slayer/vfx/manifest.js','assets/characters/luffy/gear-second/form.js','assets/characters/enel/amaru/form.js','assets/characters/luffy/gear-second/combat/combat.js','assets/characters/enel/amaru/combat/combat.js','assets/characters/luffy/gear-second/cinematic/cinematic.js','assets/characters/enel/amaru/cinematic/cinematic.js','src/assets.js','src/animation.js','src/physics.js','src/abilities.js','src/projectiles.js','src/combat.js','src/cpu.js','src/physics-view.js','src/heavy-charge-view.js','src/nick-vfx.js','src/mitsos-vfx.js','src/ability-view.js','src/combat-view.js','assets/arenas/registry.js','src/stage.js'];
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(w=1,h=1){const c=createCanvas(w,h),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
async function load(ref){const w={},ctx=vm.createContext({window:w,Image:LocalImage,document:{createElement:()=>canvas()},console});
 for(const p of scripts){const source=ref?execFileSync('git',['show',ref+':dist/'+p],{cwd:path.dirname(ROOT),encoding:'utf8'}):fs.readFileSync(path.join(ROOT,p),'utf8');vm.runInContext(source,ctx);}
 const loader=new w.CharacterAssets(),roster=Object.fromEntries(await Promise.all(charIds.map(async id=>[id,await loader.load(w.CHARACTERS[id])])));
 await Promise.all([w.NickVFX.load(loader),w.MitsosVFX.load(loader),w.HeavyChargeView.load(loader)]);
 const registry=new w.ArenaRegistry(w.ARENAS,()=>new LocalImage());return {w,roster,registry};
}
const EPS=1e-6,near=(v,n,t=EPS)=>assert(Math.abs(v-n)<=t,v+' != '+n),eq=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b)),tap=(a,p,k)=>{a.input(p,k,true);a.input(p,k,false)},step=(a,n=1)=>{const events=[];for(let i=0;i<n;i++){a.step(1/120);events.push(...a.drainEvents());}return events;},until=(a,fn,n=500)=>{for(let i=0;i<n&&!fn();i++)step(a);assert(fn(),'timeout');};
function match(e,ids,stage='skypiea'){const c=e.registry.get(stage);return new e.w.CombatArena(ids.map(id=>e.roster[id]),{presentation:false,world:c.world,spawnPositions:c.spawns.combat});}
function positions(a,x,y){a.fighters[0].body.x=x;a.fighters[1].body.x=y;a.physics.face();}
function ultimate(a,players=[0]){for(const i of players){a.fighters[i].ability.energy=100;tap(a,i,'ultimate');}until(a,()=>players.every(i=>a.fighters[i].ability.transform));}
async function render(e,a,stage,debug=false,view=null){const c=view?.canvas||canvas(960,500),v=view?.view||new e.w.CombatView(c.getContext('2d'),960,500);if(!v.stage)v.stage=new e.w.StageRenderer(await e.registry.load(stage),960,500);v.draw(a,null,16,{environment:false,shakeStrength:0,cinematic:false,debug,reducedFlash:true});return {canvas:c,view:v};}
function save(name,c){if(output)fs.writeFileSync(path.join(output,name+'.png'),c.toBuffer('image/png'));}
function panel(cells,columns=2){const c=canvas(480*columns,Math.ceil(cells.length/columns)*270),ctx=c.getContext('2d');ctx.fillStyle='#141820';ctx.fillRect(0,0,c.width,c.height);ctx.font='bold 14px sans-serif';for(const [i,[name,img]] of cells.entries()){const x=i%columns*480,y=Math.floor(i/columns)*270;ctx.drawImage(img,x,y,480,250);ctx.fillStyle='#fff';ctx.fillText(name,x+8,y+266);}return c;}

(async()=>{
 if(output)fs.mkdirSync(output,{recursive:true});
 const e=await load(),{w}=e,stage='skypiea',a=match(e,['nick-slayer','mitsos'],stage);
 const p={scale:1,offsetX:0,offsetY:0};
 for(const id of ['nick-slayer','mitsos']){
  const f=a.fighters.find(f=>f.body.character.id===id),v=id==='nick-slayer'?new w.NickVFX():new w.MitsosVFX(),calls=[];
  v.paint=(ctx,name,frame,x,y,direction,scale,opacity)=>{calls.push({name,frame,x,y,direction,scale,opacity});return true;};
  const turn=(front=false,extra={})=>v.aura(null,f,p,{time:a.time,front,...extra});
  assert.equal(turn(),false);assert.equal(calls.length,0);
  f.ability.transform={until:a.time+10,duration:10};
  const c=f.body.character,form=Object.keys(c.forms)[0];
  for(const [anim,seq] of Object.entries(form?c.forms[form].animations:c.animations)){
   if(['activation','return','victory','defeat'].includes(anim))continue;
   f.animator.play(anim,{form:form||null,restart:true});
   for(let i=0;i<seq.frames.length;i++){f.animator.seek(i);
    for(const direction of [1,-1]){
     f.body.facing=direction;calls.length=0;turn(false,{reducedFlash:true});turn(true,{reducedFlash:true});
     assert.equal(calls.length,id==='nick-slayer'?2:4,anim+' '+i);
     assert(calls.every(c=>Number.isFinite(c.x)&&Number.isFinite(c.y)&&c.opacity<=.54));
     if(id==='nick-slayer'){assert.deepEqual(calls.map(c=>c.name),['ThunderVortexBack','ThunderVortexFront']);assert.equal(calls[0].frame,calls[1].frame);assert.equal(calls[0].direction,direction);}
     else {assert.deepEqual(calls.map(c=>c.name),['rage-lightning','ear-steam','ear-steam','anger-mark']);assert.equal(calls[1].direction,direction);assert.equal(calls[2].direction,-direction);}
    }
   }
  }
  calls.length=0;turn(false,{reducedMotion:true,time:a.time+.51});assert(calls.every(c=>c.frame===0));
  calls.length=0;f.koState='victory';assert.equal(turn(),false);assert.equal(turn(true),false);assert.equal(calls.length,0);f.koState=null;
  f.ability.transform=null;assert.equal(turn(),false);
  console.log('PASS',id,'all transformed frames, both directions, overlay layers, reduced motion/flash and KO');
 }
 a.restart();ultimate(a,[0,1]);positions(a,420,780);
 const cells=[];
 async function capture(label){const c=canvas(960,500),v=new w.CombatView(c.getContext('2d'),960,500);v.stage=new w.StageRenderer(await e.registry.load(stage),960,500);v.draw(a,null,16,{environment:false,shakeStrength:0,cinematic:false,debug:false,reducedFlash:false});cells.push([label,c]);save(label,c);}
 await capture('dual-ultimate-idle');
 step(a,35);a.input(0,'right',true);a.input(1,'left',true);step(a,15);a.input(0,'right',false);a.input(1,'left',false);await capture('dual-ultimate-movement');
 tap(a,0,'jump');tap(a,1,'punch');step(a,20);await capture('jump-and-punch');
 step(a,70);a.input(0,'crouch',true);a.input(1,'block',true);step(a,25);await capture('crouch-and-block');
 a.clearInputs();positions(a,780,420);step(a,12);await capture('flipped-facing');
 until(a,()=>a.fighters.every(f=>!f.ability.transform),1400);step(a,130);await capture('normal-after-expiration');
 assert(a.fighters.every(f=>!f.ability.transform&&!f.ability.returning));
 a.restart();ultimate(a,[0,1]);a.fighters[1].hp=0;a.endRound();assert(a.fighters.every(f=>!f.ability.transform));a.restart();assert(a.fighters.every(f=>!f.ability.transform&&!f.koState));
 save('aura-review-contact',panel(cells));console.log('PASS actual Canvas renders, simultaneous ultimates, movement, flipped facing, expiry, KO and rematch');
})().catch(err=>{console.error(err);process.exit(1);});
