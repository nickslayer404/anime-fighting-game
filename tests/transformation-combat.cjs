const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist');
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(){const c=createCanvas(1,1),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
const window={},context=vm.createContext({window,Image:LocalImage,document:{createElement:canvas},console});
const chars=['luffy','enel'],forms=['gear-second','amaru'],expected={light:6,heavy:6,airLight:6,airHeavy:6,block:4,special:10,hit:4};
for(const [i,c] of chars.entries())for(const p of ['character.js','abilities.js',forms[i]+'/form.js',forms[i]+'/combat/combat.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'assets/characters',c,p),'utf8'),context);
for(const p of ['assets','animation','physics','abilities','combat','ability-view'])vm.runInContext(fs.readFileSync(path.join(ROOT,'src',p+'.js'),'utf8'),context);
const tap=(a,p,k)=>{k=({light:'punch',heavy:'kick',special:'heavy'}[k]||k);a.input(p,k,true);a.input(p,k,false)};
function steps(a,n=1,fn=()=>{}){for(let i=0;i<n;i++){a.advance(1000/120);a.drainEvents();fn();}}
const alpha=(c)=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
function visible(data){let n=0;for(let i=3;i<data.length;i+=4)if(data[i]>=32)n++;return n;}
(async()=>{
 const loader=new window.CharacterAssets(),roster=[];
 for(const [i,id] of chars.entries()){
  const raw=window.CHARACTERS[id],c=await loader.load(raw),form=c.forms[forms[i]],a=new window.Animator(c);
  roster.push(c);assert.equal(c.issues.length,0);assert(form.bakedAura);assert.equal(raw.abilities.ultimate.form,form.id);
  assert.equal(Object.keys(form.animations).length,13);
  const audit=JSON.parse(fs.readFileSync(path.join(ROOT,raw.assetRoot,form.id,'combat','extraction-report.json')));assert.equal(audit.frameCount,42);assert(audit.frames.every(f=>f.border===0&&f.visible>500&&f.removed>0));
  const source=await loadImage(path.join(ROOT,raw.assetRoot,form.combatSource));assert.equal(source.width,1774);assert.equal(source.height,887);
  let count=0,totalOpaque=0,keptOpaque=0;
  for(const [name,n] of Object.entries(expected)){
   const anim=form.animations[name];assert(anim.available&&anim.combat);assert.equal(anim.frames.length,n);assert(a.play(name,{form:form.id,restart:true}));assert.equal(a.form,form.id);
   for(const [j,f] of anim.frames.entries()){
    const [x,y,w,h]=f.sourceRect;assert(x>=0&&y>=0&&x+w<=1774&&y+h<=887);assert.equal(w,f.bitmap.width);assert.equal(h,f.bitmap.height);assert(f.pivot[0]>0&&f.pivot[0]<w&&f.pivot[1]>0&&f.pivot[1]<h);
    assert.equal(f.warnings.length,0);const rgba=alpha(f.bitmap);assert(visible(rgba)>500);assert(rgba.some((v,i)=>i%4===3&&v===0));
    const original=createCanvas(w,h),oc=original.getContext('2d');oc.drawImage(source,x,y,w,h,0,0,w,h);const before=alpha(original);
    for(let k=3;k<rgba.length;k+=4){assert(rgba[k]<=before[k]+1,'no new painted alpha');if(before[k]>=120){totalOpaque++;if(rgba[k]>=119)keptOpaque++;}}
    for(let px=0;px<w;px++)assert(rgba[4*px+3]<32&&rgba[4*((h-1)*w+px)+3]<32,'vertical crop edge');
    for(let py=0;py<h;py++)assert(rgba[4*py*w+3]<32&&rgba[4*(py*w+w-1)+3]<32,'horizontal crop edge');
    a.seek(j);const right=createCanvas(420,260),left=createCanvas(420,260);
    a.draw(right.getContext('2d'),210,220,1,1/anim.scale);a.draw(left.getContext('2d'),210,220,-1,1/anim.scale);
    const r=alpha(right),l=alpha(left);let mismatch=0;
    for(let yy=0;yy<260;yy++)for(let xx=0;xx<420;xx++)if(Math.abs(r[(yy*420+xx)*4+3]-l[(yy*420+419-xx)*4+3])>2)mismatch++;
    assert(mismatch<10,name+' '+j+' mirror mismatch: '+mismatch);assert(visible(r)>500);count++;
   }
  }
  assert.equal(count,42);assert(keptOpaque/totalOpaque>.997);assert(a.play('idle',{restart:true}));assert.equal(a.form,null);
  console.log('PASS',id,form.id,count,'exact crops, transparency, bounds, pivots, horizontal mirror; strong-alpha preservation',(100*keptOpaque/totalOpaque).toFixed(3)+'%');
  // Invalid form animation is reported and falls back without shifting indices.
  const bad={...raw,id:id+'-incomplete',forms:{[form.id]:{...raw.forms[form.id],animations:{light:{...raw.forms[form.id].animations.light,frames:[raw.forms[form.id].animations.light.frames[0],{src:'nonexistent.png',rect:[0,0,2,2]}]}}}}};
  const partial=await loader.load(bad);assert(partial.issues.some(e=>e.animation===form.id+'/light'&&e.severity==='error'));assert(!new window.Animator(partial).has('light',form.id));assert(new window.Animator(partial).has('idle'));
 }
 // Compare game outcomes with the alpha-style roster (same movement art, no
 // transformed combat art), on each 120 Hz tick: visuals must not alter gameplay.
 const alphaRoster=roster.map((c,i)=>({...c,forms:{[forms[i]]:{...c.forms[forms[i]],animations:Object.fromEntries(Object.entries(c.forms[forms[i]].animations).filter(([,a])=>!a.combat))}}}));
 const fresh=chars=>new window.CombatArena(chars,{presentation:false});
 function pair(){const a=fresh(roster),b=fresh(alphaRoster);for(const q of [a,b]){for(const p of q.fighters)p.ability.energy=100;tap(q,0,'ultimate');tap(q,1,'ultimate');}return [a,b];}
 const projection=a=>{const s=a.snapshot();s.players=s.players.map(({animation,form,frame,...p})=>p);return JSON.stringify(s);};
 function tickPair(pair,n=1,fn=()=>{}){let events=[];for(let j=0;j<n;j++){for(const a of pair)a.advance(1000/120);const [a,b]=pair;assert.equal(projection(a),projection(b),'game state changed at tick '+j);const ea=a.drainEvents(),eb=b.drainEvents();assert.equal(JSON.stringify(ea),JSON.stringify(eb),'events changed');events.push(...ea);fn(a,b,ea);}return events;}
 function close(a,reverse){const [p,q]=a.physics.players;p.x=600-(p.halfWidth+q.halfWidth)/2;q.x=600+(p.halfWidth+q.halfWidth)/2;if(reverse)[p.x,q.x]=[q.x,p.x];a.physics.face();}
 const input=(pair,i,key)=>pair.forEach(a=>tap(a,i,key));
 for(const [i,id] of chars.entries()){
  const form=forms[i];let seen=new Set();
  for(const key of ['light','heavy','airLight','airHeavy','special']){
   const pp=pair();tickPair(pp,90);const [a]=pp,p=a.fighters[i],q=a.fighters[1-i];
   assert(p.ability.transform&&q.ability.transform);
   pp.forEach(a=>{close(a,true);for(const f of a.fighters)f.ability.energy=100;});
   if(key.startsWith('air')){input(pp,i,'jump');input(pp,1-i,'jump');tickPair(pp,6);}
   input(pp,i,key==='special'?'special':key.toLowerCase().endsWith('light')?'light':'heavy');
   let count=0;const indices=new Set();
   tickPair(pp,1);
   assert.equal(p.attack.key,key);assert.equal(p.animator.form,form);assert.equal(p.animator.current,key);assert.notEqual(p.attack.clock,p.animator);
   const auraCanvas=createCanvas(1200,625),view=new window.AbilityView(auraCanvas.getContext('2d'),1200,625);view.aura(p,{scale:1,offsetX:0,offsetY:0},false);assert.equal(visible(alpha(auraCanvas)),0,'transformed combat sprites must not duplicate procedural aura');
   tickPair(pp,320,()=>{if(p.attack){assert.equal(p.animator.form,form);assert.equal(p.animator.current,key);indices.add(p.animator.index);count++;}
      if(q.reaction){assert.equal(q.animator.form,forms[1-i]);assert.equal(q.animator.current,'hit');seen.add('hit');}});
   assert(count>0);assert(indices.size>=3);seen.add(key);
   assert.equal(p.animator.form,form);assert(!p.attack);
  }
  const pp=pair();tickPair(pp,90);const [a]=pp,p=a.fighters[i];pp.forEach(a=>close(a,true));
  pp.forEach(a=>a.input(i,'block',true));tickPair(pp,1);assert.equal(p.animator.current,'block');assert.equal(p.animator.form,form);
  input(pp,1-i,'light');const events=tickPair(pp,100);assert(events.some(e=>e.kind==='block'));seen.add('block');
  pp.forEach(a=>a.input(i,'block',false));tickPair(pp,15);assert.equal(p.animator.form,form);
  // Expiration during each kind of move, guard and hit reaction never restarts its clock.
  for(const key of ['light','heavy','airLight','airHeavy','special','block','hit']){
   const qq=pair();tickPair(qq,90);const [a]=qq,p=a.fighters[i];qq.forEach(a=>{close(a,false);a.fighters[i].ability.energy=100;});
   if(key.startsWith('air')){input(qq,i,'jump');input(qq,1-i,'jump');tickPair(qq,6);}
   if(key==='hit'){
     input(qq,1-i,'heavy');
     for(let j=0;j<90&&!p.reaction;j++)tickPair(qq);
     assert(p.reaction);assert.equal(p.animator.current,'hit');
   }else if(key==='block'){qq.forEach(a=>a.input(i,'block',true));tickPair(qq,1);}
   else{input(qq,i,key==='special'?'special':key.toLowerCase().endsWith('light')?'light':'heavy');tickPair(qq,1);assert.equal(p.attack.key,key);}
   assert.equal(p.animator.form,form);
   qq.forEach(a=>a.fighters[i].ability.transform.until=a.time+.025);
   let expired=false;
   for(let j=0;j<120&&!expired;j++)tickPair(qq,1,()=>{if(!p.ability.transform){
     expired=true;assert.equal(p.animator.form,null);
     if(p.attack){assert.equal(p.animator.current,p.attack.move.animation);assert.equal(p.animator.index,p.attack.clock.index);assert.equal(p.animator.rate,p.attack.clock.rate);assert.equal(p.animator.position,p.attack.clock.position);}
   }});
   assert(expired,key+' expiry');tickPair(qq,90);
  }
  assert.equal(seen.size,7);
  console.log('PASS',id,'all 7 transformed combat animation states, active attacks/block/hit expiration, mirrored contact, gameplay & events tick-identical to alpha-style fallback');
 }
 const pp=pair();tickPair(pp,90);pp.forEach(a=>a.fighters.forEach(p=>p.ability.energy=100));input(pp,0,'special');input(pp,1,'special');tickPair(pp,1);assert(pp[0].fighters.every(p=>p.attack?.key==='special'&&p.animator.form));
 // Stress with randomized inputs, repeated real transformations and active expiry.
 let seed=7713;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),actions=['left','right','jump','crouch','punch','kick','block','heavy','ultimate'];
 pp.forEach(a=>{a.setTraining(true);a.setUnlimitedEnergy(true);});
 for(let j=0;j<12000;j++){
  if(j%1000===0){pp.forEach(a=>a.restart());input(pp,0,'ultimate');input(pp,1,'ultimate');}
  if(j%7===0){const i=Math.floor(rnd()*2),k=actions[Math.floor(rnd()*actions.length)],d=rnd()>.42;pp.forEach(a=>a.input(i,k,d));}
  tickPair(pp);
 }
 console.log('PASS simultaneous transformations and specials, 12,000 tick-by-tick randomized gameplay equivalence checks');
})().catch(err=>{console.error(err);process.exit(1)});
