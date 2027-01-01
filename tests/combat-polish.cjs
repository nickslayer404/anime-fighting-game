const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const {performance}=require('node:perf_hooks'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist'),output=process.env.POLISH_PREVIEW_DIR,base=process.env.POLISH_BASELINE_REF;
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
 const e=await load(),{w,roster,registry}=e,metrics={timing:[],arenas:[],camera:[],heights:{},previewFrames:[]};
 // Every type and direction, normal and ultimate, phases/visual indices/hitboxes/release.
 for(const id of charIds)for(const transformed of [false,true])for(const direction of [1,-1]){
   const [prep,active,recovery,damage]=expected[id],a=match(e,[id,'nick-slayer']),f=a.fighters[0],q=a.fighters[1];positions(a,direction===1?120:1080,direction===1?1080:120);
   if(transformed)ultimate(a);
   const p=f.ability.config.special,counts={preparation:0,active:0,recovery:0},seen=new Set(),phases=[];eq(Object.values(p.move.phases),[prep,active,recovery]);assert.equal(p.move.damage,damage);
   tap(a,0,'heavy');let release=0,elapsed=0;
   for(let i=0;i<350;i++){const events=step(a);if(!f.attack)break;const atk=f.attack;elapsed=atk.elapsed;counts[atk.phase]++;seen.add(f.animator.index);
     if(phases.at(-1)?.phase!==atk.phase)phases.push({phase:atk.phase,time:atk.elapsed,frame:f.animator.index});
     if(transformed&&p.presentation)assert(p.presentation[atk.phase].includes(f.animator.index),'wrong transformed phase frame');
     if(p.projectile&&events.some(x=>x.kind==='projectileRelease')){release++;near(atk.elapsed,prep);assert.equal(atk.clock.index,p.projectile.spawnFrame);assert.equal(f.animator.index,p.projectile.spawnFrame);const x=events.find(x=>x.kind==='projectileRelease');near(x.x,f.body.x+direction*p.projectile.offsetX);near(x.y,f.body.y+p.projectile.offsetY);}
     if(atk.phase!=='active')assert.equal(f.hitboxes().length,0);
   }
   assert(!f.attack);near(elapsed,prep+active+recovery);for(const [phase,len] of Object.entries(p.move.phases))near(counts[phase]/120,len,1/120+EPS);
   assert.equal(q.hp,5000);assert.equal(release,p.projectile?1:0);assert(seen.size>2);
   if(direction===1)metrics.timing.push({id,transformed,prep,active,recovery,total:elapsed,ticks:counts,phases,release});
 }
 console.log('PASS 16 exact special phase/frame/release cases (all characters, forms, facings)');
 for(const id of charIds)for(const transformed of [false,true])for(const block of [false,true]){
   const a=match(e,[id,'nick-slayer']),f=a.fighters[0],q=a.fighters[1];positions(a,420, id==='luffy'?550:id==='enel'?590:690);if(transformed)ultimate(a);if(block)a.input(1,'block',true);tap(a,0,'heavy');
   let hit;for(let i=0;i<400&&!hit;i++)hit=step(a).find(x=>['hit','block'].includes(x.kind));
   assert(hit,id+' contact');assert.equal(hit.kind,block?'block':'hit');const expectedDamage=Math.round(expected[id][3]*(transformed?f.ability.config.ultimate.modifiers.damage:1)*(block?q.config.blockFactor:1));
   assert.equal(hit.damage,expectedDamage);assert.equal(q.hp,5000-expectedDamage);assert.equal(f.ability.energy,block||transformed?0:10);
 }
 console.log('PASS 16 damage, blocking, gauge cases');
 // Real moving opponent catches lock at the 84th fixed step, then evades the column.
 for(const transformed of [false,true])for(const reverse of [false,true]){
   const a=match(e,['enel','nick-slayer']),[f,q]=a.fighters;positions(a,reverse?900:300,reverse?680:520);
   if(transformed)ultimate(a);tap(a,0,'heavy');step(a);
   const start=f.attack.ability.targetX;const move=reverse?'left':'right';a.input(1,move,true);
   while(f.attack.elapsed<.70-EPS){step(a);if(f.attack.elapsed<.70-EPS)assert(!f.attack.ability.targetLocked);}
   const locked=f.attack.ability.targetX;assert(f.attack.ability.targetLocked);near(f.attack.elapsed,.70);assert(Math.abs(locked-start)>20);near(f.attack.ability.lockedAt,.70);
   a.input(1,move,false);tap(a,1,move);a.input(1,move,true);
   while(f.attack.elapsed<1-EPS){step(a);near(f.attack.ability.targetX,locked);}
   near(f.attack.elapsed,1);assert.equal(f.attack.phase,'active');near(f.hitboxes()[0].left,locked-54);near(f.hitboxes()[0].right,locked+54);
   step(a,40);assert.equal(q.hp,5000,'dodge after lock');a.restart();assert.equal(f.ability.snapshot(a.time).targeting,null);
 }
 for(const reverse of [false,true]){
   const a=match(e,['enel','luffy']),[f,q]=a.fighters;positions(a,reverse?1070:130,reverse?960:240);tap(a,0,'heavy');step(a);const initial=f.attack.ability.targetX;step(a,83);near(f.attack.ability.targetX,initial);
   a.restart();positions(a,reverse?1010:190,reverse?110:1090);tap(a,0,'heavy');step(a,84);const target=f.attack.ability.targetX;assert(target>=a.world.minX+54&&target<=a.world.maxX-54);q.hp=0;a.endRound();assert(!f.attack);assert.equal(f.ability.snapshot(a.time).targeting,null);
   a.restart();positions(a,reverse?650:550,reverse?550:650);tap(a,0,'heavy');step(a,5);tap(a,1,'punch');until(a,()=>!f.attack);assert.equal(f.ability.snapshot(a.time).targeting,null);
 }
 console.log('PASS target tracks, 0.70s lock, 1.00s strike, post-lock evasion, stationary, edge, interruption, KO and reset');
 // Compare actual alpha-height of all 8 idle frames; aura not part of either idle asset.
 const heights=id=>roster[id].animations.idle.frames.map(f=>f.alphaBounds[3]*roster[id].scale*roster[id].animations.idle.scale);
 const mean=arr=>arr.reduce((a,b)=>a+b)/arr.length,m=heights('mitsos'),n=heights('nick-slayer');
 metrics.heights={mitsosFrames:m,nickFrames:n,oldMitsos:mean(m)/1.05,newMitsos:mean(m),nick:mean(n),ratio:mean(m)/mean(n),scale:roster.mitsos.scale};
 near(metrics.heights.oldMitsos,207.75);near(metrics.heights.nick,240);near(metrics.heights.newMitsos,218.1375);assert(Math.max(...m)<Math.min(...n)*.98);assert.equal(roster.mitsos.scale,2.1);
 for(const form of [null,'rage-mode']){const a=new w.Animator(roster.mitsos);for(const [name,seq] of Object.entries(form?roster.mitsos.forms[form].animations:roster.mitsos.animations)){a.play(name,{form,restart:true});for(let i=0;i<seq.frames.length;i++){a.seek(i);const b=a.bounds(500,520,1,2.1,true);const old=a.bounds(500,520,1,2,true);near(b.h,old.h*1.05);near(b.w,old.w*1.05);if(name==='idle'){near(b.y+b.h,520);}}}}
 eq(roster.mitsos.movement.pushWidth,94*1.05);near(roster.mitsos.combat.hurtboxes.standing.h,201*1.05);near(roster.mitsos.combat.attacks.light.active[0].boxes[0].w,90*1.05);
 const p=roster.mitsos.abilities.special.projectile;eq([p.width,p.height,p.speed,p.range],[34,34,500,600]);near(p.offsetX,91*1.05);near(p.offsetY,-139*1.05);
 eq([roster.mitsos.combat.maxHealth,...Object.values(roster.mitsos.combat.attacks).map(a=>a.damage),roster.mitsos.movement.walkSpeed,roster.mitsos.movement.runSpeed,roster.mitsos.movement.dashSpeed,roster.mitsos.movement.airSpeed],[5000,80,140,72,125,230,450,650,330]);
 console.log('PASS Mitsos frame bounds, pivot/ground, proportional geometry and unchanged stats',JSON.stringify(metrics.heights));
 // Every camera uses the same fixed-step trajectory and logical frame at equivalent states.
 const cameraReference=new Map(),cells=[];
 for(const id of registry.ids){
   const conf=registry.get(id),art=w.stageArt(conf),a=match(e,['mitsos','nick-slayer'],id),asset=await registry.load(id);
   eq(conf.world,{width:1200,height:625,ground:520,minX:-204,maxX:1404});eq(conf.spawns.combat,[420,780]);eq(conf.spawns.movement,[384,816]);
   near(art.w/art.h,conf.dimensions[0]/conf.dimensions[1]);near(art.y+conf.groundPixel*art.h/conf.dimensions[1],520);
   metrics.arenas.push({id,world:conf.world,spawns:conf.spawns,camera:conf.camera,art,dimensions:conf.dimensions});
   const camera=new w.StageCamera(conf,960,500);
   for(const form of [false,true]){
     if(form)ultimate(a,[0,1]);
     for(const [x,y,jump] of [[420,780,0],[150,260,0],[940,1050,0],[115,1080,180],[450,750,210]]){
       positions(a,x,y);a.fighters[0].body.y=520-jump;a.fighters[1].body.y=520;
       for(let n=0;n<45;n++){const q=camera.update(a.physics,16);assert(q.x>=camera.bounds.x-EPS&&q.y>=camera.bounds.y-EPS&&q.x+q.width<=camera.bounds.x+camera.bounds.w+EPS&&q.y+q.height<=camera.bounds.y+camera.bounds.h+EPS);for(const f of a.fighters){const b=f.body;assert(b.x*q.scale+q.offsetX>=-EPS&&b.x*q.scale+q.offsetX<=960+EPS);}}
       const proj=camera.projection,key=[form,x,y,jump].join('/');if(!cameraReference.has(key))cameraReference.set(key,JSON.stringify(proj));else assert.equal(JSON.stringify(proj),cameraReference.get(key),id+' inconsistent camera');
       metrics.camera.push({id,form,x,y,jump,...proj});
     }
     a.restart();
   }
   const v=await render(e,a,id,true);cells.push([id+' · 420 / 780 · 360u',v.canvas]);
 }
 if(output)save('arena-camera-and-spawns',panel(cells));
 console.log('PASS 8 identical camera trajectories, spawn separation, playable area and artwork aspect');
 // All ordered matchups, every arena, real seeded CPU simulation.
 let games=0,ticks=0,specials=0;for(const stage of registry.ids)for(const id of charIds)for(const opponent of charIds){
   const a=match(e,[id,opponent],stage);a.setInputDriver(new w.MatchInputDriver(a,{mode:'spectate',difficulty:'hard',seed:20261230+games}));for(let i=0;i<1200;i++){const events=step(a);specials+=events.filter(x=>x.kind==='ability'&&x.slot==='special').length;for(const f of a.fighters){assert(f.hp>=0&&f.hp<=5000);assert(f.body.x>=a.world.minX+f.body.halfWidth-EPS&&f.body.x<=a.world.maxX-f.body.halfWidth+EPS);}ticks++;}games++;
 }
 console.log('PASS',games,'ordered CPU matchups,',ticks,'ticks,',specials,'specials');
 // Preview images are actual engine canvas output, not mockups.
 if(output){
   const c=[];const a=match(e,['mitsos','nick-slayer'],'dressrosa');c.push(['After · Normal', (await render(e,a,'dressrosa',true)).canvas]);ultimate(a,[0,1]);c.push(['After · Ultimate', (await render(e,a,'dressrosa')).canvas]);save('mitsos-nick-normal-ultimate',panel(c));
   if(base){const old=await load(base),before=match(old,['mitsos','nick-slayer'],'dressrosa'),after=match(e,['mitsos','nick-slayer'],'dressrosa');const comparison=[['Before · scale 2.00',(await render(old,before,'dressrosa',true)).canvas],['After · scale 2.10',(await render(e,after,'dressrosa',true)).canvas]];save('mitsos-before-after',panel(comparison));const ranges=[];for(const id of ['skypiea','onigashima','baratie','thriller_bark'])for(const [label,engine] of [['Before',old],['After',e]]){const a=match(engine,['luffy','enel'],id);positions(a,115,1080);ranges.push([label+' · '+id+' · x=115 / 1080',(await render(engine,a,id,true)).canvas]);}save('arena-before-after-boundaries',panel(ranges));}
   // Enel actual simulation snapshots as tracking advances, locks, then strikes.
   const a2=match(e,['enel','nick-slayer'],'marineford');positions(a2,300,520);tap(a2,0,'heavy');a2.input(1,'right',true);const track=[];
   for(const [frame,label] of [[24,'0.20s · Tracking'],[84,'0.70s · Locked'],[108,'0.90s · Final warning'],[120,'1.00s · Strike']]){while((a2.fighters[0].attack?.elapsed||0)<frame/120-EPS)step(a2);track.push([label,(await render(e,a2,'marineford',true)).canvas]);}
   save('el-thor-tracking-lock-strike',panel(track));
   for(const id of charIds)for(const transformed of [false,true]){
     const a=match(e,[id,'nick-slayer'],'dressrosa');positions(a,300,820);if(transformed)ultimate(a);tap(a,0,'heavy');const t=expected[id],snaps=[];
     for(const [time,label] of [[t[0]*.45,'Preparation'],[t[0],'Release / active'],[t[0]+t[1]*.6,'Active'],[t[0]+t[1]+t[2]*.55,'Recovery']]){
       while((a.fighters[0].attack?.elapsed||0)<time-EPS)step(a);
       snaps.push([label+' · '+a.fighters[0].attack.elapsed.toFixed(3)+'s',(await render(e,a,'dressrosa',true)).canvas]);
     }
     save(id+'-'+(transformed?'ultimate':'normal')+'-special-timing',panel(snaps));
   }
 }
 if(output)fs.writeFileSync(path.join(output,'combat-polish-audit.json'),JSON.stringify(metrics,null,2));
})().catch(err=>{console.error(err);process.exitCode=1;});
