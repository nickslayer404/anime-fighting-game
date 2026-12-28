(function(global){
  "use strict";
  const KEY='anime-fighting.audio.v1', defaults={master:1,music:.4,sfx:.65,muted:false};
  const clamp=v=>Math.max(0,Math.min(1,Number(v)));
  const BATTLE_PLAYLIST=Object.freeze([
    Object.freeze({id:'a',name:'A — Orchestral Rock',url:'assets/audio/music/battle/a-orchestral-rock.ogg'}),
    Object.freeze({id:'c',name:'C — Japanese Rock',url:'assets/audio/music/battle/c-japanese-rock.ogg'}),
    Object.freeze({id:'d',name:'D — Pirate Orchestral',url:'assets/audio/music/battle/d-pirate-orchestral.ogg'})
  ]);
  class GameAudio{
    constructor({playlist=BATTLE_PLAYLIST,rng=Math.random,cacheLimit=2,fetcher=global.fetch?.bind(global),contextFactory=()=>new (global.AudioContext||global.webkitAudioContext)(),storage=null}={}){
      if(!playlist.length||new Set(playlist.map(t=>t.id)).size!==playlist.length)throw Error('Invalid battle playlist');
      this.playlist=[...playlist];this.rng=rng;this.cacheLimit=Math.max(1,Math.floor(cacheLimit));this.lastTrack=null;this.fetcher=fetcher;this.contextFactory=contextFactory;
      try{this.storage=storage||global.localStorage;}catch{}
      this.settings={...defaults};
      try{const s=JSON.parse(this.storage?.getItem(KEY)||'{}');for(const k of ['master','music','sfx'])if(typeof s[k]==='number'&&Number.isFinite(s[k]))this.settings[k]=clamp(s[k]);if(typeof s.muted==='boolean')this.settings.muted=s.muted;if(this.playlist.some(t=>t.id===s.lastTrack))this.lastTrack=s.lastTrack;}catch{}
      this.ctx=null;this.buffer=null;this.source=null;this.active=false;this.fighting=false;this.fading=false;this.loadId=0;this.status='idle';this.track=null;this.prepared=false;this.cache=new Map();this.generation=0;this.effects=new Set();
    }
    pick(){const pool=this.playlist.length>1?this.playlist.filter(t=>t.id!==this.lastTrack):this.playlist;return pool[Math.min(pool.length-1,Math.max(0,Math.floor(this.rng()*pool.length)))];}
    prepareRound(){
      this.stop();this.track=this.pick();this.prepared=true;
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
        this.cache.set(track.id,b);while(this.cache.size>this.cacheLimit)this.cache.delete(this.cache.keys().next().value);this.buffer=b;this.status='ready';this.startIfReady();
      }catch{this.failed(id);}
    }
    failed(id){if(id===this.loadId)this.status='unavailable';}
    unlock(){
      try{
        if(!this.ctx){
          this.ctx=this.contextFactory();this.masterGain=this.ctx.createGain();this.musicGain=this.ctx.createGain();this.sfxGain=this.ctx.createGain();
          this.musicGain.connect(this.masterGain);this.sfxGain.connect(this.masterGain);this.masterGain.connect(this.ctx.destination);
          this.apply();this.decode();
        }
        if(this.ctx.state!=='running')Promise.resolve(this.ctx.resume()).then(()=>this.startIfReady()).catch(()=>{});
        else this.startIfReady();
      }catch{this.status='unsupported';}
    }
    set(k,v){
      if(k==='muted')this.settings.muted=!!v;
      else if(['master','music','sfx'].includes(k)&&Number.isFinite(Number(v)))this.settings[k]=clamp(v);
      this.save();
      this.apply();
    }
    save(){try{this.storage?.setItem(KEY,JSON.stringify({...this.settings,lastTrack:this.lastTrack}));}catch{}}
    apply(){
      if(!this.ctx)return;
      const t=this.ctx.currentTime;
      this.masterGain.gain.setValueAtTime(this.settings.muted?0:this.settings.master,t);
      this.sfxGain.gain.setValueAtTime(this.settings.sfx,t);
      this.musicGain.gain.setValueAtTime(this.settings.music,t);
    }
    startRound(){
      if(!this.prepared)this.prepareRound();
      this.prepared=false;this.active=true;this.fighting=false;this.lastTrack=this.track.id;this.save();
    }
    fight(){if(!this.active)return;this.fighting=true;this.startIfReady();}
    startIfReady(){
      if(!this.active||!this.fighting||this.fading||this.source||!this.buffer||this.ctx?.state!=='running')return;
      const source=this.ctx.createBufferSource(), envelope=this.ctx.createGain();source.buffer=this.buffer;source.loop=true;
      const start=Math.min(this.track.loopStart||0,Math.max(0,this.buffer.duration-.05));
      const end=Math.min(this.track.loopEnd||this.buffer.duration,this.buffer.duration);
      source.loopStart=start;source.loopEnd=end>start?end:this.buffer.duration;
      envelope.gain.setValueAtTime(1,this.ctx.currentTime);source.connect(envelope);envelope.connect(this.musicGain);
      this.source=source;this.envelope=envelope;this.generation++;
      source.onended=()=>{source.disconnect();envelope.disconnect();if(this.source===source){this.source=null;this.envelope=null;this.fading=false;}};
      source.start(0,start);
    }
    knockout(){
      if(!this.active)return;
      this.active=false;this.fighting=false;
      if(!this.source)return;
      const t=this.ctx.currentTime;this.fading=true;
      this.envelope.gain.cancelScheduledValues(t);this.envelope.gain.setValueAtTime(1,t);this.envelope.gain.linearRampToValueAtTime(0,t+2);
      this.source.stop(t+2);
    }
    stop(){
      this.active=false;this.fighting=false;this.fading=false;this.prepared=false;
      this.loadId++;this.track=null;this.buffer=null;this.status='idle';
      const s=this.source,e=this.envelope;this.source=null;this.envelope=null;
      if(s){s.onended=null;try{s.stop();}catch{}s.disconnect();e.disconnect();}
      for(const effect of this.effects){effect.onended=null;try{effect.stop();}catch{}effect.disconnect();effect.effectGain.disconnect();}this.effects.clear();
    }
    effect(event){
      // Original short, non-musical arcade sound effects, routed separately.
      if(!this.ctx||this.ctx.state!=='running'||this.settings.muted||!this.settings.master||!this.settings.sfx)return;
      const spec={hit:[115,42,.12,'triangle'],block:[430,170,.075,'square'],ability:[440,120,.18,'sine'],transformStart:[95,250,.22,'triangle'],ko:[140,42,.3,'triangle']}[event.kind];
      if(!spec)return;
      const [from,to,len,type]=spec,t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
      o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
      g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(this.sfxGain);o.effectGain=g;this.effects.add(o);o.onended=()=>{this.effects.delete(o);o.disconnect();g.disconnect();};o.start(t);o.stop(t+len);
    }
    snapshot(){return {...this.settings,track:this.track?.name??'Random battle playlist',trackId:this.track?.id??null,lastTrack:this.lastTrack,status:this.status,active:this.active,fighting:this.fighting,playing:!!this.source,fading:this.fading,loop:!!this.source?.loop,loopStart:this.source?.loopStart??null,loopEnd:this.source?.loopEnd??null,generation:this.generation,context:this.ctx?.state??'locked'};}
  }
  global.GameAudio=GameAudio;global.BATTLE_PLAYLIST=BATTLE_PLAYLIST;
})(window);
