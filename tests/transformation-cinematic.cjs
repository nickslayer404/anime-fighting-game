const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist');
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(){const c=createCanvas(1,1),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
const window={},context=vm.createContext({window,Image:LocalImage,document:{createElement:canvas},console});
const chars=['luffy','enel'],forms=['gear-second','amaru'],expected={activation:8,victory:6,defeat:6,return:8};
for(const [i,c] of chars.entries())for(const p of ['character.js','abilities.js',forms[i]+'/form.js',forms[i]+'/combat/combat.js',forms[i]+'/cinematic/cinematic.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'assets/characters',c,p),'utf8'),context);
for(const p of ['assets','animation','physics','abilities','combat','ability-view'])vm.runInContext(fs.readFileSync(path.join(ROOT,'src',p+'.js'),'utf8'),context);
const tap=(a,p,k)=>{k=({light:'punch',heavy:'kick',special:'heavy'}[k]||k);a.input(p,k,true);a.input(p,k,false)};
function steps(a,n=1,fn=()=>{}){for(let i=0;i<n;i++){a.advance(1000/120);a.drainEvents();fn();}}
const alpha=(c)=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
function visible(data){let n=0;for(let i=3;i<data.length;i+=4)if(data[i]>=32)n++;return n;}
(async()=>{
 const loader=new window.CharacterAssets(),roster=[];
 for(const [i,id] of chars.entries()){
  const raw=window.CHARACTERS[id],c=await loader.load(raw),form=c.forms[forms[i]],a=new window.Animator(c);
  roster.push(c);assert.equal(c.issues.length,i===0?1:0);if(!i)assert.match(c.issues[0].message,/7\/8/);assert.equal(Object.keys(form.animations).length,17);
  const audit=JSON.parse(fs.readFileSync(path.join(ROOT,raw.assetRoot,form.id,'cinematic','extraction-report.json')));
  assert.equal(audit.frameCount,i?28:27);assert(audit.frames.every(f=>f.cropEdge===0&&f.strongSourceEdge===0&&f.visible>500));
  assert.deepEqual(audit.frames.filter(f=>f.sourceEdge).map(f=>[f.animation,f.frame,f.sourceEdge]),i?[['return',3,7]]:[]);
  const source=await loadImage(path.join(ROOT,raw.assetRoot,form.cinematicSource));assert.deepEqual([source.width,source.height],i?[1774,887]:[2048,682]);
  const counts={...expected,activation:i?8:7};let count=0,totalOpaque=0,keptOpaque=0;
  for(const [name,n] of Object.entries(counts)){
   const anim=form.animations[name];assert(anim.available&&anim.cinematic&&!anim.loop);assert.equal(anim.frames.length,n);assert(a.play(name,{form:form.id,restart:true}));
   for(const [j,f] of anim.frames.entries()){
    const [x,y,w,h]=f.sourceRect,pad=f.padding;assert(x>=0&&y>=0&&x+w<=source.width&&y+h<=source.height);assert.equal(w+pad*2,f.bitmap.width);assert.equal(h+pad*2,f.bitmap.height);assert(f.pivot[0]>pad&&f.pivot[0]<w+pad&&f.pivot[1]>pad&&f.pivot[1]<h+pad);
    assert.equal(f.warnings.length,0);const rgba=alpha(f.bitmap);assert(visible(rgba)>500);
    const original=createCanvas(w,h),oc=original.getContext('2d');oc.drawImage(source,x,y,w,h,0,0,w,h);const before=alpha(original);
    for(let yy=0;yy<f.bitmap.height;yy++)for(let xx=0;xx<f.bitmap.width;xx++){
      const after=rgba[(yy*f.bitmap.width+xx)*4+3];
      if(xx<pad||xx>=w+pad||yy<pad||yy>=h+pad){assert.equal(after,0);continue;}
      const prior=before[((yy-pad)*w+xx-pad)*4+3];assert(after<=prior+1,'no added source alpha');if(prior>=120){totalOpaque++;if(after>=119)keptOpaque++;}
    }
    a.seek(j);const right=createCanvas(640,320),left=createCanvas(640,320);
    a.draw(right.getContext('2d'),320,270,1,1/anim.scale);a.draw(left.getContext('2d'),320,270,-1,1/anim.scale);
    const r=alpha(right),l=alpha(left);let mismatch=0;
    for(let yy=0;yy<320;yy++)for(let xx=0;xx<640;xx++)if(Math.abs(r[(yy*640+xx)*4+3]-l[(yy*640+639-xx)*4+3])>2)mismatch++;
    assert(mismatch<10,name+' '+j+' mirror mismatch '+mismatch);assert(visible(r)>500);count++;
   }
  }
  assert.equal(count,i?28:27);assert(keptOpaque/totalOpaque>.997);
  console.log('PASS',id,count,'cinematic frames, crops, PNG padding, pivots, horizontal mirror; strong-alpha preservation',(100*keptOpaque/totalOpaque).toFixed(3)+'%');
  // Existing collision extents vs actual phase-mapped transformed visible art.
  const ranges=[];
  for(const [key,move] of Object.entries({...c.combat.attacks,special:c.abilities.special.move})){
   if(key==='special'&&c.abilities.special.targeting)continue;
   const clock=new window.Animator(c);clock.play(move.animation);a.play(key,{form:form.id,restart:true});let max=-Infinity,example='';
   for(const active of move.active){const j=clock.animation.frames.findIndex((f,k)=>(f.sourceIndex??k)===active.frame);clock.seek(j,clock.animation.frames[j].duration/2);a.seekTime(clock.progress*a.duration);const b=a.bounds(0,0,1,c.scale,true);
    for(const box of active.boxes){const excess=box.x+box.w-(b.x+b.w);if(excess>max){max=excess;example='logic #'+(j+1)+' visual #'+(a.index+1);}}
   }
   ranges.push([key,Math.round(max),example]);
  }
  console.log('HITBOX AUDIT',id,'max right edge past visible alpha (world units; negative = inside)',JSON.stringify(ranges));
  for(const [name,stance] of [['idle','standing'],['crouch','crouch'],['jump','air']]){a.play(name,{form:form.id});const bounds=a.bounds(0,0,1,c.scale,true);console.log('HURTBOX AUDIT',id,stance,JSON.stringify(c.combat.hurtboxes[stance]),'sprite bounds',JSON.stringify(bounds));}
 }
 const fresh=()=>new window.CombatArena(roster,{presentation:false});
 function setup(training=true){const a=fresh();if(training){a.setTraining(true);a.setUnlimitedEnergy(true);}else a.fighters.forEach(p=>p.ability.energy=100);tap(a,0,'ultimate');tap(a,1,'ultimate');return a;}
 const a=setup(),seenActivation=chars.map(()=>new Set()),seenReturn=chars.map(()=>new Set()),starts=[],ends=[];
 function noAura(p){const canvas=createCanvas(1200,650),view=new window.AbilityView(canvas.getContext('2d'),1200,650);view.aura(p,{scale:1,offsetX:0,offsetY:0},false);assert.equal(visible(alpha(canvas)),0);}
 steps(a,90,()=>a.fighters.forEach((p,i)=>{
  if(p.ability.cast){assert.equal(p.animator.current,'activation');assert.equal(p.animator.form,forms[i]);seenActivation[i].add(p.animator.index);if(p.animator.index===1)noAura(p);}
  if(p.ability.transform&&starts[i]===undefined){starts[i]=a.time;assert(Math.abs(p.ability.transform.until-a.time-10)<1e-8);}
 }));
 assert.deepEqual(seenActivation.map(s=>s.size),[7,8]);assert(starts.every(Number.isFinite));
 a.hitStop=.05;const time=a.time;steps(a,6);assert.equal(a.time,time);
 steps(a,1400,()=>a.fighters.forEach((p,i)=>{
   if(!p.ability.transform&&ends[i]===undefined){ends[i]=a.time;assert(Math.abs(ends[i]-starts[i]-10)<1e-6);assert.equal(p.ability.modifiers.speed,1);}
   if(p.ability.returning){assert.equal(p.animator.current,'return');assert.equal(p.animator.form,forms[i]);seenReturn[i].add(p.animator.index);}
 }));
 assert.deepEqual(seenReturn.map(s=>s.size),[8,8]);assert(a.fighters.every(p=>p.animator.form===null&&!p.ability.returning&&p.ability.energy===100));
 console.log('PASS simultaneous activation, all authored frames, 10-second durations, hit-stop, 8-frame return, base restore');
 // Mid-return inputs and expiration during attack do not impose an extra lock.
 for(const i of [0,1]){
  const b=setup();steps(b,90);const p=b.fighters[i];p.ability.transform.until=b.time+.025;steps(b,4);
  assert(p.ability.returning);assert.equal(p.animator.current,'return');noAura(p);
  b.input(i,'right',true);steps(b,1);assert(!p.ability.returning);assert.equal(p.animator.form,null);assert.equal(p.body.state,'walk');
  b.restart();assert(b.fighters.every(p=>!p.ability.cast&&!p.ability.transform&&!p.ability.returning&&p.animator.form===null));
  const d=setup();steps(d,90);const f=d.fighters[i];tap(d,i,'heavy');steps(d,1);assert(f.attack);f.ability.transform.until=d.time+.025;steps(d,4);assert(!f.ability.transform&&!f.ability.returning);assert.equal(f.animator.form,null);assert(f.attack);assert.equal(f.animator.position,f.attack.clock.position);
  const k=setup(false);steps(k,90);k.fighters[i].hp=0;k.endRound();assert.equal(k.winner,1-i);
  const seen=chars.map(()=>new Set());assert(k.fighters.every((p,j)=>p.animator.form===forms[j]&&!p.ability.transform));
  steps(k,130,()=>k.fighters.forEach((p,j)=>{assert.equal(p.animator.current,j===i?'defeat':'victory');seen[j].add(p.animator.index);}));
  assert.deepEqual(seen.map(s=>s.size),[6,6]);assert(k.fighters.every(p=>p.animator.finished&&p.animator.index===5));
  k.restart();assert(k.fighters.every(p=>p.hp===5000&&p.animator.form===null&&p.ability.energy===0&&!p.ability.returning));
  const m=setup(false);steps(m,90);m.fighters[i].ability.transform=null;m.fighters[1-i].hp=0;m.endRound();assert.equal(m.fighters[i].animator.form,null);assert.equal(m.fighters[1-i].animator.current,'defeat');
  const h=setup(false);steps(h,5);const v=h.fighters[i];v.ability.interrupt(h.time);assert(!v.ability.cast);steps(h,1);assert.equal(v.animator.form,null);h.restart();
 }
 // Actual contact-driven KO with both transformed, rather than only direct endRound.
 for(const i of [0,1]){
  const b=setup(false);steps(b,90);const p=b.fighters[i],q=b.fighters[1-i];
  b.physics.players[0].x=600-(p.body.halfWidth+q.body.halfWidth)/2;
  b.physics.players[1].x=600+(p.body.halfWidth+q.body.halfWidth)/2;b.physics.face();
  q.hp=1;tap(b,i,'heavy');for(let j=0;j<100&&b.phase==='fight';j++)steps(b);
  assert.equal(b.phase,'ko');assert.equal(b.winner,i);assert.equal(p.animator.current,'victory');assert.equal(q.animator.current,'defeat');
 }
 const double=setup(false);steps(double,90);double.fighters.forEach(p=>p.hp=0);double.endRound();assert.equal(double.winner,null);assert(double.fighters.every((p,i)=>p.animator.current==='defeat'&&p.animator.form===forms[i]));double.restart();
 console.log('PASS active-attack expiry, movement interruption, cast interruption, both transformed victory/defeat outcomes, mixed forms, double KO, resets');
 // Tick-for-tick equivalence versus beta art across deterministic random 2P inputs.
 const beta=roster.map((c,i)=>({...c,forms:{[forms[i]]:{...c.forms[forms[i]],animations:Object.fromEntries(Object.entries(c.forms[forms[i]].animations).filter(([,a])=>!a.cinematic))}}}));
 const pair=[fresh(),new window.CombatArena(beta,{presentation:false})];pair.forEach(a=>{a.setTraining(true);a.setUnlimitedEnergy(true);});
 const projection=a=>{const s=a.snapshot();s.players=s.players.map(({animation,form,frame,ability,...p})=>({...p,ability:{...ability,returning:null,state:ability.state==='returning'?'normal':ability.state}}));return JSON.stringify(s);};
 let seed=8127;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),actions=['left','right','jump','crouch','punch','kick','block','heavy','ultimate'];
 for(let j=0;j<12000;j++){
  if(j%1400===0)pair.forEach(a=>{a.restart();tap(a,0,'ultimate');tap(a,1,'ultimate');});
  if(j%11===0&&j%1400>120){const i=Math.floor(rnd()*2),k=actions[Math.floor(rnd()*actions.length)],d=rnd()>.46;pair.forEach(a=>a.input(i,k,d));}
  pair.forEach(a=>a.advance(1000/120));assert.equal(projection(pair[0]),projection(pair[1]),'gameplay differs from beta art '+j);assert.equal(JSON.stringify(pair[0].drainEvents()),JSON.stringify(pair[1].drainEvents()));
 }
 console.log('PASS 12,000 tick-by-tick multiplayer gameplay & event comparisons with beta art');
})().catch(err=>{console.error(err);process.exit(1)});
