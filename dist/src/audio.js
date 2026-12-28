(function(global){
  "use strict";
  const KEY='anime-fighting.audio.v1', defaults={music:.4,sfx:.65,muted:false};
  const clamp=v=>Math.max(0,Math.min(1,Number(v)));
  const DEFAULT_TRACK={id:'strongest',name:'The Very Very Very Strongest — Samuel Kim Music',url:'assets/audio/music/battle/very-very-very-strongest.mp3',loopStart:.56,loopEnd:313.48};
  class GameAudio{
    constructor({track=DEFAULT_TRACK,fetcher=global.fetch?.bind(global),contextFactory=()=>new (global.AudioContext||global.webkitAudioContext)(),storage=null}={}){
      this.track=track;this.fetcher=fetcher;this.contextFactory=contextFactory;
      try{this.storage=storage||global.localStorage;}catch{}
      this.settings={...defaults};
      try{const s=JSON.parse(this.storage?.getItem(KEY)||'{}');for(const k of ['music','sfx'])if(typeof s[k]==='number'&&Number.isFinite(s[k]))this.settings[k]=clamp(s[k]);if(typeof s.muted==='boolean')this.settings.muted=s.muted;}catch{}
      this.ctx=null;this.buffer=null;this.source=null;this.active=false;this.fading=false;this.loadId=0;this.status='idle';this.objectURL=null;this.prime();
    }
    prime(){
      const id=++this.loadId;this.buffer=null;this.status='loading';
      this.bytes=Promise.resolve().then(()=>this.fetcher?.(this.track.url)).then(r=>{if(!r?.ok)throw Error('Music unavailable');return r.arrayBuffer();}).catch(()=>null);
      if(this.ctx)this.decode(id);
    }
    async decode(id=this.loadId){
      if(this.decodeId===id)return;this.decodeId=id;
      try{const bytes=await this.bytes;if(!bytes||id!==this.loadId)return this.failed(id);
        const b=await this.ctx.decodeAudioData(bytes);if(id!==this.loadId)return;
        this.buffer=b;this.status='ready';this.startIfReady();
      }catch{this.failed(id);}
    }
    failed(id){if(id===this.loadId)this.status='unavailable';}
    unlock(){
      try{
        if(!this.ctx){
          this.ctx=this.contextFactory();this.musicGain=this.ctx.createGain();this.sfxGain=this.ctx.createGain();this.musicGain.connect(this.ctx.destination);this.sfxGain.connect(this.ctx.destination);
          this.apply();this.decode();
        }
        if(this.ctx.state!=='running')Promise.resolve(this.ctx.resume()).then(()=>this.startIfReady()).catch(()=>{});
        else this.startIfReady();
      }catch{this.status='unsupported';}
    }
    set(k,v){
      if(k==='muted')this.settings.muted=!!v;
      else if((k==='music'||k==='sfx')&&Number.isFinite(Number(v)))this.settings[k]=clamp(v);
      try{this.storage?.setItem(KEY,JSON.stringify(this.settings));}catch{}
      this.apply();
    }
    apply(){
      if(!this.ctx)return;
      const t=this.ctx.currentTime;
      this.sfxGain.gain.setValueAtTime(this.settings.muted?0:this.settings.sfx,t);
      // Separate track envelope from master/music volume so volume doesn't interrupt KO fade.
      this.musicGain.gain.setValueAtTime(this.settings.muted?0:this.settings.music,t);
    }
    startRound(){this.stop();this.active=true;this.startIfReady();}
    startIfReady(){
      if(!this.active||this.fading||this.source||!this.buffer||this.ctx?.state!=='running')return;
      const source=this.ctx.createBufferSource(), envelope=this.ctx.createGain();source.buffer=this.buffer;source.loop=true;
      const start=Math.min(this.track.loopStart||0,Math.max(0,this.buffer.duration-.05));
      const end=Math.min(this.track.loopEnd||this.buffer.duration,this.buffer.duration);
      source.loopStart=start;source.loopEnd=end>start?end:this.buffer.duration;
      envelope.gain.setValueAtTime(1,this.ctx.currentTime);source.connect(envelope);envelope.connect(this.musicGain);
      this.source=source;this.envelope=envelope;
      source.onended=()=>{source.disconnect();envelope.disconnect();if(this.source===source){this.source=null;this.envelope=null;this.fading=false;}};
      source.start(0,start);
    }
    knockout(){
      if(!this.active)return;
      this.active=false;
      if(!this.source)return;
      const t=this.ctx.currentTime;this.fading=true;
      this.envelope.gain.cancelScheduledValues(t);this.envelope.gain.setValueAtTime(1,t);this.envelope.gain.linearRampToValueAtTime(0,t+2);
      this.source.stop(t+2);
    }
    stop(){
      this.active=false;this.fading=false;
      const s=this.source,e=this.envelope;this.source=null;this.envelope=null;
      if(s){s.onended=null;try{s.stop();}catch{}s.disconnect();e.disconnect();}
    }
    selectTrack(track){
      const active=this.active;this.stop();if(this.objectURL){global.URL.revokeObjectURL(this.objectURL);this.objectURL=null;}
      this.track=track||DEFAULT_TRACK;this.active=active;this.prime();
    }
    selectFile(file){
      if(!file)return;
      const url=global.URL.createObjectURL(file);
      this.selectTrack({id:'local',name:file.name,url});this.objectURL=url;
    }
    effect(event){
      // Original short, non-musical arcade sound effects, routed separately.
      if(!this.ctx||this.ctx.state!=='running'||this.settings.muted||!this.settings.sfx)return;
      const spec={hit:[115,42,.12,'triangle'],block:[430,170,.075,'square'],ability:[440,120,.18,'sine'],transformStart:[95,250,.22,'triangle'],ko:[140,42,.3,'triangle']}[event.kind];
      if(!spec)return;
      const [from,to,len,type]=spec,t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
      o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
      g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(this.sfxGain);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+len);
    }
    snapshot(){return {...this.settings,track:this.track.name,status:this.status,active:this.active,playing:!!this.source,fading:this.fading,loop:!!this.source?.loop,loopStart:this.source?.loopStart??null,loopEnd:this.source?.loopEnd??null,context:this.ctx?.state??'locked'};}
  }
  global.GameAudio=GameAudio;
})(window);
