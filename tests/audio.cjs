const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../dist/src/audio.js'),'utf8'),{window});
class Param{constructor(){this.value=0;this.calls=[]}setValueAtTime(v,t){this.value=v;this.calls.push(['set',v,t])}cancelScheduledValues(t){this.calls.push(['cancel',t])}linearRampToValueAtTime(v,t){this.calls.push(['ramp',v,t])}exponentialRampToValueAtTime(v,t){this.calls.push(['exp',v,t])}}
class Node{constructor(){this.gain=new Param();this.frequency=new Param();this.stops=[]}connect(target){this.connectedTo=target}disconnect(){this.disconnected=true}start(...args){this.started=args}stop(t){this.stops.push(t)}}
const context={state:'suspended',currentTime:10,destination:{},sources:[],oscillators:[],createGain:()=>new Node(),createBufferSource(){const n=new Node();this.sources.push(n);return n},createOscillator(){const n=new Node();this.oscillators.push(n);return n},async resume(){this.state='running'},async decodeAudioData(){return {duration:88}}};
const storage={value:null,getItem(){return this.value},setItem(k,v){this.value=v}};
let seed=123456;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const audio=new window.GameAudio({ultimateAssets:{},uiAssets:{},menuPlaylist:[],rng,storage,contextFactory:()=>context,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})});
const settle=()=>new Promise(r=>setImmediate(r));
(async()=>{
  {
    const ctx={...context,state:'running',sources:[]};
    const a=new window.GameAudio({uiAssets:{},ultimateAssets:{},menuPlaylist:[],contextFactory:()=>ctx});
    a.unlock();a.active=true;a.callBuffer={duration:5.07};
    const game={matchState:'COUNTDOWN',stateTime:0,countdown:3};
    for(const [index,start] of [.110,1.213,2.066,2.938].entries()){
      game.stateTime=index===3?0:index-1e-12;game.countdown=3-index;
      if(index===3)game.matchState='FIGHTING';
      a.syncCall(game,false);a.syncCall(game,false);
      assert.equal(ctx.sources.length,index+1);assert.equal(a.callVoice.started[1],start);
      assert.equal(a.callVoice.connectedTo,a.sfxGain);
    }
    a.set('muted',true);assert.equal(a.masterGain.gain.value,0);
    game.stateTime=.25;a.syncCall(game,true);assert(!a.callVoice);
    a.syncCall(game,false);assert.equal(a.callVoice.started[1],2.938+.25);
    a.clearBattle();assert(!a.callVoice&&!a.callKey);
    console.log('PASS synchronized round calls, pause, mute and cleanup');
  }
  assert.equal(audio.settings.master,1);assert.equal(audio.settings.music,.4);
  const selected=audio.prepareRound().id;audio.unlock();await settle();assert.equal(audio.status,'ready');assert(!audio.source);
  audio.startRound();assert.equal(audio.track.id,selected);assert(!audio.source);audio.fight();assert(audio.source);assert(audio.source.loop);assert.equal(audio.source.loopStart,0);assert.equal(audio.source.loopEnd,88);assert.equal(context.sources.length,1);
  audio.unlock();audio.startIfReady();audio.fight();assert.equal(context.sources.length,1);
  audio.set('master',.7);audio.set('music',.2);audio.set('sfx',.8);assert.equal(audio.masterGain.gain.value,.7);assert.equal(audio.musicGain.gain.value,.2);assert.equal(audio.sfxGain.gain.value,.8);
  const old=audio.source,env=audio.envelope;
  audio.set('muted',true);assert.equal(audio.masterGain.gain.value,0);assert.equal(audio.musicGain.gain.value,.2);assert.equal(audio.sfxGain.gain.value,.8);assert.equal(audio.source,old);audio.effect({kind:'hit'});assert.equal(context.oscillators.length,0);
  audio.set('muted',false);assert.equal(audio.masterGain.gain.value,.7);assert.equal(audio.source,old);audio.effect({kind:'hit'});assert.equal(context.oscillators.length,1);
  audio.knockout();assert(audio.fading);assert.deepEqual(env.gain.calls.at(-1),['ramp',0,12]);assert.equal(old.stops.at(-1),12);
  audio.set('music',.5);assert.deepEqual(env.gain.calls.at(-1),['ramp',0,12]);audio.startRound();assert(old.disconnected);assert.notEqual(audio.track.id,selected);assert(!audio.source);await settle();audio.fight();assert(audio.source);assert.notEqual(audio.source,old);
  const second=audio.track.id;audio.stop();assert(!audio.source&&!audio.active);audio.startRound();assert.notEqual(audio.track.id,second);await settle();audio.fight();assert(audio.source);audio.stop();
  const next=new window.GameAudio({ultimateAssets:{},uiAssets:{},menuPlaylist:[],storage,contextFactory:()=>context,fetcher:async()=>({ok:false})});assert.equal(next.settings.master,.7);assert.equal(next.settings.music,.5);assert.equal(next.settings.sfx,.8);assert.equal(next.settings.muted,false);
  next.startRound();next.unlock();next.fight();await settle();assert.equal(next.status,'unavailable');assert(!next.source);
  // Cancel an outstanding decode; it cannot start the stale source on another screen.
  let resolve;const late=new window.GameAudio({ultimateAssets:{},uiAssets:{},menuPlaylist:[],contextFactory:()=>context,fetcher:()=>new Promise(r=>resolve=r)});
  late.startRound();late.unlock();late.fight();await settle();late.stop();resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});await settle();assert(!late.source);assert.equal(late.status,'idle');
  // Uniform selection without immediate repetition across arbitrary arena choices.
  const counts={a:0,c:0,d:0}, transitions={a:{c:0,d:0},c:{a:0,d:0},d:{a:0,c:0}};
  const chooser=new window.GameAudio({ultimateAssets:{},uiAssets:{},menuPlaylist:[],rng});
  const arenaCounts=Array.from({length:8},()=>({a:0,c:0,d:0}));
  for(let i=0;i<18000;i++){const id=chooser.pick().id,prev=chooser.lastTrack;assert.notEqual(id,prev);counts[id]++;arenaCounts[i%8][id]++;if(prev)transitions[prev][id]++;chooser.lastTrack=id;}
  for(const n of Object.values(counts))assert(Math.abs(n-6000)<300);
  for(const list of arenaCounts)for(const n of Object.values(list))assert(Math.abs(n-750)<150);
  for(const row of Object.values(transitions)){const [a,b]=Object.values(row);assert(Math.abs(a-b)<250);}
  // The theme is selected once, independently of battle choices.
  const menuCounts={sails:0,golden:0};
  for(let i=0;i<10000;i++){const m=new window.GameAudio({ultimateAssets:{},uiAssets:{},menuRng:rng});menuCounts[m.menuTrack.id]++;}
  assert(Math.abs(menuCounts.sails-5000)<250);
  const m=new window.GameAudio({ultimateAssets:{},uiAssets:{},menuRng:()=>.9,rng,contextFactory:()=>context,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})});
  context.currentTime=20;m.unlock();await settle();
  assert.equal(m.menuTrack.id,'golden');assert(m.menuSource.loop);assert.equal(m.menuSource.loopEnd,88);
  const theme=m.menuSource;context.currentTime=32;
  m.returnToMenu();m.prepareRound();m.startRound();await settle();
  assert.equal(m.menuSource,theme);assert.equal(m.menuPosition(),12);assert(!m.source);
  m.set('muted',true);m.set('muted',false);assert.equal(m.menuSource,theme);
  m.fight();assert.equal(theme.stops.at(-1),32.45);assert(!m.source);
  context.currentTime=32.45;theme.onended();assert(!m.menuSource);assert(m.source);assert(Math.abs(m.menuOffset-12.45)<1e-8);
  const battle=m.source;context.currentTime=55;m.knockout();assert.equal(battle.stops.at(-1),57);
  context.currentTime=57;m.results();assert(!m.menuSource);battle.onended();assert(m.menuSource);assert(!m.source);assert(Math.abs(m.menuSource.started[1]-12.45)<1e-8);
  const resumed=m.menuSource;m.prepareRound();m.startRound();await settle();assert.equal(m.menuSource,resumed);assert.equal(m.menuTrack.id,'golden');
  context.currentTime=60;m.fight();m.returnToMenu();context.currentTime=60.45;resumed.onended();assert(m.menuSource&&!m.source);assert.equal(m.menuTrack.id,'golden');
  m.stop();assert(!m.menuSource&&!m.source&&!m.menuWanted);
  // Real asset URLs decoded through the existing SFX gain, never the music gain.
  const calls=[];const uiContext={...context,state:'suspended',currentTime:100,sources:[],async decodeAudioData(bytes){return {duration:.6,bytes}}};
  const u=new window.GameAudio({ultimateAssets:{},menuRng:()=>0,contextFactory:()=>uiContext,fetcher:async url=>{calls.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)}}});
  u.unlock();await settle();assert.equal(u.uiBuffers.size,3);assert.equal(calls.filter(s=>s.includes('/sfx/ui/')).length,3);
  const originalTheme=u.menuSource;assert(originalTheme);
  assert(u.ui('navigation'));const nav=u.uiVoice;assert.equal(nav.connectedTo,u.sfxGain);assert(!nav.loop);assert(!u.ui('navigation'));assert.equal(u.uiVoice,nav);
  uiContext.currentTime+=.02;assert(u.ui('confirm'));assert(nav.disconnected);const confirmed=u.uiVoice;
  assert(!u.ui('navigation'));assert.equal(u.uiVoice,confirmed);assert(!u.ui('confirm'));
  uiContext.currentTime+=.01;assert(u.ui('back'));assert(confirmed.disconnected);const back=u.uiVoice;
  u.returnToMenu();assert.equal(u.uiVoice,back);assert.equal(u.menuSource,originalTheme);
  u.set('muted',true);assert(back.disconnected);assert(!u.ui('confirm'));u.set('muted',false);assert.equal(u.menuSource,originalTheme);
  u.set('sfx',0);assert(!u.ui('navigation'));u.set('sfx',.65);u.set('master',0);assert(!u.ui('confirm'));u.set('master',1);
  uiContext.currentTime+=.5;assert(u.ui('navigation'));u.uiVoice.onended();assert(!u.uiVoice);
  assert.equal(u.snapshot().ui.plays.navigation,2);assert.equal(u.snapshot().ui.plays.confirm,1);assert.equal(u.snapshot().ui.plays.back,1);
  u.stop();assert(!u.uiPending&&!u.uiVoice&&!u.menuSource);
  const missing=new window.GameAudio({ultimateAssets:{},menuPlaylist:[],contextFactory:()=>uiContext,fetcher:async()=>({ok:false})});
  missing.unlock();await settle();assert.equal(missing.uiBuffers.size,0);assert(!missing.ui('confirm'));missing.stop();assert(!missing.uiPending);
  console.log('PASS UI SFX: asset preload/decode, one voice, rapid-repeat suppression, navigation priority, gains/mute, uninterrupted main theme, scene transitions, missing assets and cleanup');
  console.log('PASS menu: 10,000 random selections, same theme across navigation, mute, serial fade, exact offset, KO/results, rematch and interrupted transition',menuCounts);
  console.log('PASS audio: 18,000 random picks, all eight arenas, non-repeat, equal eligible odds, preloading, FIGHT gate, Web Audio loop, master/music/SFX, mute continuity, KO fade, rematch, stop, stale load protection, persistence, missing audio',counts);
})().catch(err=>{console.error(err);process.exitCode=1;});
