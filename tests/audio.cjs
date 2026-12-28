const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../dist/src/audio.js'),'utf8'),{window});
class Param{constructor(){this.value=0;this.calls=[]}setValueAtTime(v,t){this.value=v;this.calls.push(['set',v,t])}cancelScheduledValues(t){this.calls.push(['cancel',t])}linearRampToValueAtTime(v,t){this.calls.push(['ramp',v,t])}exponentialRampToValueAtTime(v,t){this.calls.push(['exp',v,t])}}
class Node{constructor(){this.gain=new Param();this.frequency=new Param();this.stops=[]}connect(){}disconnect(){this.disconnected=true}start(...args){this.started=args}stop(t){this.stops.push(t)}}
const context={state:'suspended',currentTime:10,destination:{},sources:[],oscillators:[],createGain:()=>new Node(),createBufferSource(){const n=new Node();this.sources.push(n);return n},createOscillator(){const n=new Node();this.oscillators.push(n);return n},async resume(){this.state='running'},async decodeAudioData(){return {duration:316.296}}};
const storage={value:null,getItem(){return this.value},setItem(k,v){this.value=v}};
const audio=new window.GameAudio({storage,contextFactory:()=>context,fetcher:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})});
const settle=()=>new Promise(r=>setImmediate(r));
(async()=>{
  assert.equal(audio.settings.music,.4);audio.startRound();assert(!audio.source);audio.unlock();await settle();
  assert(audio.source);assert(audio.source.loop);assert.equal(audio.source.loopStart,.56);assert.equal(audio.source.loopEnd,313.48);assert.equal(context.sources.length,1);
  audio.unlock();audio.startIfReady();assert.equal(context.sources.length,1);
  audio.set('music',.2);audio.set('sfx',.8);assert.equal(audio.musicGain.gain.value,.2);assert.equal(audio.sfxGain.gain.value,.8);
  audio.set('muted',true);assert.equal(audio.musicGain.gain.value,0);assert.equal(audio.sfxGain.gain.value,0);audio.effect({kind:'hit'});assert.equal(context.oscillators.length,0);
  audio.set('muted',false);audio.effect({kind:'hit'});assert.equal(context.oscillators.length,1);
  const old=audio.source,env=audio.envelope;audio.knockout();assert(audio.fading);assert.deepEqual(env.gain.calls.at(-1),['ramp',0,12]);assert.equal(old.stops.at(-1),12);
  audio.set('music',.5);assert.deepEqual(env.gain.calls.at(-1),['ramp',0,12]);audio.startRound();assert(old.disconnected);assert.notEqual(audio.source,old);assert.equal(audio.source.started[1],.56);
  audio.stop();assert(!audio.source&&!audio.active);audio.startRound();assert(audio.source);audio.stop();
  const next=new window.GameAudio({storage,contextFactory:()=>context,fetcher:async()=>({ok:false})});assert.equal(next.settings.music,.5);assert.equal(next.settings.sfx,.8);assert.equal(next.settings.muted,false);
  next.startRound();next.unlock();await settle();assert.equal(next.status,'unavailable');assert(!next.source);
  audio.startRound();audio.selectTrack({name:'Other',url:'other.mp3'});await settle();assert(audio.source.loop);assert.equal(audio.source.loopStart,0);assert.equal(audio.source.loopEnd,316.296);audio.stop();
  console.log('PASS audio: autoplay unlock, one source, loop bounds, separate persisted volume/mute, 2s KO fade, rematch, stop, alternative track, missing audio');
})().catch(err=>{console.error(err);process.exitCode=1;});
