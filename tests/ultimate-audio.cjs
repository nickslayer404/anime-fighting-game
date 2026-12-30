const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../dist'),window={},context=vm.createContext({window});
for(const p of ['src/audio.js','src/animation.js','src/physics.js','src/abilities.js','src/combat.js','assets/characters/luffy/character.js','assets/characters/enel/character.js','assets/characters/luffy/abilities.js','assets/characters/enel/abilities.js','assets/characters/luffy/gear-second/form.js','assets/characters/enel/amaru/form.js','assets/characters/luffy/gear-second/combat/combat.js','assets/characters/enel/amaru/combat/combat.js'])vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context);
class Param{constructor(){this.calls=[]}setValueAtTime(v,t){this.value=v;this.calls.push(['set',v,t])}cancelScheduledValues(t){this.calls.push(['cancel',t])}linearRampToValueAtTime(v,t){this.calls.push(['ramp',v,t])}}
class Node{constructor(){this.gain=new Param();this.stops=[]}connect(n){this.target=n}disconnect(){this.disconnected=true}start(...args){this.started=args}stop(t){this.stops.push(t)}}
const ac={state:'running',currentTime:10,destination:{},sources:[],createGain:()=>new Node(),createBufferSource(){const n=new Node();this.sources.push(n);return n},async decodeAudioData(bytes){return {duration:bytes.byteLength}}};
const hashes={luffy:'76959e6351d0b164a025717135f62ca2459328afba29d8d62fdbd66ae12dbce4',enel:'6aea71b35f1f5c374b66c91e4d15a226051fa1ab05e9350509de43d41fb07b8a','nick-slayer':'e730d2fc6951a68bc5eab8cb247b922314a13e08f77b585e4a91ca44e67e63b6',mitsos:'0e5b63c15e09d89140e4b1ece9efe5e6cd2caae044a06ebf797631abf35298f7'};
(async()=>{
  const counts={},audio=new window.GameAudio({uiAssets:{},menuPlaylist:[],contextFactory:()=>ac,fetcher:async url=>{counts[url]=(counts[url]||0)+1;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)}}});
  for(const [id,spec] of Object.entries(window.ULTIMATE_ASSETS))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,spec.url))).digest('hex'),hashes[id]);
  audio.unlock();await audio.decodeUltimate();assert.equal(audio.ultimateBuffers.size,4);audio.startRound();audio.fight();
  const arena=new window.CombatArena([window.CHARACTERS.luffy,window.CHARACTERS.enel],{presentation:false});
  arena.onUltimateAccepted=e=>{assert.equal(e.time,arena.time);assert(arena.fighters[e.player].ability.cast);assert(audio.ultimateAccepted(e));assert.equal(ac.sources.at(-1).started[0],ac.currentTime);};
  const tap=(i)=>{arena.input(i,'ultimate',true);arena.input(i,'ultimate',false)};
  tap(0);arena.advance(1000/120);assert.equal(audio.ultimateStats.plays,0);
  for(const p of arena.fighters)p.ability.energy=100;
  tap(0);tap(1);arena.advance(1000/120);assert.equal(audio.ultimateStats.plays,2);assert.equal(audio.ultimateVoices.size,2);
  assert.deepEqual(audio.duckGain.gain.calls.at(-1),['set',.6,10]);assert.equal(audio.musicGain.gain.value,.4);
  const [a,b]=audio.ultimateVoices;assert.equal(a.character,'luffy');assert.equal(b.character,'enel');assert.equal(a.time,b.time);assert.equal(a.source.loop,false);
  tap(0);arena.advance(1000/120);assert.equal(audio.ultimateStats.plays,2);
  audio.set('muted',true);assert.equal(audio.masterGain.gain.value,0);assert.equal(audio.ultimateVoices.size,2);audio.set('music',.8);audio.set('sfx',.5);audio.set('muted',false);assert.equal(audio.musicGain.gain.value,.8);
  ac.currentTime=14;a.source.onended();assert.equal(audio.duckTarget,.6);b.source.onended();assert.deepEqual(audio.duckGain.gain.calls.at(-1),['ramp',1,14.25]);
  for(const character of ['nick-slayer','mitsos','nick-slayer'])assert(audio.ultimateAccepted({character,player:0,time:1}));
  assert.equal(audio.duckTarget,.6);audio.knockout();assert.equal(audio.ultimateVoices.size,0);assert.equal(audio.ultimateStats.stopped,3);assert.equal(audio.duckTarget,1);
  audio.startRound();assert(audio.ultimateAccepted({character:'luffy',player:0,time:0}));audio.returnToMenu();assert.equal(audio.ultimateVoices.size,0);
  assert(audio.ultimateAccepted({character:'luffy',player:0,time:0})===false);
  for(const spec of Object.values(window.ULTIMATE_ASSETS))assert.equal(counts[spec.url],1);
  console.log('PASS four SHA-256 assets, preload/cache, same fixed-tick starts, failed and repeated activation, simultaneous voices, mute, duck/ramp, KO and navigation cleanup');
})().catch(e=>{console.error(e);process.exit(1)});
