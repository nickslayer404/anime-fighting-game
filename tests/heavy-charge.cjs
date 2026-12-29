const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../dist'),window={},context=vm.createContext({window});
for(const p of ['src/animation.js','src/physics.js','src/abilities.js','src/combat.js','src/heavy-charge-view.js','src/ability-view.js',
 'assets/characters/luffy/character.js','assets/characters/enel/character.js','assets/characters/luffy/abilities.js','assets/characters/enel/abilities.js',
 'assets/characters/luffy/gear-second/form.js','assets/characters/enel/amaru/form.js','assets/characters/luffy/gear-second/combat/combat.js','assets/characters/enel/amaru/combat/combat.js'])
  vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context);
const {HeavyChargeView:Charge,AbilityView,CombatArena,CHARACTERS}=window;
const step=a=>a.advance(1000/120),tap=(a,p,k)=>{a.input(p,k,true);a.input(p,k,false);};
const projection={scale:.8,offsetX:0,offsetY:0};
function arena(ids){return new CombatArena(ids.map(id=>CHARACTERS[id]),{presentation:false});}
function separate(a,reverse){a.fighters[0].body.x=reverse?1050:150;a.fighters[1].body.x=reverse?150:1050;a.physics.face();}
function charge(f,p=projection,opt={}){return Charge.sample(f,p,opt);}
(async()=>{
 const file='assets/vfx/heavy-charge/atlas.webp',atlas=await loadImage(path.join(root,file));
 assert.equal(atlas.width,2048);assert.equal(atlas.height,640);
 const ca=createCanvas(2048,640),ac=ca.getContext('2d');ac.drawImage(atlas,0,0);
 const data=ac.getImageData(0,0,2048,640).data,hashes=new Set();
 const crypto=require('node:crypto');
 for(let row=0;row<2;row++)for(let col=0;col<8;col++){
   let visible=0,translucent=0,orange=0,blue=0;
   const cell=ac.getImageData(col*256,row*320,256,320);
   for(let y=0;y<320;y++)for(let x=0;x<256;x++){
     const i=(y*256+x)*4,a=cell.data[i+3];
     if(x<2||y<2||x>=254||y>=318)assert.equal(a,0,'transparent padding');
     if(a){visible++;if(a<255)translucent++;if(a>100){orange+=cell.data[i]>cell.data[i+2]+30;blue+=cell.data[i+2]>cell.data[i]+30;}}
   }
   assert(visible>100&&visible<256*320&&translucent>100,'nonempty translucent frame');
   assert(row?blue>orange:orange>blue,'correct frame color group');
   hashes.add(crypto.createHash('sha256').update(cell.data).digest('hex'));
 }
 assert.equal(hashes.size,16);
 await assert.rejects(Charge.load({image:async()=>({naturalWidth:1,naturalHeight:1})}),/dimensions/);
 await Charge.load({image:async url=>{assert.equal(url,file);return atlas;}});
 assert.equal(Charge.image,atlas);
 console.log('PASS 16 unique nonempty transparent, padded, correctly colored atlas cells; invalid dimensions rejected');
 const canvas=createCanvas(960,500),ctx=canvas.getContext('2d'),view=new AbilityView(ctx,960,500);
 let draws=[];const native=ctx.drawImage.bind(ctx);ctx.drawImage=(...args)=>{if(args[0]===atlas)draws.push({args,alpha:ctx.globalAlpha});return native(...args);};
 const render=(a,expected,opts={})=>{draws=[];const before=JSON.stringify(a.snapshot());ctx.clearRect(0,0,960,500);view.attacks(a,projection,!!opts.reducedMotion,!!opts.reducedFlash);assert.equal(draws.length,expected);assert.equal(JSON.stringify(a.snapshot()),before,'renderer must not mutate combat');assert.equal(ctx.globalAlpha,1);return draws;};
 for(const ids of [['luffy','enel'],['enel','luffy'],['luffy','luffy'],['enel','enel']])for(const transformed of [false,true])for(const reverse of [false,true]){
   const a=arena(ids);separate(a,reverse);
   if(transformed){a.fighters.forEach((f,i)=>{f.ability.energy=100;tap(a,i,'ultimate');});for(let i=0;i<100;i++)step(a);assert(a.fighters.every(f=>f.ability.transform));}
   a.fighters.forEach((f,i)=>tap(a,i,'heavy'));step(a);
   const seen=[new Set(),new Set()],counts=[Array(8).fill(0),Array(8).fill(0)],previous=[-1,-1];
   const phases=[new Set(),new Set()];let ticking=0;
   while(a.fighters.some(f=>f.attack)){
     let expected=0;
     for(const [i,f] of a.fighters.entries()){
       phases[i].add(f.attack?.phase);
       const s=charge(f);
       if(f.attack?.phase==='preparation'){
         assert(s,'preparation charge');assert.equal(s.row,ids[i]==='luffy'?0:1);assert.equal(s.side,f.body.facing);
         if(transformed)assert(f.animator.form);
         seen[i].add(s.frame);counts[i][s.frame]++;assert(s.frame>=previous[i]);previous[i]=s.frame;expected++;
         const zoom=charge(f,{scale:1.6,offsetX:25,offsetY:9});assert(Math.abs(zoom.x-(2*s.x+25))<=2);assert(Math.abs(zoom.y-(2*s.y+9))<=2);assert.equal(zoom.scale,2*s.scale);
         const dim=charge(f,projection,{reducedFlash:true});assert.equal(dim.frame,s.frame);assert(dim.alpha<=.300001&&dim.alpha<s.alpha);
         assert.equal(charge(f,projection,{reducedMotion:true}).frame,3);
       }else assert.equal(s,null,'no charge in active/recovery');
     }
     if(ticking%12===0||ticking===1){const ds=render(a,expected,{reducedFlash:true});for(const d of ds)assert(d.alpha<=.300001);}
     step(a);assert(++ticking<350);
   }
   for(let i=0;i<2;i++){
     assert.equal(seen[i].size,8);const duration=ids[i]==='luffy'?1:1.5;
     for(const n of counts[i])assert(Math.abs(n-duration*120/8)<=1,'frame held for equal share of preparation');
     assert(phases[i].has('active')&&phases[i].has('recovery'));
   }
   render(a,0);a.restart();render(a,0);
 }
 console.log('PASS 16 match/form/direction combinations, all eight phase-synchronized frames, camera, reduced flash/motion, simultaneous charges, no charge after active/recovery or rematch');
 // Interrupt both normal and transformed charge via the actual hit logic.
 for(const id of ['luffy','enel'])for(const transformed of [false,true]){
   const a=arena([id,id==='luffy'?'enel':'luffy']);const [p,q]=a.fighters;
   p.body.x=600-(p.body.halfWidth+q.body.halfWidth)/2;q.body.x=600+(p.body.halfWidth+q.body.halfWidth)/2;a.physics.face();
   if(transformed){p.ability.energy=100;tap(a,0,'ultimate');for(let i=0;i<100;i++)step(a);assert(p.ability.transform);}
   tap(a,0,'heavy');step(a);render(a,1);tap(a,1,'punch');
   for(let i=0;i<90&&!p.reaction;i++)step(a);
   assert(p.reaction&&!p.attack,'heavy interrupted');render(a,0);a.restart();render(a,0);
 }
 // Also check a form ending mid-charge without restarting the VFX clock.
 for(const id of ['luffy','enel']){
   const a=arena([id,id]),p=a.fighters[0];separate(a,false);p.ability.energy=100;tap(a,0,'ultimate');
   for(let i=0;i<100;i++)step(a);assert(p.ability.transform);p.ability.transform.until=a.time+.25;
   tap(a,0,'heavy');step(a);assert(p.ability.transform&&charge(p));let prev=charge(p).frame;
   for(let i=0;i<45;i++){step(a);const s=charge(p);assert(s&&s.frame>=prev);prev=s.frame;}
   assert(!p.ability.transform&&p.animator.form===null);
 }
 console.log('PASS interrupted charges, resets, and transformation expiry mid-preparation');
})().catch(err=>{console.error(err);process.exitCode=1;});
