const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist');
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
const els=new Map();const events={};const raf=[];
class Element{
  constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.style={};this.attributes={};this.events={};this.hidden=false;this.open=false;this.textContent='';this.value='';this.className='';this.classList={toggle:(name,on)=>{let classes=new Set(this.className.split(/\s+/).filter(Boolean));if(on)classes.add(name);else classes.delete(name);this.className=[...classes].join(' ')}};}
  setAttribute(k,v){this.attributes[k]=v;}
  append(...args){this.children.push(...args)}
  replaceChildren(...args){this.children=args}
  addEventListener(event,fn){(this.events[event]??=[]).push(fn)}
  emit(event,extra={}){for(const fn of this.events[event]??[])fn({target:this,detail:1,...extra})}
  focus(){}
  matches(s){return s.split(',').includes(this.tag)}
  showModal(){this.open=true}close(){this.open=false}
}
function makeCanvas(w=1,h=1){const c=createCanvas(w,h),orig=c.getContext.bind(c); c.getContext=(...args)=>{const ctx=orig(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true}return ctx;};const el=new Element('canvas');for(const k of ['setAttribute','focus','matches','addEventListener'])c[k]=el[k].bind(el);c.style={};c.classList=el.classList;return c}
const canvas=makeCanvas(960,500);els.set('canvas',canvas);els.set('portrait-1',makeCanvas(72,72));els.set('portrait-2',makeCanvas(72,72));els.set('select-preview-1',makeCanvas(420,340));els.set('select-preview-2',makeCanvas(420,340));
function $(id){if(!els.has(id))els.set(id,new Element());return els.get(id)}
const document={getElementById:$,createElement:t=>t==='canvas'?makeCanvas():new Element(t),querySelectorAll:s=>s==='.roster-btn'?$('roster').children:s==='.anim-btn'?$('animation-list').children:[]};
const window={addEventListener:(e,fn)=>{(events[e]??=[]).push(fn)}};
const context=vm.createContext({window,document,Image:LocalImage,console,requestAnimationFrame:fn=>raf.push(fn),setTimeout:()=>0,clearTimeout:()=>{}});
for(const p of ['assets/characters/luffy/character.js','assets/characters/enel/character.js','assets/characters/nick-slayer/frames.js','assets/characters/nick-slayer/character.js','assets/characters/mitsos/frames.js','assets/characters/mitsos/character.js','assets/characters/luffy/abilities.js','assets/characters/enel/abilities.js','assets/characters/nick-slayer/abilities.js','assets/characters/mitsos/abilities.js','assets/characters/mitsos/vfx/manifest.js','assets/characters/nick-slayer/vfx/manifest.js','assets/characters/luffy/ai.js','assets/characters/enel/ai.js','assets/characters/luffy/gear-second/form.js','assets/characters/enel/amaru/form.js','assets/characters/luffy/gear-second/combat/combat.js','assets/characters/enel/amaru/combat/combat.js','assets/characters/luffy/gear-second/cinematic/cinematic.js','assets/characters/enel/amaru/cinematic/cinematic.js','src/assets.js','src/animation.js','src/motion.js','src/physics.js','src/physics-view.js','src/abilities.js','src/projectiles.js','src/combat.js','src/cpu.js','src/heavy-charge-view.js','src/nick-vfx.js','src/mitsos-vfx.js','src/ability-view.js','src/combat-view.js','src/roster.js','src/selection.js','assets/arenas/registry.js','src/stage.js','src/arena-selection.js','src/audio.js','src/main-menu.js','src/combat-hud.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,p),'utf8'),context);
Object.assign(context,{Animator:window.Animator,CharacterAssets:window.CharacterAssets,FighterMotion:window.FighterMotion,PhysicsArena:window.PhysicsArena,PhysicsView:window.PhysicsView,CombatArena:window.CombatArena,CombatView:window.CombatView});
vm.runInContext(fs.readFileSync(path.join(ROOT,'src/preview.js'),'utf8'),context);
let time=100;
function advance(ms,step=16){for(let i=0;i<ms;i+=step){time+=Math.min(step,ms-i);assert(raf.length);raf.shift()(time);}}
function ready(){const s=()=>window.previewDiagnostics().combat;for(let i=0;i<32&&s().matchState!=='FIGHTING';i++)advance(250,250);assert.equal(s().matchState,'FIGHTING');}
function click(id){$(id).emit('click')}
function clickAnimation(id){$('animation-list').children.find(e=>e.dataset.animation===id).emit('click')}
function clickCharacter(id){$('roster').children.find(e=>e.dataset.character===id).emit('click')}
function key(type,key,repeat=false){for(const fn of events[type]??[])fn({key,target:canvas,preventDefault(){},repeat})}
(async()=>{
  for(let i=0;i<100&&!window.previewDiagnostics;i++)await new Promise(r=>setTimeout(r,20));
  const state=()=>window.previewDiagnostics();
  assert(window.previewDiagnostics,'Preview initialized');
  assert($('master-volume-panel').hidden);assert.equal($('global-mute').attributes['aria-expanded'],'false');
  $('global-mute').emit('click');assert(!$('master-volume-panel').hidden);assert(!state().audio.muted);
  $('quick-master-volume').value='42';$('quick-master-volume').emit('input');assert.equal(state().audio.master,.42);assert.equal($('master-value').textContent,'42%');assert.equal($('quick-master-value').textContent,'42%');
  $('quick-mute').emit('click');assert(state().audio.muted);assert.equal(state().audio.master,.42);$('quick-mute').emit('click');assert(!state().audio.muted);
  $('quick-master-volume').value='100';$('quick-master-volume').emit('input');$('global-mute').emit('click');assert($('master-volume-panel').hidden);
  assert.equal(state().mode,'menu');assert.equal($('character-select').hidden,true);
  const request=kind=>state().audio.ui.requests[kind];
  const cue=(kind,fn)=>{const before=request(kind);fn();assert.equal(request(kind),before+1,kind+' semantic cue');};
  assert.deepEqual(Object.values(state().audio.ui.requests),[0,0,0]);
  cue('navigation',()=>key('keydown','ArrowDown'));const held=request('navigation');key('keydown','ArrowDown',true);assert.equal(request('navigation'),held);
  cue('confirm',()=>click('menu-play'));assert.equal(state().selection.mode,'cpu');cue('back',()=>key('keydown','Escape'));assert.equal(state().mode,'menu');
  click('menu-training');assert.equal(state().selection.mode,'training');click('main-menu-home');
  cue('confirm',()=>click('menu-settings'));assert.equal(state().menuPanel,'settings');$('menu-motion').emit('change',{target:{checked:true}});assert(state().reducedMotion);$('menu-motion').emit('change',{target:{checked:false}});
  click('menu-lab');assert.equal(state().mode,'testing');key('keydown','Escape');assert.equal(state().mode,'menu');
  cue('confirm',()=>click('menu-credits'));assert.equal(state().menuPanel,'credits');cue('back',()=>key('keydown','Escape'));assert.equal(state().menuPanel,null);
  click('menu-versus');assert.equal(state().selection.mode,'local');assert.equal(state().mode,'selection');assert.equal($('character-select').hidden,false);assert.equal($('game-workspace').hidden,true);
  click('select-lab');assert.equal(state().mode,'testing');click('mode-combat');assert.equal(state().mode,'selection');
  click('select-movement');assert.equal(state().mode,'movement');click('mode-combat');assert.equal(state().mode,'selection');
  const pick=(player,id)=>$('select-roster-'+player).children.find(e=>e.dataset.pick===id).emit('click');
  const press=k=>{key('keydown',k);key('keyup',k)};
  const waitVS=async()=>{for(let i=0;i<100&&state().mode!=='vs';i++)await new Promise(r=>setTimeout(r,10));assert.equal(state().mode,'vs');};
  const chooseArena=async(id='skypiea')=>{assert.equal(state().mode,'arena');$('arena-roster').children.find(e=>e.dataset.arena===id).emit('click');click('arena-confirm');await waitVS();};
  const match=async(a,b,training=false)=>{pick(1,a);pick(2,b);click(training?'select-training':'select-local');click('select-confirm-1');click('select-confirm-2');assert(state().selection.ready);click('select-start');await chooseArena();click('vs-skip');assert.equal(state().mode,'combat');assert(state().audio.active);assert.deepEqual(Array.from(state().match),[a,b]);};
  const savePreview=name=>{if(process.env.FRAME_CHECK_DIR){const composite=createCanvas(840,340),c=composite.getContext('2d');c.fillStyle='#191a27';c.fillRect(0,0,840,340);c.drawImage($('select-preview-1'),0,0);c.drawImage($('select-preview-2'),420,0);fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,name),composite.toBuffer('image/png'));}};
  advance(160);assert(state().selectionPreviewFrames.some(n=>n>0));assert(Math.abs(state().selectionPreviewScales[0]/state().selectionPreviewScales[1]-1.15*1.155644461582956)<1e-8);savePreview('v08-normal-selection-canvases.png');
  press('w');press('ArrowUp');assert(state().selection.players.every(p=>p.form===null));
  press('f');press('d');assert.equal(state().selection.players[0].choice,'luffy');press('g');assert(!state().selection.players[0].confirmed);
  cue('navigation',()=>pick(1,'@random'));const samePick=request('navigation');pick(1,'@random');assert.equal(request('navigation'),samePick);cue('confirm',()=>press('f'));assert(['luffy','enel','nick-slayer','mitsos'].includes(state().selection.players[0].resolved));press('j');assert(state().selection.ready);
  cue('confirm',()=>press('Enter'));assert.equal(state().mode,'arena');cue('navigation',()=>press('ArrowRight'));assert.equal(state().arenaSelection.choice,'onigashima');await chooseArena('@random');assert(['skypiea','onigashima','thousand-sunny','marineford','alabasta','dressrosa','baratie','thriller_bark'].includes(state().selection.result.arena));cue('back',()=>press('Escape'));assert.equal(state().mode,'arena');cue('back',()=>press('Escape'));assert.equal(state().mode,'selection');cue('back',()=>press('g'));cue('back',()=>press('k'));assert(state().selection.players.every(p=>!p.confirmed));
  $('select-reduced-motion').checked=true;$('select-reduced-motion').emit('change');$('select-reduced-flash').checked=true;$('select-reduced-flash').emit('change');
  const frozen=Array.from(state().selectionPreviewFrames);advance(240);assert.deepEqual(Array.from(state().selectionPreviewFrames),frozen);
  await match('luffy','luffy',true);
  assert(state().combat.training&&state().reducedMotion&&state().reducedFlash);assert.equal(state().combat.matchState,'INTRO');
  const introX=state().combat.players.map(p=>p.x);key('keydown','d');press('f');press('t');advance(1000,250);assert.equal(state().combat.time,0);assert.deepEqual(state().combat.players.map(p=>p.x),introX);assert.equal($('match-announcement').textContent,'ROUND 1');advance(1250,250);assert.equal(state().combat.countdown,5);assert.equal($('match-announcement').textContent,'5');ready();assert.equal($('match-announcement').textContent,'FIGHT!');advance(64);assert.deepEqual(state().combat.players.map(p=>p.x),introX);key('keyup','d');
  assert.equal($('hp-1').attributes['aria-valuemax'],'5000');assert.equal($('health-name-2').textContent,'Luffy');assert.equal($('special-name-2').textContent,'Gum-Gum Pistol');
  $('unlimited-energy').checked=true;$('unlimited-energy').emit('change');press('t');advance(720);
  assert.equal(state().combat.players[0].form,'gear-second');assert.equal(state().combat.players[1].form,null);
  click('reset');assert(state().combat.players.every(p=>p.form===null&&p.hp===5000));click('return-selection');
  await match('enel','enel');assert(!state().combat.training);assert.equal($('health-name-1').textContent,'Enel');assert.equal($('ultimate-name-1').textContent,'200 Million Volt Amaru');
  click('return-selection');await match('enel','luffy');assert.equal($('special-name-1').textContent,'El Thor');assert.equal($('special-name-2').textContent,'Gum-Gum Pistol');
  click('return-selection');$('select-reduced-motion').checked=false;$('select-reduced-motion').emit('change');$('select-reduced-flash').checked=false;$('select-reduced-flash').emit('change');
  pick(1,'luffy');pick(2,'enel');press('f');press('j');press('Enter');await chooseArena();advance(1584);
  assert.equal(state().mode,'combat');assert.deepEqual(Array.from(state().match),['luffy','enel']);assert.equal($('game-workspace').hidden,false);
  assert.equal(state().stage,'skypiea');click('change-arena');assert(!state().audio.active);await chooseArena('onigashima');click('vs-skip');assert.equal(state().stage,'onigashima');assert.deepEqual(Array.from(state().match),['luffy','enel']);click('reset');assert.equal(state().stage,'onigashima');advance(64);const closeZoom=state().camera.zoom;assert(closeZoom>1.18);ready();advance(250);assert(state().camera.zoom<=1.001);assert(state().camera);$('environment-toggle').checked=false;$('environment-toggle').emit('change');assert(!state().environment);$('camera-zoom').value='1.1';$('camera-zoom').emit('input');assert.equal(state().cameraZoom,1.1);advance(800);assert(state().camera.zoom>1.05);$('camera-zoom').value='.90';$('camera-zoom').emit('input');advance(800);assert(state().camera.zoom<=.90001);$('camera-zoom').value='1';$('camera-zoom').emit('input');advance(800);assert(Math.abs(state().camera.zoom-1)<.001);
  console.log('PASS arena UI: navigation, random, preloading, VS cancel, stage change, rematch, camera/effects preferences');
  console.log('PASS selection UI: mouse/keyboard, normal-only idle previews, both confirms, cancel/lock/random, VS cancel/skip/timeout, 4 matchups, mirror HUD, training, preferences and rematch');
  assert.equal($('combat-card').hidden,false);assert.equal($('combat-hud').hidden,false);
  advance(64);const approach=()=>{key('keydown','d');key('keydown','ArrowLeft');advance(800);key('keyup','d');key('keyup','ArrowLeft');advance(64)};
  approach();key('keydown','f');key('keyup','f');advance(112);
  assert(state().combat.players[1].hp<5000,'Luffy light attack on Enel');assert(Math.abs(parseFloat($('hp-fill-2').style.width)-98.72)<.01);
  $('combat-debug').checked=true;$('combat-debug').emit('change');advance(16);assert(state().combatDebug);
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'combat-hit-debug.png'),canvas.toBuffer('image/png'));
  key('keydown','f');key('keyup','f');advance(224);assert(state().combat.players[0].combo.count>=2);
  key('keydown','g');key('keyup','g');advance(240);assert(state().combat.players[0].combo.count>=2);
  click('reset');ready();approach();key('keydown','h');advance(16);key('keydown','j');key('keyup','j');advance(240);
  assert.equal(state().combat.players[0].hp,5000-Math.round(68*.2));assert(state().combat.players[0].guarding);key('keyup','h');
  $('unlimited-health').checked=true;$('unlimited-health').emit('change');assert(state().combat.training);ready();approach();key('keydown','k');key('keyup','k');advance(240);
  assert(state().combat.players.every(p=>p.hp===5000));assert.equal($('hp-text-1').textContent,'5000 / 5000');
  $('shake-level').value='0';$('shake-level').emit('input');assert.equal(state().shakeStrength,0);
  advance(500);
  // v0.6: the formerly reserved keys are live. Test readiness, training previews and both transformations.
  click('reset');assert.equal(state().combat.players[0].ability.energy,0);assert.equal($('energy-text-1').textContent,'ULTIMATE 0%');ready();
  key('keydown','t');key('keyup','t');advance(32);assert.equal(state().combat.players[0].ability.feedback,'energy');
  key('keydown','r');key('keyup','r');advance(224);assert.equal(state().combat.players[0].attack,'special');assert(state().combat.players[0].ability.energy<5);
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'luffy-pistol.png'),canvas.toBuffer('image/png'));
  click('reset');ready();key('keydown','u');key('keyup','u');advance(350);assert.equal(state().combat.players[1].attack,'special');
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'enel-thor.png'),canvas.toBuffer('image/png'));
  click('reset');$('unlimited-energy').checked=true;$('unlimited-energy').emit('change');assert(state().combat.unlimitedEnergy);ready();
  assert.equal($('energy-text-1').textContent,'ULTIMATE 100%');assert.equal($('preview-ultimate-1').hidden,false);assert.equal($('preview-ultimate-1').disabled,false);
  click('preview-ultimate-1');key('keydown','i');key('keyup','i');advance(160);
  assert(state().combat.players.every(p=>p.animation==='activation'&&p.form));
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'simultaneous-cinematic.png'),canvas.toBuffer('image/png'));
  advance(560);
  assert.equal(state().combat.players[0].ability.transform.name,'Gear Second');assert.equal(state().combat.players[1].ability.transform.name,'200 Million Volt Amaru');
  assert.match($('energy-text-1').textContent,/AWAKENING/);assert.match($('energy-text-2').textContent,/AWAKENING/);
  assert.deepEqual(Array.from(state().combat.players,p=>p.form),['gear-second','amaru']);
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'both-transformations.png'),canvas.toBuffer('image/png'));
  $('reduced-motion').checked=true;$('reduced-motion').emit('change');$('reduced-flash').checked=true;$('reduced-flash').emit('change');$('cinematic-toggle').checked=false;$('cinematic-toggle').emit('change');
  assert(state().reducedMotion&&state().reducedFlash&&!state().cinematic);advance(100);
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'reduced-effects.png'),canvas.toBuffer('image/png'));
  // Ability preview buttons use the same engine, with normal cooldowns and infinite energy.
  click('preview-special-1');advance(180);assert.equal(state().combat.players[0].attack,'special');assert.equal(state().combat.players[0].form,'gear-second');assert.equal(state().combat.players[0].ability.energy,0);
  // Wait for the real expiry and check both authored return sequences in the UI.
  const returns=[false,false];for(let j=0;j<850&&!returns.every(Boolean);j++){advance(16);state().combat.players.forEach((p,i)=>{if(p.ability.returning){returns[i]=true;assert.equal(p.animation,'return');assert.equal(p.ability.state,'returning');assert.match($('ability-state-'+(i+1)).textContent,/Επαναφορά/);}});}
  assert(returns.every(Boolean));if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'return-to-normal.png'),canvas.toBuffer('image/png'));
  advance(720);assert(state().combat.players.every(p=>!p.ability.transform&&p.form===null));assert.equal($('transform-1').hidden,true);
  click('reset');assert(state().combat.players.every(p=>p.ability.energy===100&&!p.ability.transform));
  assert.equal($('open-form-lab').hidden,false);click('open-form-lab');assert.equal(state().mode,'testing');assert.equal(state().form,'gear-second');
  const expected={light:6,heavy:6,airLight:6,airHeavy:6,block:4,special:10,hit:4,activation:7,victory:6,defeat:6,return:8};
  for(const [id,n] of Object.entries(expected)){
    clickAnimation(id);assert.equal(state().animation,id);assert.equal(state().counts[id],n);
    $('frame-slider').value=String(n);$('frame-slider').emit('input');assert.equal(state().frame,n-1);assert(state().paused);
    click('frame-prev');assert.equal(state().frame,n-2);click('frame-next');assert.equal(state().frame,n-1);
  }
  assert.match($('reference-image').src,/gear-second\/cinematic\/source.webp$/);
  clickAnimation('activation');assert.match($('panel-detail').textContent,/7\/8/);
  $('speed').value='2';$('speed').emit('input');assert.equal(state().rate,2);
  $('speed').value='1';$('speed').emit('input');
  clickCharacter('enel');assert.equal(state().form,'amaru');for(const [id,n] of Object.entries({...expected,activation:8})){clickAnimation(id);assert.equal(state().counts[id],n);$('frame-slider').value=String(n);$('frame-slider').emit('input');assert.equal(state().frame,n-1);}
  $('lab-form').value='';$('lab-form').emit('change');assert.equal(state().form,null);assert.equal(Object.values(state().counts).reduce((a,b)=>a+b),64);
  clickCharacter('luffy');click('mode-combat');assert(state().combat.training&&state().combat.unlimitedEnergy);
  click('pause');let combatTime=state().combat.time;advance(176);assert.equal(state().combat.time,combatTime);click('pause');
  $('unlimited-health').checked=false;$('unlimited-health').emit('change');assert(!state().combat.training);ready();
  // Repeated heavy attacks at close range through keyboard controls, until round KO.
  for(let i=0;i<100&&state().combat.matchState==='FIGHTING';i++){approach();key('keydown','g');key('keyup','g');advance(1100);}
  assert.equal(state().combat.matchState,'KO');assert(!state().audio.active);assert.equal(state().combat.winner,0);assert.equal($('ko-overlay').hidden,true);assert.match($('match-announcement').textContent,/K.O./);assert(!$('ko-graphic').hidden);assert($('match-result').hidden);assert($('ko-prefix').hidden);assert.match($('ko-emblem').style.animationDelay, /^-.*s$/);assert.equal($('ko-title').textContent,'VICTORY');const koTime=state().combat.koTime;advance(Math.max(0,Math.floor((2-koTime)*1000)-32),16);assert.equal($('ko-overlay').hidden,true);advance(64);assert.equal(state().combat.matchState,'RESULTS');assert.equal($('ko-overlay').hidden,false);assert($('ko-graphic').hidden);assert(!$('match-result').hidden);assert.match($('ko-detail').textContent,/P1.*Luffy/);
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'combat-ko.png'),canvas.toBuffer('image/png'));
  cue('confirm',()=>click('round-restart'));assert(state().audio.active);assert.equal(state().combat.matchState,'INTRO');assert(state().combat.players.every(p=>p.hp===5000));assert.equal($('ko-overlay').hidden,true);assert($('match-result').hidden);assert($('ko-graphic').hidden);
  console.log('PASS UI SFX routing: main, settings, credits, character and arena selection, VS cancellation, repeated/unchanged navigation, Results rematch');
  console.log('PASS combat UI: both players, hit/health HUD, combos, block, training, hitbox debug, shake, special/ultimate keys, energy HUD, simultaneous transformations, visual preferences, previews, pause, KO and restart');
  click('mode-movement');
  assert.equal(state().mode,'movement');assert.equal(state().duel.players.length,2);
  assert.equal($('movement-card').hidden,false);assert.equal($('anim-card').hidden,true);
  advance(64);const initial=state().duel.players.map(p=>p.x);
  key('keydown','d');key('keydown','ArrowLeft');advance(160);
  assert(state().duel.players[0].x>initial[0]);assert(state().duel.players[1].x<initial[1]);
  key('keyup','d');key('keyup','ArrowLeft');advance(200);
  click('reset');key('keydown','a');key('keyup','a');advance(80);key('keydown','a');advance(32);
  assert.equal(state().duel.players[0].state,'dash');key('keyup','a');advance(300);
  click('reset');key('keydown','w');key('keyup','w');key('keydown','ArrowDown');advance(192);
  assert(state().duel.players[0].y<state().duel.world.ground);assert.equal(state().duel.players[1].state,'crouch');
  $('physics-debug').checked=true;$('physics-debug').emit('change');advance(32);assert(state().physicsDebug);
  assert.equal($('p1-debug').hidden,false);assert.match($('p1-debug').textContent,/vx:/);
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'movement-debug.png'),canvas.toBuffer('image/png'));
  key('keyup','ArrowDown');click('pause');let pausedPos=state().duel.players[0].y;advance(176);assert.equal(state().duel.players[0].y,pausedPos);
  click('reset');assert(!state().duel.overlap);assert.equal(state().duel.players[0].y,state().duel.world.ground);
  $('physics-debug').checked=false;$('physics-debug').emit('change');advance(32);
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'movement-default.png'),canvas.toBuffer('image/png'));
  click('mode-training');assert.equal(state().mode,'training');assert.equal($('anim-card').hidden,false);
  assert.equal(state().character,'luffy');assert.equal($('roster').children.length,4);
  assert.equal(Object.values(state().counts).reduce((a,b)=>a+b),63);
  advance(300);assert(state().frame>0);
  click('left');assert.equal(state().facing,-1);
  clickAnimation('walk');const before=state().x;advance(160);assert(Math.abs(before-state().x-31.2)<0.02,'Walking should be 195 px/sec');
  click('reset');key('keydown','d');key('keydown','Shift');advance(160);assert.equal(state().animation,'run');assert(Math.abs(state().x-480-62.4)<0.02,'Running should be 390 px/sec');key('keyup','d');key('keyup','Shift');advance(64);assert.equal(state().animation,'idle');
  clickAnimation('jump');advance(320);assert(state().y<416);advance(600);assert.equal(state().y,416);
  clickAnimation('special');advance(600);assert.equal(state().animation,'special');assert(state().frame>=3);
  assert(Number.isFinite(state().x));click('pause');let f=state().frame;advance(300);assert.equal(state().frame,f);click('reset');
  for(const a of ['punch','kick','block','hit','victory']){clickAnimation(a);advance(130);assert.equal(state().animation,a);click('reset');}
  clickCharacter('enel');assert.equal(state().character,'enel');
  clickAnimation('walk');advance(96);assert.equal(state().frame,1,'Walk animation should advance at 1.15×');click('reset');assert.equal(Object.values(state().counts).reduce((a,b)=>a+b),64);
  assert.equal($('character-name').textContent,'Enel');assert.equal($('reference-image').src,'assets/characters/enel/sprites.webp');
  advance(160);if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'enel-stage-check.png'),canvas.toBuffer('image/png'));
  key('keydown','l');advance(540);assert.equal(state().animation,'special');assert(state().frame>=3);if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'enel-special-check.png'),canvas.toBuffer('image/png'));
  click('reset');key('keydown','h');advance(170);assert.equal(state().animation,'hit');
  clickCharacter('luffy');advance(160);assert.equal(state().character,'luffy');assert.equal(state().animation,'idle');if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'luffy-stage-check.png'),canvas.toBuffer('image/png'));
  // Testing mode freezes world position while the timeline plays and can inspect individual frames.
  click('mode-testing');assert.equal(state().mode,'testing');assert.equal($('lab-controls').hidden,false);
  clickAnimation('special');assert.equal(state().animation,'special');assert.equal(state().loop,true);
  advance(300);assert.equal(state().x,480);assert(state().frame>0);
  click('frame-next');let nextFrame=state().frame;assert(state().paused);
  advance(128);assert.equal(state().frame,nextFrame);
  click('frame-prev');assert.equal(state().frame,nextFrame-1);
  $('frame-slider').value='5';$('frame-slider').emit('input');assert.equal(state().frame,4);
  $('speed').value='2';$('speed').emit('input');assert.equal(state().rate,2);
  $('loop-toggle').checked=false;$('loop-toggle').emit('change');assert.equal(state().loop,false);
  click('pause');advance(1400);assert(state().paused);assert(state().finished);assert.equal(state().frame,9);
  click('pause');assert.equal(state().frame,0);assert.equal(state().paused,false);
  $('boundary-toggle').checked=true;$('boundary-toggle').emit('change');advance(32);assert(state().debug);
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'lab-boundary-check.png'),canvas.toBuffer('image/png'));
  const r=state().bounds;click('left');assert.equal(state().facing,-1);const l=state().bounds;assert(Math.abs(r.w-l.w)<.01);assert(Math.abs(l.x-(960-r.x-r.w))<.01);
  clickCharacter('enel');assert.equal(state().mode,'testing');assert.equal(state().character,'enel');assert.equal(state().frame,0);
  clickAnimation('jump');advance(240);assert.equal(state().y,416);assert.equal(state().x,480);
  click('mode-training');assert.equal(state().mode,'training');assert.equal($('lab-controls').hidden,true);assert.equal(state().animation,'idle');
  click('reference');assert($('concept-dialog').open);click('close-dialog');assert(!$('concept-dialog').open);
  // Actual mode routing, difficulty and dummy behavior through selection and HUD.
  const launch=async(gameMode,difficulty,arenaId,dummy='manual')=>{
    click('return-selection');pick(1,'luffy');pick(2,'enel');click('select-'+gameMode);
    $('select-dummy').value=dummy;$('select-dummy').emit('change');$('select-difficulty').value=difficulty;$('select-difficulty').emit('change');
    assert.equal(state().selection.mode,gameMode);assert.equal(state().selection.difficulty,difficulty);
    if(gameMode==='cpu')assert($('select-controller-2').textContent.includes('CPU'));
    click('select-confirm-1');click('select-confirm-2');click('select-start');await chooseArena(arenaId);click('vs-skip');
    assert.equal(state().matchMode,gameMode);assert.equal(state().matchDifficulty,difficulty);assert.equal(state().stage,arenaId);assert.equal(state().combat.matchState,'INTRO');assert(state().combat.players.every(p=>p.form===null));ready();
  };
  await launch('cpu','hard','marineford');assert.deepEqual(Array.from(state().controllers.types),['human','cpu']);
  assert($('hud-controller-1').hidden&&!$('hud-controller-2').hidden);assert.equal($('hud-controller-2').textContent,'CPU');
  const cpuX=state().combat.players[1].x;key('keydown','ArrowLeft');advance(48);key('keyup','ArrowLeft');assert.equal(state().combat.players[1].x,cpuX);
  advance(1200);assert(Object.keys(state().controllers.players[1].stats).length>0);
  click('pause');const pausedTime=state().combat.time;advance(240);assert.equal(state().combat.time,pausedTime);click('pause');
  click('change-arena');await chooseArena('alabasta');click('vs-skip');assert.equal(state().matchDifficulty,'hard');assert.equal(state().matchMode,'cpu');
  click('reset');assert.equal(state().controllers.difficulty,'hard');
  await launch('spectate','expert','dressrosa');assert.deepEqual(Array.from(state().controllers.types),['cpu','cpu']);advance(1600);assert(state().controllers.players.every(p=>Object.keys(p.stats).length));
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'cpu-vs-cpu.png'),canvas.toBuffer('image/png'));
  await launch('training','normal','thousand-sunny','jump');assert(state().combat.training);assert.deepEqual(Array.from(state().controllers.types),['human','jump']);advance(200);assert(!state().combat.players[1].grounded);
  $('training-dummy').value='block';$('training-dummy').emit('change');advance(1300);assert(state().combat.players[1].guarding);
  $('training-dummy').value='idle';$('training-dummy').emit('change');advance(64);assert(!state().combat.players[1].guarding);
  $('training-dummy').value='manual';$('training-dummy').emit('change');assert.deepEqual(Array.from(state().controllers.types),['human','human']);
  $('unlimited-energy').checked=true;$('unlimited-energy').emit('change');assert(state().combat.unlimitedEnergy);
  click('mode-testing');assert.equal(state().mode,'testing');click('mode-combat');assert.equal(state().matchMode,'training');assert.equal(state().trainingDummy,'manual');
  click('mode-testing');clickCharacter('nick-slayer');assert.equal(state().character,'nick-slayer');
  assert.equal(Object.values(state().counts).reduce((a,b)=>a+b),124);
  for(const [id,n] of Object.entries(state().counts)){clickAnimation(id);$('frame-slider').value=String(n);$('frame-slider').emit('input');assert.equal(state().frame,n-1);}
  click('mode-combat');click('return-selection');await match('nick-slayer','enel',true);ready();
  assert.equal($('special-name-1').textContent,'Monster Toss');assert.equal($('ultimate-name-1').textContent,'Monster Power');
  $('unlimited-energy').checked=true;$('unlimited-energy').emit('change');press('t');advance(800);
  assert(state().combat.players[0].ability.transform);assert.equal(state().combat.players[0].form,null);
  press('r');advance(550);assert.equal(state().combat.players[0].ability.heavyPhase,'preparation');
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'nick-monster-charge.png'),canvas.toBuffer('image/png'));
  advance(750);assert(state().combat.projectiles.length||state().combat.players[1].combatState==='hit');
  if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,'nick-monster-toss.png'),canvas.toBuffer('image/png'));
  click('reset');assert.equal(state().combat.projectiles.length,0);
  // Both actual key mappings in a human-controlled Nick mirror match.
  click('return-selection');await match('nick-slayer','nick-slayer',true);ready();
  $('training-dummy').value='manual';$('training-dummy').emit('change');
  assert.deepEqual(Array.from(state().controllers.types),['human','human']);
  $('unlimited-energy').checked=true;$('unlimited-energy').emit('change');
  const saveNick=name=>{if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,name+'.png'),canvas.toBuffer('image/png'));};
  for(const [index,walk,jump,crouch,punch,kick,block,special,ultimate] of [[0,'d','w','s','f','g','h','r','t'],[1,'ArrowLeft','ArrowUp','ArrowDown','j','k','l','u','i']]){
   const player=()=>state().combat.players[index];const old=player().x;
   key('keydown',walk);advance(160);key('keyup',walk);assert.notEqual(player().x,old);
   press(jump);advance(80);assert(!player().grounded);advance(1500);
   key('keydown',crouch);advance(80);assert(player().crouching);key('keyup',crouch);advance(64);
   for(const [k,attack] of [[punch,'light'],[kick,'heavy']]){press(k);advance(32);assert.equal(player().attack,attack);advance(800);}
   key('keydown',block);advance(64);assert(player().guarding);key('keyup',block);advance(80);
   press(ultimate);advance(800);assert(player().ability.transform);assert.equal(player().ability.energy,0);
   $('reduced-flash').checked=false;$('reduced-flash').emit('change');advance(16);saveNick('nick-aura-normal-p'+(index+1));
   $('reduced-flash').checked=true;$('reduced-flash').emit('change');advance(16);assert(state().reducedFlash);saveNick('nick-aura-reduced-p'+(index+1));
   press(special);advance(600);assert.equal(player().attack,'special');saveNick('nick-charge-reduced-p'+(index+1));
   advance(720);assert(state().combat.projectiles.some(p=>p.owner===index)||state().combat.players[1-index].combatState==='hit');saveNick('nick-projectile-reduced-p'+(index+1));
   click('reset');ready();
  }
  console.log('PASS Nick mirror UI: both keyboard control sets, movement, jump, crouch, Punch/Kick, block, Special, Ultimate and reduced flash');
  console.log('PASS Nick Slayer UI: roster, all 124 authored frames, Monster Toss, Monster Power, reset');
  console.log('PASS CPU UI: Player vs CPU, CPU vs CPU, difficulty, ownership, pause, rematch, arena switching, dummy changes, unlimited energy and Animation Lab');
  console.log('PASS: 2P movement UI, independent keys, dash, jump+ crouch, physics debug, pause/reset, mode switch; real Canvas render, 4-character roster, authored source frames, frame playback, movement, facing, jumping, all actions, pause/reset, reference switch; Animation Lab, speed, loop, seek/step, pause, mirror bounds and training mode.');
})().catch(err=>{console.error(err);process.exit(1)});
