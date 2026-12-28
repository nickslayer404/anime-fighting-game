const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist');
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(){const c=createCanvas(1,1),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
const window={},context=vm.createContext({window,Image:LocalImage,document:{createElement:canvas},console});
const chars=['luffy','enel'],forms=['gear-second','amaru'],expected={idle:6,walk:6,run:8,jump:6,crouch:4,landing:4};
for(const [i,c] of chars.entries())for(const p of ['character.js','abilities.js',forms[i]+'/form.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'assets/characters',c,p),'utf8'),context);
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
  assert.equal(Object.keys(form.animations).length,6);
  const audit=JSON.parse(fs.readFileSync(path.join(ROOT,raw.assetRoot,form.id,'extraction-report.json')));assert.equal(audit.frameCount,34);assert(audit.frames.every(f=>f.border===0&&f.visible>500&&f.removed>0));
  const source=await loadImage(path.join(ROOT,raw.assetRoot,form.source));assert.equal(source.width,1774);assert.equal(source.height,887);
  let count=0,totalOpaque=0,keptOpaque=0;
  for(const [name,n] of Object.entries(expected)){
   const anim=form.animations[name];assert(anim.available);assert.equal(anim.frames.length,n);assert(a.play(name,{form:form.id,restart:true}));assert.equal(a.form,form.id);
   for(const [j,f] of anim.frames.entries()){
    const [x,y,w,h]=f.sourceRect;assert(x>(i===0?300:200)&&y>=0&&x+w<=1774&&y+h<=887);assert.equal(w,f.bitmap.width);assert.equal(h,f.bitmap.height);assert(f.pivot[0]>0&&f.pivot[0]<w&&f.pivot[1]>0&&f.pivot[1]<h);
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
  assert.equal(count,34);assert(keptOpaque/totalOpaque>.997);assert(a.play('idle',{restart:true}));assert.equal(a.form,null);
  console.log('PASS',id,form.id,count,'exact crops, transparency, bounds, pivots, horizontal mirror; strong-alpha preservation',(100*keptOpaque/totalOpaque).toFixed(3)+'%');
  // Invalid form animation is reported and falls back without shifting indices.
  const bad={...raw,id:id+'-incomplete',forms:{[form.id]:{...raw.forms[form.id],animations:{idle:{...raw.forms[form.id].animations.idle,frames:[raw.forms[form.id].animations.idle.frames[0],{src:'nonexistent.png',rect:[0,0,2,2]}]}}}}};
  const partial=await loader.load(bad);assert(partial.issues.some(e=>e.animation===form.id+'/idle'&&e.severity==='error'));assert(!new window.Animator(partial).has('idle',form.id));assert(new window.Animator(partial).has('idle'));
 }
 function fresh(){const a=new window.CombatArena(roster,{presentation:false});a.setTraining(true);a.setUnlimitedEnergy(true);return a;}
 for(const [i,id] of chars.entries()){
  const form=forms[i],a=fresh(),p=a.fighters[i],dir=i===0?'left':'right';
  tap(a,i,'ultimate');steps(a,1);assert(p.ability.cast);assert.equal(p.animator.form,null);
  steps(a,90);assert(p.ability.transform);assert.equal(p.animator.form,form);
  const seen={};const collect=()=>{const an=p.animator;if(an.form===form)(seen[an.current]??=new Set()).add(an.index);};
  steps(a,110,collect);a.input(i,dir,true);steps(a,90,collect);a.input(i,dir,false);steps(a,3,collect);
  tap(a,i,dir);steps(a,4,collect);a.input(i,dir,true);steps(a,85,collect);a.input(i,dir,false);steps(a,30,collect);
  tap(a,i,'jump');steps(a,150,collect);
  a.input(i,'crouch',true);steps(a,40,collect);a.input(i,'crouch',false);steps(a,20,collect);
  for(const [name,n] of Object.entries(expected))assert.equal(seen[name]?.size,n,id+' '+name+' indices: '+[...(seen[name]||[])]);
  const viewCanvas=createCanvas(1200,625),view=new window.AbilityView(viewCanvas.getContext('2d'),1200,625),projection={scale:1,offsetX:0,offsetY:0};
  view.aura(p,projection,false);assert.equal(visible(alpha(viewCanvas)),0,'no duplicate procedural aura');
  tap(a,i,'light');steps(a,1);assert(p.attack);assert.equal(p.animator.form,null,'use authored base combat');view.aura(p,projection,false);assert(visible(alpha(viewCanvas))>0,'procedural aura during base combat');
  steps(a,100);assert(p.ability.transform);assert.equal(p.animator.form,form);
  a.input(i,'block',true);steps(a,1);assert.equal(p.animator.current,'block');assert.equal(p.animator.form,null);a.input(i,'block',false);steps(a,1);assert.equal(p.animator.form,form);
  steps(a,1200);assert(!p.ability.transform);assert.equal(p.animator.form,null);assert.equal(p.ability.modifiers.speed,1);
  a.restart();assert.equal(p.animator.form,null);assert.equal(p.ability.energy,100);
  console.log('PASS',id,'all 34 movement frames via actual simulation; activation/base combat/guard/aura/expiry/reset');
 }
 const arena=fresh();tap(arena,0,'ultimate');tap(arena,1,'ultimate');steps(arena,90);assert.deepEqual(Array.from(arena.fighters,p=>p.animator.form),forms);
 arena.setTraining(false);assert(arena.fighters.every(p=>!p.ability.transform&&p.animator.form===null));arena.fighters[0].ability.energy=100;tap(arena,0,'ultimate');steps(arena,90);assert.equal(arena.fighters[0].animator.form,forms[0]);arena.fighters[1].hp=0;arena.endRound();assert(arena.fighters.every(p=>!p.ability.transform&&p.animator.form===null));
 console.log('PASS simultaneous transformations, training exit and KO restore original sprites');
})().catch(err=>{console.error(err);process.exit(1)});
