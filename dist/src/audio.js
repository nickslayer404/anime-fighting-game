(function(global){
  "use strict";
  const KEY='anime-fighting.audio.v1', defaults={master:1,music:.4,sfx:.65,muted:false};
  const clamp=v=>Math.max(0,Math.min(1,Number(v)));
  const BATTLE_PLAYLIST=Object.freeze([
    Object.freeze({id:'a',name:'A — Orchestral Rock',url:'assets/audio/music/battle/a-orchestral-rock.ogg'}),
    Object.freeze({id:'c',name:'C — Japanese Rock',url:'assets/audio/music/battle/c-japanese-rock.ogg'}),
    Object.freeze({id:'d',name:'D — Pirate Orchestral',url:'assets/audio/music/battle/d-pirate-orchestral.ogg'})
  ]);
  const MENU_PLAYLIST=Object.freeze([
    Object.freeze({id:'sails',name:'Sails of Freedom',url:'assets/audio/music/menu/d-sails-of-freedom.ogg'}),
    Object.freeze({id:'golden',name:'The Golden Voyage',url:'assets/audio/music/menu/f-the-golden-voyage.ogg'})
  ]);
  const UI_SFX=Object.freeze({
    navigation:'assets/audio/sfx/ui/menu-navigation.wav',
    confirm:'assets/audio/sfx/ui/menu-confirm.wav',
    back:'assets/audio/sfx/ui/menu-back.wav'
  });
  // Original files stay byte-identical. Gain only: target -27 LUFS, with
  // conservative peak headroom for two concurrent voices and music/SFX.
  const ULTIMATE_ASSETS=Object.freeze({
    luffy:Object.freeze({url:'assets/audio/sfx/ultimate/luffy_ultimate.mp3',gain:.1396}),
    enel:Object.freeze({url:'assets/audio/sfx/ultimate/enel_ultimate.mp3',gain:.184}),
    'nick-slayer':Object.freeze({url:'assets/audio/sfx/ultimate/nick_ultimate.mp3',gain:.1679}),
    mitsos:Object.freeze({url:'assets/audio/sfx/ultimate/mitsos_ultimate.mp3',gain:.188})
  });
  const ULTIMATE_DUCK=.6, ULTIMATE_RESTORE=.25;
  const pickIndex=(rng,n)=>Math.min(n-1,Math.max(0,Math.floor(rng()*n)));
  const MENU_FADE=.45, MENU_RESUME_FADE=.3, EXIT_FADE=.3;
  // Start and end offsets (seconds) in the supplied, gapless MP3.
  const calls={'3':[.110,1.04],'2':[1.213,2.045],'1':[2.066,2.932],'FIGHT!':[2.938,3.94]};
  class GameAudio{
    constructor({playlist=BATTLE_PLAYLIST,menuPlaylist=MENU_PLAYLIST,uiAssets=UI_SFX,ultimateAssets=ULTIMATE_ASSETS,rng=Math.random,menuRng=Math.random,cacheLimit=2,fetcher=global.fetch?.bind(global),contextFactory=()=>new (global.AudioContext||global.webkitAudioContext)(),storage=null}={}){
      if(!playlist.length||new Set(playlist.map(t=>t.id)).size!==playlist.length)throw Error('Invalid battle playlist');
      this.playlist=[...playlist];this.rng=rng;this.cacheLimit=Math.max(1,Math.floor(cacheLimit));this.lastTrack=null;this.fetcher=fetcher;this.contextFactory=contextFactory;
      try{this.storage=storage||global.localStorage;}catch{}
      this.settings={...defaults};
      try{const s=JSON.parse(this.storage?.getItem(KEY)||'{}');for(const k of ['master','music','sfx'])if(typeof s[k]==='number'&&Number.isFinite(s[k]))this.settings[k]=clamp(s[k]);if(typeof s.muted==='boolean')this.settings.muted=s.muted;if(this.playlist.some(t=>t.id===s.lastTrack))this.lastTrack=s.lastTrack;}catch{}
      this.ctx=null;this.buffer=null;this.source=null;this.active=false;this.fighting=false;this.fading=false;this.loadId=0;this.status='idle';this.track=null;this.prepared=false;this.cache=new Map();this.generation=0;this.effects=new Set();
      this.uiAssets={...uiAssets};this.uiBuffers=new Map();this.uiBytes=new Map();this.uiVoice=null;this.uiPending=null;
      this.uiLastTime=-Infinity;this.uiLastKind=null;this.uiRequests={navigation:0,confirm:0,back:0};this.uiPlays={navigation:0,confirm:0,back:0};
      for(const [kind,url] of Object.entries(this.uiAssets))this.uiBytes.set(kind,Promise.resolve().then(()=>this.fetcher?.(url)).then(r=>r?.ok?r.arrayBuffer():null).catch(()=>null));
      this.ultimateAssets={...ultimateAssets};this.ultimateBuffers=new Map();this.ultimateBytes=new Map();
      this.ultimateVoices=new Set();this.ultimateStats={requests:0,plays:0,ended:0,stopped:0,missed:0};this.ultimateLast=null;this.duckTarget=1;this.duckRestoreAt=0;
      for(const [id,spec] of Object.entries(this.ultimateAssets))this.ultimateBytes.set(id,Promise.resolve().then(()=>this.fetcher?.(spec.url)).then(r=>r?.ok?r.arrayBuffer():null).catch(()=>null));
      // One independent menu choice for the page lifetime, never persisted as a preference.
      this.menuTrack=menuPlaylist.length?menuPlaylist[pickIndex(menuRng,menuPlaylist.length)]:null;
      this.menuWanted=!!this.menuTrack;this.menuStatus=this.menuTrack?'loading':'disabled';this.menuBuffer=null;
      this.menuSource=null;this.menuEnvelope=null;this.menuOffset=0;this.menuStarted=0;this.menuStopAt=null;this.menuGeneration=0;
      if(this.menuTrack)this.menuBytes=Promise.resolve().then(()=>this.fetcher?.(this.menuTrack.url)).then(r=>{if(!r?.ok)throw Error('Menu music unavailable');return r.arrayBuffer();}).catch(()=>null);
    }
    pick(){const pool=this.playlist.length>1?this.playlist.filter(t=>t.id!==this.lastTrack):this.playlist;return pool[Math.min(pool.length-1,Math.max(0,Math.floor(this.rng()*pool.length)))];}
    prepareRound(){
      this.returnToMenu();this.track=this.pick();this.prepared=true;
      this.prime();return this.track;
    }
    prime(){
      const id=++this.loadId,track=this.track;this.buffer=null;this.status='loading';
      const cached=this.cache.get(track.id);
      if(cached){this.cache.delete(track.id);this.cache.set(track.id,cached);this.buffer=cached;this.status='ready';return;}
      this.bytes=Promise.resolve().then(()=>this.fetcher?.(track.url)).then(r=>{if(!r?.ok)throw Error('Music unavailable');return r.arrayBuffer();}).catch(()=>null);
      if(this.ctx)this.decode(id);
    }
    async decode(id=this.loadId){
      if(!this.track||this.buffer||this.decodeId===id)return;this.decodeId=id;const track=this.track,bytesPromise=this.bytes;
      try{const bytes=await bytesPromise;if(!bytes||id!==this.loadId)return this.failed(id);
        const b=await this.ctx.decodeAudioData(bytes);if(id!==this.loadId)return;
        this.cache.set(track.id,b);while(this.cache.size>this.cacheLimit)this.cache.delete(this.cache.keys().next().value);this.buffer=b;this.status='ready';this.reconcile();
      }catch{this.failed(id);}
    }
    failed(id){if(id===this.loadId)this.status='unavailable';}
    unlock(){
      try{
        if(!this.ctx){
          this.ctx=this.contextFactory();this.masterGain=this.ctx.createGain();this.musicGain=this.ctx.createGain();this.sfxGain=this.ctx.createGain();
          this.duckGain=this.ctx.createGain();this.duckGain.gain.setValueAtTime(1,this.ctx.currentTime);this.musicGain.connect(this.duckGain);this.duckGain.connect(this.masterGain);this.sfxGain.connect(this.masterGain);this.masterGain.connect(this.ctx.destination);
          this.apply();this.decode();this.decodeMenu();this.decodeUI();this.decodeUltimate();this.decodeCalls();
        }
        if(this.ctx.state!=='running')Promise.resolve(this.ctx.resume()).then(()=>this.reconcile()).catch(()=>{});
        else this.reconcile();
      }catch{this.status='unsupported';}
    }
    set(k,v){
      if(k==='muted')this.settings.muted=!!v;
      else if(['master','music','sfx'].includes(k)&&Number.isFinite(Number(v)))this.settings[k]=clamp(v);
      this.save();
      this.apply();
      if(!this.uiAudible()){this.uiPending=null;this.stopUI();}
    }
    save(){try{this.storage?.setItem(KEY,JSON.stringify({...this.settings,lastTrack:this.lastTrack}));}catch{}}
    apply(){
      if(!this.ctx)return;
      const t=this.ctx.currentTime;
      this.masterGain.gain.setValueAtTime(this.settings.muted?0:this.settings.master,t);
      this.sfxGain.gain.setValueAtTime(this.settings.sfx,t);
      this.musicGain.gain.setValueAtTime(this.settings.music,t);
    }
    async decodeCalls(){
      if(!global.roundCallMP3)return;
      try{
        const data=Uint8Array.from(global.atob(global.roundCallMP3),c=>c.charCodeAt(0));
        this.callBuffer=await this.ctx.decodeAudioData(data.buffer);
      }catch{this.callBuffer=null;}
    }
    stopCall(){
      const voice=this.callVoice;
      this.callVoice=null;this.callKey=null;
      if(voice){voice.onended=null;try{voice.stop();}catch{}voice.disconnect();}
    }
    syncCall(arena,paused){
      if(!this.active||paused||!this.callBuffer||this.ctx?.state!=='running'){
        if(this.callKey)this.stopCall();
        return;
      }
      const counting=arena.matchState==='COUNTDOWN';
      const key=counting?String(arena.countdown):arena.matchState==='FIGHTING'?'FIGHT!':null;
      if(key===this.callKey)return;
      this.stopCall();
      if(!key||!calls[key])return;
      this.callKey=key;
      const [start,end]=calls[key];
      const elapsed=counting?Math.max(0,arena.stateTime-(3-arena.countdown)):arena.stateTime;
      const offset=start+elapsed;
      if(offset>=end)return;
      const voice=this.ctx.createBufferSource();
      voice.buffer=this.callBuffer;voice.connect(this.sfxGain);
      this.callVoice=voice;
      voice.onended=()=>{voice.disconnect();if(this.callVoice===voice)this.callVoice=null;};
      voice.start(0,offset,end-offset);
    }
    startRound(){
      this.stopCall();
      if(!this.prepared)this.prepareRound();
      this.prepared=false;this.active=true;this.fighting=false;this.lastTrack=this.track.id;this.save();
    }
    fight(){
      if(!this.active)return;
      this.fighting=true;this.menuWanted=false;
      this.fadeMenu();this.reconcile();
    }
    // Only one music source at a time; a new source starts after the previous
    // envelope reaches zero and onended confirms that playback has stopped.
    reconcile(){if(this.menuWanted)this.startMenuIfReady();else this.startIfReady();this.flushUI();}
    async decodeMenu(){
      if(!this.menuTrack||this.menuDecoding||this.menuBuffer)return;
      this.menuDecoding=true;
      try{const bytes=await this.menuBytes;if(!bytes)throw Error('Missing menu asset');
        this.menuBuffer=await this.ctx.decodeAudioData(bytes);this.menuStatus='ready';this.reconcile();
      }catch{this.menuStatus='unavailable';}
    }
    menuPosition(){
      if(!this.menuBuffer)return this.menuOffset;
      if(!this.menuSource)return this.menuOffset;
      const end=Math.min(this.ctx.currentTime,this.menuStopAt??Infinity);
      return (this.menuOffset+Math.max(0,end-this.menuStarted))%this.menuBuffer.duration;
    }
    startMenuIfReady(){
      if(!this.menuWanted||this.menuSource||this.source||!this.menuBuffer||this.ctx?.state!=='running')return;
      const source=this.ctx.createBufferSource(),envelope=this.ctx.createGain(),t=this.ctx.currentTime;
      source.buffer=this.menuBuffer;source.loop=true;source.loopStart=0;source.loopEnd=this.menuBuffer.duration;
      const offset=this.menuOffset%this.menuBuffer.duration;
      envelope.gain.setValueAtTime(0,t);envelope.gain.linearRampToValueAtTime(1,t+MENU_RESUME_FADE);
      source.connect(envelope);envelope.connect(this.musicGain);
      this.menuSource=source;this.menuEnvelope=envelope;this.menuStarted=t;this.menuStopAt=null;this.menuGeneration++;
      source.onended=()=>{
        if(this.menuSource===source){
          this.menuOffset=this.menuPosition();this.menuSource=null;this.menuEnvelope=null;this.menuStopAt=null;
          source.disconnect();envelope.disconnect();this.reconcile();
        }
      };
      source.start(0,offset);
    }
    fadeMenu(){
      if(!this.menuSource||this.menuStopAt!==null)return;
      const t=this.ctx.currentTime;this.menuStopAt=t+MENU_FADE;
      this.fadeEnvelope(this.menuEnvelope,t,this.menuStopAt);
      this.menuSource.stop(this.menuStopAt);
    }
    fadeEnvelope(envelope,t,end){
      const gain=envelope.gain;
      if(typeof gain.cancelAndHoldAtTime==='function')gain.cancelAndHoldAtTime(t);
      else{gain.cancelScheduledValues(t);gain.setValueAtTime(1,t);}
      gain.linearRampToValueAtTime(0,end);
    }
    results(){this.menuWanted=!!this.menuTrack;this.reconcile();}
    returnToMenu(){
      this.menuWanted=!!this.menuTrack;
      this.clearBattle(this.menuTrack?EXIT_FADE:0);
      this.reconcile();
    }
    startIfReady(){
      if(this.menuWanted||this.menuSource||!this.active||!this.fighting||this.fading||this.source||!this.buffer||this.ctx?.state!=='running')return;
      const source=this.ctx.createBufferSource(), envelope=this.ctx.createGain();source.buffer=this.buffer;source.loop=true;
      const start=Math.min(this.track.loopStart||0,Math.max(0,this.buffer.duration-.05));
      const end=Math.min(this.track.loopEnd||this.buffer.duration,this.buffer.duration);
      source.loopStart=start;source.loopEnd=end>start?end:this.buffer.duration;
      envelope.gain.setValueAtTime(1,this.ctx.currentTime);source.connect(envelope);envelope.connect(this.musicGain);
      this.source=source;this.envelope=envelope;this.generation++;
      source.onended=()=>{source.disconnect();envelope.disconnect();if(this.source===source){this.source=null;this.envelope=null;this.fading=false;this.reconcile();}};
      source.start(0,start);
    }
    knockout(){
      this.stopCall();
      this.stopUltimates();
      if(!this.active)return;
      this.active=false;this.fighting=false;
      if(!this.source)return;
      this.fadeBattle(2);
    }
    fadeBattle(seconds){
      if(!this.source||this.fading)return;
      const t=this.ctx.currentTime;this.fading=true;
      this.fadeEnvelope(this.envelope,t,t+seconds);this.source.stop(t+seconds);
    }
    clearBattle(fade=0){
      this.stopCall();
      this.stopUltimates();
      this.active=false;this.fighting=false;this.prepared=false;
      this.loadId++;this.track=null;this.buffer=null;this.status='idle';
      if(this.source&&fade>0){this.fadeBattle(fade);}
      else{
        const s=this.source,e=this.envelope;this.source=null;this.envelope=null;this.fading=false;
        if(s){s.onended=null;try{s.stop();}catch{}s.disconnect();e.disconnect();}
      }
      for(const effect of this.effects){effect.onended=null;try{effect.stop();}catch{}effect.disconnect();effect.effectGain.disconnect();}this.effects.clear();
    }
    stop(){
      this.uiPending=null;this.stopUI();
      this.menuWanted=false;this.clearBattle();
      if(this.menuSource){
        const source=this.menuSource,envelope=this.menuEnvelope;this.menuOffset=this.menuPosition();this.menuSource=null;this.menuEnvelope=null;this.menuStopAt=null;
        source.onended=null;try{source.stop();}catch{}source.disconnect();envelope.disconnect();
      }
    }
    decodeUltimate(){
      if(this.ultimateDecoding)return this.ultimateDecoding;
      this.ultimateDecoding=Promise.all([...this.ultimateBytes].map(async([id,promise])=>{
        try{const bytes=await promise;if(!bytes)return;const buffer=await this.ctx.decodeAudioData(bytes);this.ultimateBuffers.set(id,buffer);}catch{}
      }));
      return this.ultimateDecoding;
    }
    duckMusic(){
      const t=this.ctx.currentTime,g=this.duckGain.gain;
      g.cancelScheduledValues(t);g.setValueAtTime(ULTIMATE_DUCK,t);
      this.duckTarget=ULTIMATE_DUCK;this.duckRestoreAt=0;
    }
    restoreMusic(){
      if(!this.ctx||this.duckTarget===1)return;
      const t=this.ctx.currentTime,g=this.duckGain.gain;
      g.cancelScheduledValues(t);g.setValueAtTime(ULTIMATE_DUCK,t);g.linearRampToValueAtTime(1,t+ULTIMATE_RESTORE);
      this.duckTarget=1;this.duckRestoreAt=t+ULTIMATE_RESTORE;
    }
    // Called synchronously by the successful simulation acceptance hook, never
    // by animation/render events or raw keyboard input. No deferred playback.
    ultimateAccepted({character,player,time}){
      this.ultimateStats.requests++;
      const buffer=this.ultimateBuffers.get(character),spec=this.ultimateAssets[character];
      if(!this.active||this.ctx?.state!=='running'||!buffer||!spec){this.ultimateStats.missed++;return false;}
      const t=this.ctx.currentTime,source=this.ctx.createBufferSource(),gain=this.ctx.createGain();
      source.buffer=buffer;source.loop=false;gain.gain.setValueAtTime(spec.gain,t);
      source.connect(gain);gain.connect(this.sfxGain);
      const voice={source,gain,character,player,time,started:t,duration:buffer.duration};
      source.onended=()=>this.finishUltimate(voice,false);
      try{source.start(t);}catch{source.onended=null;source.disconnect();gain.disconnect();this.ultimateStats.missed++;return false;}
      if(!this.ultimateVoices.size)this.duckMusic();
      this.ultimateVoices.add(voice);this.ultimateStats.plays++;
      this.ultimateLast={character,player,time,started:t,duration:buffer.duration};return true;
    }
    finishUltimate(voice,interrupted){
      if(!this.ultimateVoices.delete(voice))return;
      voice.source.onended=null;
      if(interrupted){try{voice.source.stop();}catch{}}
      voice.source.disconnect();voice.gain.disconnect();
      this.ultimateStats[interrupted?'stopped':'ended']++;
      if(!this.ultimateVoices.size)this.restoreMusic();
    }
    stopUltimates(){for(const voice of [...this.ultimateVoices])this.finishUltimate(voice,true);}
    ultimateSnapshot(){
      return {ready:this.ultimateBuffers.size,expected:Object.keys(this.ultimateAssets).length,...this.ultimateStats,last:this.ultimateLast,active:[...this.ultimateVoices].map(({character,player,time,started,duration})=>({character,player,time,started,duration})),duckTarget:this.duckTarget,restoreAt:this.duckRestoreAt,contextTime:this.ctx?.currentTime??0,durations:Object.fromEntries([...this.ultimateBuffers].map(([id,b])=>[id,b.duration]))};
    }
    async decodeUI(){
      if(this.uiDecoding)return;this.uiDecoding=true;
      await Promise.all([...this.uiBytes].map(async([kind,promise])=>{
        try{const bytes=await promise;if(!bytes)return;const buffer=await this.ctx.decodeAudioData(bytes);this.uiBuffers.set(kind,buffer);this.flushUI();}catch{}
      }));
    }
    uiAudible(){return !this.settings.muted&&this.settings.master>0&&this.settings.sfx>0;}
    ui(kind){
      if(!Object.hasOwn(this.uiAssets,kind))return false;
      this.uiRequests[kind]++;
      if(!this.uiAudible())return false;
      // Keep at most one recent intent while the first gesture unlocks/decodes audio.
      this.uiPending={kind,expires:Date.now()+350};
      if(!this.ctx)this.unlock();
      return this.flushUI();
    }
    flushUI(){
      const pending=this.uiPending;if(!pending)return false;
      if(Date.now()>pending.expires||!this.uiAudible()){this.uiPending=null;return false;}
      if(this.ctx?.state!=='running'||!this.uiBuffers.has(pending.kind))return false;
      this.uiPending=null;
      const kind=pending.kind,t=this.ctx.currentTime,elapsed=t-this.uiLastTime;
      // Navigation is low priority; confirm/back can replace it immediately.
      // Same-kind repeated input is rate-limited; never layer multiple UI voices.
      if(kind===this.uiLastKind&&elapsed<(kind==='navigation'?.12:.16))return false;
      if(kind==='navigation'&&this.uiVoice&&this.uiLastKind!=='navigation'&&elapsed<.3)return false;
      this.stopUI();
      const source=this.ctx.createBufferSource();source.buffer=this.uiBuffers.get(kind);source.loop=false;source.connect(this.sfxGain);
      this.uiVoice=source;this.uiLastKind=kind;this.uiLastTime=t;
      source.onended=()=>{source.disconnect();if(this.uiVoice===source)this.uiVoice=null;};
      source.start(0);this.uiPlays[kind]++;return true;
    }
    stopUI(){const source=this.uiVoice;this.uiVoice=null;if(source){source.onended=null;try{source.stop();}catch{}source.disconnect();}}
    effect(event){
      // Original short, non-musical arcade sound effects, routed separately.
      if(!this.ctx||this.ctx.state!=='running'||this.settings.muted||!this.settings.master||!this.settings.sfx)return;
      const spec={hit:[115,42,.12,'triangle'],block:[430,170,.075,'square'],ability:[440,120,.18,'sine'],transformStart:[95,250,.22,'triangle'],ko:[140,42,.3,'triangle'],awakeningReady:[390,940,.18,'sine']}[event.kind];
      if(!spec)return;
      const [from,to,len,type]=spec,t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
      o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
      g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(this.sfxGain);o.effectGain=g;this.effects.add(o);o.onended=()=>{this.effects.delete(o);o.disconnect();g.disconnect();};o.start(t);o.stop(t+len);
    }
    snapshot(){return {...this.settings,roundCall:{ready:!!this.callBuffer,key:this.callKey??null,playing:!!this.callVoice},ultimate:this.ultimateSnapshot(),ui:{ready:this.uiBuffers.size,active:!!this.uiVoice,last:this.uiLastKind,requests:{...this.uiRequests},plays:{...this.uiPlays}},menu:{track:this.menuTrack?.name??null,trackId:this.menuTrack?.id??null,status:this.menuStatus,playing:!!this.menuSource,fading:this.menuStopAt!==null,position:this.menuPosition(),offset:this.menuOffset,duration:this.menuBuffer?.duration??null,generation:this.menuGeneration,wanted:this.menuWanted},musicScene:this.menuSource?'menu':this.source?'battle':null,track:this.track?.name??'Random battle playlist',trackId:this.track?.id??null,lastTrack:this.lastTrack,status:this.status,active:this.active,fighting:this.fighting,playing:!!this.source,fading:this.fading,loop:!!this.source?.loop,loopStart:this.source?.loopStart??null,loopEnd:this.source?.loopEnd??null,generation:this.generation,context:this.ctx?.state??'locked'};}
  }
  global.GameAudio=GameAudio;global.BATTLE_PLAYLIST=BATTLE_PLAYLIST;global.MENU_PLAYLIST=MENU_PLAYLIST;global.UI_SFX=UI_SFX;global.ULTIMATE_ASSETS=ULTIMATE_ASSETS;
})(window);
