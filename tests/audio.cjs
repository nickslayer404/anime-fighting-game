const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../dist/src/audio.js'),'utf8'),{window});
class Param{constructor(){this.value=0;this.calls=[]}setValueAtTime(v,t){this.value=v;this.calls.push(['set',v,t])}cancelScheduledValues(t){this.calls.push(['cancel',t])}linearRampToValueAtTime(v,t){this.calls.push(['ramp',v,t])}exponentialRampToValueAtTime(v,t){this.calls.push(['exp',v,t])}}
class Node{constructor(){this.gain=new Param();this.frequency=new Param();this.stops=[]}connect(){}disconnect(){this.disconnected=true}start(...args){this.started=args}stop(t){this.stops.push(t)}}
const context={state:'suspended',currentTime:10,destination:{},sources:[],oscillators:[],createGain:()=>new Node(),createBufferSource(){const n=new Node();this.sources.push(n);return n},createOscillator(){const n=new Node();this.oscillators.push(n);return n},async resume(){this.state='running'},async decodeAudioData(){return {duration:88}}};
const storage={value:null,getItem(){return this.value},setItem(k,v){this.value=v}};
let seed=123456;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const audio=new window.GameAudio({rng,storage,contextFactory:()=>context,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})});
const settle=()=>new Promise(r=>setImmediate(r));
(async()=>{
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
  const next=new window.GameAudio({storage,contextFactory:()=>context,fetcher:async()=>({ok:false})});assert.equal(next.settings.master,.7);assert.equal(next.settings.music,.5);assert.equal(next.settings.sfx,.8);assert.equal(next.settings.muted,false);
  next.startRound();next.unlock();next.fight();await settle();assert.equal(next.status,'unavailable');assert(!next.source);
  // Cancel an outstanding decode; it cannot start the stale source on another screen.
  let resolve;const late=new window.GameAudio({contextFactory:()=>context,fetcher:()=>new Promise(r=>resolve=r)});
  late.startRound();late.unlock();late.fight();await settle();late.stop();resolve({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)});await settle();assert(!late.source);assert.equal(late.status,'idle');
  // Uniform selection without immediate repetition across arbitrary arena choices.
  const counts={a:0,c:0,d:0}, transitions={a:{c:0,d:0},c:{a:0,d:0},d:{a:0,c:0}};
  const chooser=new window.GameAudio({rng});
  const arenaCounts=Array.from({length:6},()=>({a:0,c:0,d:0}));
  for(let i=0;i<18000;i++){const id=chooser.pick().id,prev=chooser.lastTrack;assert.notEqual(id,prev);counts[id]++;arenaCounts[i%6][id]++;if(prev)transitions[prev][id]++;chooser.lastTrack=id;}
  for(const n of Object.values(counts))assert(Math.abs(n-6000)<300);
  for(const list of arenaCounts)for(const n of Object.values(list))assert(Math.abs(n-1000)<150);
  for(const row of Object.values(transitions)){const [a,b]=Object.values(row);assert(Math.abs(a-b)<250);}
  console.log('PASS audio: 18,000 random picks, all six arenas, non-repeat, equal eligible odds, preloading, FIGHT gate, Web Audio loop, master/music/SFX, mute continuity, KO fade, rematch, stop, stale load protection, persistence, missing audio',counts);
})().catch(err=>{console.error(err);process.exitCode=1;});
