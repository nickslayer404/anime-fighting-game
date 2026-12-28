const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist');
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(){const c=createCanvas(1,1),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
const window={},context=vm.createContext({window,Image:LocalImage,document:{createElement:canvas},console});
const chars=['luffy','enel'],forms=['gear-second','amaru'],expected={activation:8,victory:6,defeat:6,return:8};
for(const [i,c] of chars.entries())for(const p of ['character.js','abilities.js',forms[i]+'/form.js',forms[i]+'/combat/combat.js',forms[i]+'/cinematic/cinematic.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'assets/characters',c,p),'utf8'),context);
for(const p of ['assets','animation','physics','abilities','combat','ability-view'])vm.runInContext(fs.readFileSync(path.join(ROOT,'src',p+'.js'),'utf8'),context);
for(const p of ['cpu','roster','selection','physics-view'])vm.runInContext(fs.readFileSync(path.join(ROOT,'src',p+'.js'),'utf8'),context);
const tap=(a,p,k)=>{a.input(p,k,true);a.input(p,k,false)};
function steps(a,n=1,fn=()=>{}){for(let i=0;i<n;i++){a.advance(1000/120);a.drainEvents();fn();}}
const alpha=(c)=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
function visible(data){let n=0;for(let i=3;i<data.length;i+=4)if(data[i]>=32)n++;return n;}
(async()=>{
 const loader=new window.CharacterAssets(),registry=new window.CharacterRegistry(Object.values(window.CHARACTERS));
 await registry.load(loader,c=>new window.CombatArena([c,c],{presentation:false}));
 assert.deepEqual(Array.from(registry.ids),['luffy','enel']);
 assert.throws(()=>registry.register(window.CHARACTERS.luffy),/duplicate/);
 const single=new window.CharacterRegistry([window.CHARACTERS.enel]);
 await single.load(loader,c=>new window.CombatArena([c,c],{presentation:false}));
 assert.deepEqual(Array.from(single.defaults()),['enel','enel']);
 const invalid=new window.CharacterRegistry([{...window.CHARACTERS.enel,id:'invalid-test-config',animations:{}},window.CHARACTERS.luffy]);
 await invalid.load(loader,c=>new window.CombatArena([c,c],{presentation:false}));
 assert.deepEqual(Array.from(invalid.ids),['luffy']);assert(!invalid.isPlayable('invalid-test-config'));assert(invalid.entries.get('invalid-test-config').error);
 // A future registry entry requires no name-dependent selection logic. Test with
 // synthetic config metadata only (not registered in production, no new art).
 const extension=new window.CharacterRegistry([window.CHARACTERS.luffy,window.CHARACTERS.enel,{...window.CHARACTERS.enel,id:'test-only-extension',name:'Registry fixture'}]);
 await extension.load(loader,c=>new window.CombatArena([c,c],{presentation:false}));
 assert.equal(extension.ids.length,3);assert.equal(extension.random(()=>.999),'test-only-extension');
 const s=new window.SelectionSession(registry,{rng:()=>.999});
 assert.equal(s.phase,'selection');assert(!s.start());assert(!s.choose(0,'unregistered'));
 s.choose(0,window.SelectionRandom);assert(s.confirm(0));assert.equal(s.players[0].resolved,'enel');assert(!s.move(0,1));assert(s.cancel(0));
 assert(s.choose(0,'luffy'));assert.equal(typeof s.toggleForm,'undefined');assert.equal(s.players[0].form,null);assert.equal(s.players[1].form,null);
 assert(s.confirm(0));assert(s.confirm(1));assert(s.ready);assert(s.start());assert.equal(s.phase,'arena');assert(s.confirmArena('skypiea'));assert.equal(s.phase,'vs');assert(s.players.every(p=>p.form===null));assert.equal(s.advance(400),null);
 assert(s.back());assert.equal(s.phase,'arena');assert(s.cancelArena());assert(s.players.every(p=>p.confirmed));assert.equal(s.phase,'selection');
 s.setMode('training');s.start();s.confirmArena('wano');assert.equal(s.advance(0,true).mode,'training');assert.equal(s.advance(1000,true),null);
 s.open(['enel','luffy'],'local');assert.equal(s.mode,'local');assert(s.move(0,1));assert.equal(s.players[0].choice,'@random');assert(s.move(0,1));assert.equal(s.players[0].choice,'luffy');
 console.log('PASS registry registration, validation, expansion, one-character mirror defaults, deterministic random, independent picks, normal-only previews, lock/cancel, VS skip/back and once-only start');
 // Use real approved art for every selection preview, every idle frame and form.
 for(const c of registry.available)for(const i of [0,1]){
  const canvas=createCanvas(420,340),p=new window.SelectionPreview(canvas,c,i);
  for(const form of [null]){
   for(let f=0;f<p.animator.animation.frames.length;f++){
    p.animator.seek(f);p.draw(0,true);const b=p.animator.bounds(210,315,i===0?1:-1,p.scale,true);
    assert(b.x>=0&&b.y>=0&&b.x+b.w<=420&&b.y+b.h<=340,'Preview clipping '+c.id+' '+form+' '+f);
    assert(visible(alpha(canvas))>500);
   }
  }
  const before=p.animator.index;p.draw(110,true);assert.equal(p.animator.index,before);p.draw(180,false);assert.notEqual(p.animator.index,before);
 }
 console.log('PASS real Canvas selection previews, all normal idle frames, stable fit, horizontal facing, reduced-motion freeze');
 const close=a=>{const [p,q]=a.physics.players;p.x=600-(p.halfWidth+q.halfWidth)/2;q.x=600+(p.halfWidth+q.halfWidth)/2;a.physics.face();};
 for(const id1 of registry.ids)for(const id2 of registry.ids){
  s.open([id1,id2]);s.confirm(0);s.confirm(1);s.start();s.confirmArena('skypiea');
  const result=s.advance(0,true),pair=Array.from(result.ids,id=>registry.get(id));
  const arena=new window.CombatArena(pair,{presentation:false}),[p,q]=arena.fighters;
  assert.notEqual(p,q);assert.notEqual(p.body,q.body);assert.notEqual(p.animator,q.animator);assert.notEqual(p.body.input,q.body.input);assert.notEqual(p.ability,q.ability);assert.notEqual(p.ability.cooldowns,q.ability.cooldowns);assert.notEqual(p.ability.held,q.ability.held);assert.notEqual(p.combo,q.combo);
  assert.deepEqual(Array.from(arena.snapshot().players,b=>b.id),[id1,id2]);
  close(arena);tap(arena,0,'light');for(let j=0;j<90&&q.hp===5000;j++)steps(arena);
  assert(q.hp<5000&&p.hp===5000);assert(p.attack?.hitTargets.has(1)||p.combo.count>0);
  arena.restart();p.ability.energy=100;q.ability.energy=100;
  tap(arena,0,'ultimate');steps(arena,90);assert(p.ability.transform&&!q.ability.transform);assert(p.ability.cooldowns.ultimate>0&&q.ability.cooldowns.ultimate===0);assert(p.ability.energy<q.ability.energy);assert.equal(q.animator.form,null);
  tap(arena,1,'ultimate');steps(arena,90);assert(q.ability.transform&&p.ability.transform);assert.notEqual(p.ability.transform,q.ability.transform);assert(p.ability.transform.until<q.ability.transform.until);
  assert.equal(p.animator.form,p.body.character.abilities.ultimate.form);assert.equal(q.animator.form,q.body.character.abilities.ultimate.form);
  steps(arena,870);assert(!p.ability.transform&&q.ability.transform);steps(arena,200);assert(!q.ability.transform);
  arena.restart();p.ability.energy=100;q.ability.energy=100;tap(arena,0,'ultimate');tap(arena,1,'ultimate');steps(arena,90);
  close(arena);q.hp=1;tap(arena,0,'heavy');for(let j=0;j<100&&arena.phase==='fight';j++)steps(arena);
  assert.equal(arena.winner,0);assert.equal(arena.phase,'ko');assert.equal(p.animator.current,'victory');assert.equal(q.animator.current,'defeat');
  const round=arena.round;arena.restart();assert.equal(arena.round,round+1);assert(arena.fighters.every(f=>f.hp===5000&&f.ability.energy===25&&!f.ability.transform&&!f.ability.cast&&!f.ability.returning&&f.animator.form===null&&f.ability.cooldowns.ultimate===0));
  assert.deepEqual(Array.from(arena.snapshot().players,b=>b.id),[id1,id2]);
  arena.setTraining(true);arena.setUnlimitedEnergy(true);close(arena);tap(arena,1,'light');steps(arena,100);assert(arena.fighters.every(f=>f.hp===5000&&f.ability.energy===100));
  const movement=new window.PhysicsArena(pair);movement.input(0,'right',true);movement.advance(100);assert(movement.players[0].x>movement.world.width*.32);assert.equal(movement.players[1].x,movement.world.width*.68);
  console.log('PASS matchup',id1,'vs',id2,'independent fighters/input/HP/energy/cooldown/transforms, staggered expiry, actual KO, rematch/training and movement');
 }
})().catch(err=>{console.error(err);process.exit(1)});
