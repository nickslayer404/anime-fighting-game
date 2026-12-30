const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist');
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(){const c=createCanvas(1,1),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
const window={},context=vm.createContext({window,Image:LocalImage,document:{createElement:canvas},console});
for(const [id,form] of [['luffy','gear-second'],['enel','amaru']])for(const src of ['character.js','abilities.js','ai.js',form+'/form.js',form+'/combat/combat.js',form+'/cinematic/cinematic.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'assets/characters',id,src),'utf8'),context);
for(const src of ['src/assets.js','src/animation.js','src/physics.js','src/abilities.js','src/combat.js','src/cpu.js','assets/arenas/registry.js','src/stage.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,src),'utf8'),context);
const STEP=1/120, steps=(a,n)=>{for(let i=0;i<n;i++)a.step(STEP);};
const tap=(a,i,k,src)=>{k=({light:'punch',heavy:'kick',special:'heavy'}[k]||k);a.input(i,k,true,src);a.input(i,k,false,src);};
const state=(a,s)=>assert.equal(a.matchState,s);
const input=['right','left','jump','crouch','punch','kick','block','heavy','ultimate'];
const initial=a=>assert(a.fighters.every(f=>f.hp===5000&&f.animator.form===null&&!f.ability.transform&&!f.attack));
(async()=>{
 const loader=new window.CharacterAssets(),roster=await Promise.all(Object.values(window.CHARACTERS).map(c=>loader.load(c)));
 const fixture={...roster[0],id:'future',combat:{...roster[0].combat}};delete fixture.combat.maxHealth;
 assert.equal(new window.CombatArena([fixture,roster[1]]).fighters[0].hp,5000);
 let count=0;
 for(const p of roster)for(const q of roster)for(const mode of Object.keys(window.GAME_MODES)){
   const a=new window.CombatArena([p,q]);
   if(mode==='training')a.setTraining(true);
   a.setInputDriver(new window.MatchInputDriver(a,{mode,difficulty:'expert',dummy:'cpu',seed:42}));
   initial(a);state(a,'INTRO');assert.equal(a.time,0);
   const coords=a.fighters.map(f=>[f.body.x,f.body.y]),before=JSON.stringify(a.inputDriver.snapshot());
   // All inputs are ignored, including held keys and training previews.
   for(let i=0;i<2;i++)for(const k of input)tap(a,i,k,a.inputDriver.owns(i)?a.inputDriver:null);
   a.input(0,'right',true,a.inputDriver.owns(0)?a.inputDriver:null);
   steps(a,119);assert(a.fighters.some(f=>f.animator.index!==0));steps(a,120);state(a,'INTRO');steps(a,1);state(a,'COUNTDOWN');assert.equal(a.countdown,5);
   for(let n=5;n>=1;n--){assert.equal(a.announcement,String(n));steps(a,119);assert.equal(a.countdown,n);assert.equal(a.time,0);assert(a.fighters.every(f=>f.ability.energy===0&&!f.attack&&!f.ability.cast&&!f.ability.transform&&f.animator.current==='idle'));assert.deepEqual(a.fighters.map(f=>[f.body.x,f.body.y]),coords);assert.equal(JSON.stringify(a.inputDriver.snapshot()),before);assert.equal(a.drainEvents().length,0);steps(a,1);}
   state(a,'FIGHTING');assert.equal(a.announcement,'FIGHT!');assert.equal(a.time,0);initial(a);
   // Held human action still cannot leak into fighting. Fresh release + press works.
   if(!a.inputDriver.owns(0)){a.input(0,'right',true);steps(a,1);assert(!a.fighters[0].body.input.held.has('right'));a.input(0,'right',false);a.input(0,'right',true);assert(a.fighters[0].body.input.held.has('right'));a.input(0,'right',false);}
   steps(a,100);assert(a.time>0&&a.announcement==='');if(mode==='local')assert(a.fighters.every(f=>f.ability.energy>=0));
   if(mode!=='local')assert(Object.keys(a.inputDriver.snapshot().players[1].stats).length>0);
   a.restart();initial(a);state(a,'INTRO');steps(a,250);state(a,'COUNTDOWN');a.restart();steps(a,839);state(a,'COUNTDOWN');steps(a,1);state(a,'FIGHTING');count++;
 }
 console.log('PASS',count,'default-flow game mode / ordered matchup combinations; exact 2+5s timing, all input/CPU/time/energy locks, normal forms, restart during countdown and future 5000 HP default');
 // Both transformed characters, winner and double KO, exact delay and no stale events.
 for(const p of roster)for(const q of roster)for(const winner of [0,1,null]){
   const a=new window.CombatArena([p,q]);steps(a,840);
   for(let i=0;i<2;i++){a.fighters[i].ability.energy=100;tap(a,i,'ultimate');}
   steps(a,100);assert(a.fighters.every(f=>f.ability.transform));
   for(const f of a.fighters)if(f.index!==winner)f.hp=0;
   a.endRound();state(a,'KO');assert.equal(a.winner,winner);assert.equal(a.announcement,winner===null?'DOUBLE K.O.!':'K.O.!');
   assert(a.fighters.every(f=>f.animator.current===(f.index===winner?'victory':'defeat')&&f.animator.form&&!f.ability.transform&&!f.attack));
   const snapshot=a.snapshot(),events=a.drainEvents();assert.equal(events.filter(e=>e.kind==='ko').length,1);
   for(let i=0;i<2;i++)for(const k of input)tap(a,i,k);
   steps(a,239);state(a,'KO');assert(a.koTime<2);a.endRound();assert(!a.drainEvents().length);
   steps(a,1);state(a,'RESULTS');assert.equal(a.koTime,2);assert.equal(a.time,snapshot.time);assert(a.fighters.every((f,i)=>f.hp===snapshot.players[i].hp&&f.ability.energy===snapshot.players[i].ability.energy));
   const frozen=JSON.stringify(a.snapshot());steps(a,240);assert.equal(JSON.stringify(a.snapshot()),frozen);
   a.restart();state(a,'INTRO');initial(a);steps(a,840);state(a,'FIGHTING');assert.equal(a.time,0);
   a.fighters[1].hp=0;a.endRound();steps(a,80);a.restart();steps(a,239);state(a,'INTRO');assert.equal(a.winner,null);assert(!a.drainEvents().some(e=>e.kind==='ko'));
 }
 console.log('PASS 12 transformed KO outcomes including double KO and mirrors; exact 2s visibility, frozen results, no duplicate events, interrupt/rematch reset');
 // Show both fighters and stay inside the flattened stage at close-up and normal zoom.
 const reg=new window.ArenaRegistry(window.ARENAS,()=>new LocalImage());
 for(const id of reg.ids){
   const asset=await reg.load(id);
   for(const p of roster)for(const q of roster){
     const a=new window.CombatArena([p,q],{world:asset.config.world,spawnPositions:asset.config.spawns.combat}),cam=new window.StageCamera(asset.config,960,500);
     const normal=new window.StageCamera(asset.config,960,500).update(a.physics,16,{maxZoom:1});
     const close=cam.update(a.physics,0,{maxZoom:1,introFocus:1});assert(close.zoom>normal.zoom+.1);
     for(let i=0;i<=120;i++){
       const t=Math.min(1,i/66),z=cam.update(a.physics,1000/60,{maxZoom:1,introFocus:1-t*t*(3-2*t)});
       assert(z.x>=cam.art.x-1e-6&&z.y>=cam.art.y-1e-6&&z.x+z.width<=cam.art.x+cam.art.w+1e-6&&z.y+z.height<=cam.art.y+cam.art.h+1e-6);
       for(const f of a.fighters){const b=f.animator.bounds(f.body.x,f.body.y,f.body.facing,f.body.character.scale,true);assert(b.x>=z.x-1e-6&&b.x+b.w<=z.x+z.width+1e-6&&b.y>=z.y-1e-6&&b.y+b.h<=z.y+z.height+1e-6);}
     }
     assert(Math.abs(cam.projection.zoom-normal.zoom)<.01);
     const reduced=new window.StageCamera(asset.config,960,500);assert.equal(reduced.update(a.physics,16,{reducedMotion:true,introFocus:1,maxZoom:1}).zoom,reduced.update(a.physics,16,{reducedMotion:true,introFocus:0,maxZoom:1}).zoom);
   }
 }
 console.log('PASS cinematic camera for all 32 arena/matchups, no clipping or empty art, reduced motion and return to normal zoom');
 // Fixed-step flow at different frame cadences (avoid gameplay advancement beyond boundary).
 for(const hz of [30,60,120,144,240]){
   const a=new window.CombatArena(roster);for(let n=0;n<7*hz;n++)a.advance(1000/hz);state(a,'FIGHTING');assert.equal(a.time,0);
 }
 console.log('PASS full seven-second introduction at 30/60/120/144/240 Hz');
})().catch(err=>{console.error(err);process.exit(1)});
