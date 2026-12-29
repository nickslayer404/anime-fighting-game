(function(global){
  "use strict";
  // Controller tuning only: these settings never modify fighter statistics.
  const DIFFICULTIES=Object.freeze({
    easy:Object.freeze({interval:[.27,.42],reaction:.32,mistake:.28,combo:.22,chain:2,block:.18,dash:.23,jump:.14,heavy:.24,ultimate:.34}),
    normal:Object.freeze({interval:[.15,.24],reaction:.18,mistake:.14,combo:.58,chain:2,block:.39,dash:.38,jump:.18,heavy:.45,ultimate:.65}),
    hard:Object.freeze({interval:[.085,.15],reaction:.105,mistake:.065,combo:.85,chain:3,block:.58,dash:.52,jump:.22,heavy:.54,ultimate:.84}),
    expert:Object.freeze({interval:[.055,.10],reaction:.075,mistake:.025,combo:.96,chain:3,block:.69,dash:.62,jump:.25,heavy:.62,ultimate:.94})
  });
  const DEFAULT=Object.freeze({style:'Balanced',punchRange:132,kickRange:176,preferred:132,heavyMin:100,heavyMax:330,heavyBias:1,motionSensitive:false,ultimateRange:225,advanceBias:1,retreatChance:.20,kickChance:.38});
  const MODES=Object.freeze({local:'Player vs Player',cpu:'Player vs CPU',spectate:'CPU vs CPU',training:'Training Mode'});
  const DUMMIES=Object.freeze({manual:'Manual (Player 2)',idle:'Idle',movement:'Movement',jump:'Jump',block:'Block',cpu:'CPU controlled'});
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const actionFor=Object.freeze({light:'punch',heavy:'kick',special:'heavy'});
  const direction=sign=>sign<0?'left':'right';
  const chance=(rng,p)=>rng()<clamp(p,0,1);
  function seededRandom(seed){
    let state=(Number(seed)>>>0)||0x9e3779b9;
    return ()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};
  }
  function normalizeDifficulty(id){return Object.hasOwn(DIFFICULTIES,id)?id:'normal';}
  function normalizeDummy(id){return Object.hasOwn(DUMMIES,id)?id:'manual';}
  function controllerTypes(mode,dummy='manual'){return mode==='spectate'?['cpu','cpu']:mode==='cpu'?['human','cpu']:mode==='training'?['human',normalizeDummy(dummy)==='manual'?'human':normalizeDummy(dummy)]:['human','human'];}
  // Only past simulated presentation/state is visible to an opponent. Never expose
  // raw keys, pending commands, queues, opponent cooldowns or RNG.
  function visible(f){
    return {x:f.body.x,y:f.body.y,vx:f.body.vx,vy:f.body.vy,grounded:f.body.grounded,facing:f.body.facing,state:f.stateName,guarding:f.guarding,hp:f.hp,invulnerable:f.invulnerable>0,transform:!!f.ability?.transform,heavyPhase:f.attack?.phase??null,heavyRemaining:f.attack?.phaseRemaining??0};
  }
  function ownState(f,time){
    const a=f.attack;
    return {...visible(f),holdBlock:f.blockHeld,stunned:!!f.reaction||f.blockStun>1e-8,cast:!!f.ability?.cast,cooldown:Math.max(0,f.cooldownUntil-time),maxChain:f.config.maxChain,
      attack:a?{key:a.key,chain:a.chain,confirmed:a.confirmed,frame:a.clock.frame?.sourceIndex??a.clock.index,window:[...a.move.cancelFrames],chains:[...a.move.chains]}:null,
      ability:f.ability?.snapshot(time)??null};
  }
  class VirtualController{
    constructor(index,emit){this.index=index;this.emit=emit;this.held=new Set();this.stats={};}
    hold(actions=[]){
      const desired=new Set(actions);
      for(const key of [...this.held])if(!desired.has(key)){this.emit(this.index,key,false);this.held.delete(key);}
      for(const key of desired)if(!this.held.has(key)){this.emit(this.index,key,true);this.held.add(key);this.stats[key]=(this.stats[key]||0)+1;}
    }
    pulse(action){this.emit(this.index,action,true);this.emit(this.index,action,false);this.stats[action]=(this.stats[action]||0)+1;}
    clear(){this.held.clear();}
  }
  class CPUController extends VirtualController{
    constructor(index,character,difficulty,seed,emit){
      super(index,emit);this.level=normalizeDifficulty(difficulty);this.tuning=DIFFICULTIES[this.level];this.profile=Object.freeze({...DEFAULT,...character.ai});this.seed=seed;this.reset();
    }
    reset(){this.clear();this.rng=seededRandom(this.seed);this.next=0;this.nextDash=0;this.dash=null;this.guardUntil=0;this.guardAgain=0;this.comboToken=null;this.comboAttempted=false;this.retreats=0;this.stats={};this.action='observe';}
    clear(){super.clear();this.dash=null;this.guardUntil=0;this.next=0;this.comboToken=null;this.comboAttempted=false;}
    wait(t){this.next=t+this.tuning.interval[0]+this.rng()*(this.tuning.interval[1]-this.tuning.interval[0]);}
    move(sign,t,canDash){
      const key=direction(sign);this.action='advance';
      if(canDash&&t>=this.nextDash&&chance(this.rng,this.tuning.dash*this.profile.advanceBias)){
        // Two legal direction taps, separated in simulation time; no direct dash calls.
        this.hold([]);this.pulse(key);this.dash={key,at:t+.045};this.nextDash=t+.8;this.stats.dash=(this.stats.dash||0)+1;this.action='dash';
      }else this.hold([key]);
    }
    update(t,self,other,world){
      const d=this.tuning,p=this.profile;
      if(!other){this.hold([]);return;}
      const side=other.x>=self.x?1:-1,gap=Math.abs(other.x-self.x),vertical=Math.abs(other.y-self.y),threat=['light','heavy','airLight','airHeavy','special'].includes(other.state);
      if(self.stunned){if(this.guardUntil>0)this.guardAgain=t+.38;this.hold([]);this.dash=null;this.guardUntil=0;this.action=self.cast?'cast':'recover';return;}
      if(self.cast){this.hold(gap>p.preferred?[direction(side)]:[]);this.dash=null;this.guardUntil=0;this.action='cast';return;}
      if(self.attack){
        this.hold(gap>p.preferred?[direction(side)]:[]);this.dash=null;this.guardUntil=0;this.action='attacking';
        const a=self.attack,token=a.key+':'+a.chain;
        if(token!==this.comboToken){this.comboToken=token;this.comboAttempted=false;}
        if(t+1e-8>=this.next&&a.confirmed&&!this.comboAttempted&&a.chain<Math.min(d.chain,self.maxChain)&&a.chains.length&&a.frame>=Math.max(0,a.window[0]-1)&&a.frame<=a.window[1]){
          this.comboAttempted=true;
          if(chance(this.rng,d.combo)){const pick=a.chains[Math.floor(this.rng()*a.chains.length)];this.pulse(actionFor[pick]);this.stats.combo=(this.stats.combo||0)+1;this.action='combo';}
          this.wait(t);
        }
        return;
      }
      this.comboToken=null;this.comboAttempted=false;
      if(this.dash){if(t>=this.dash.at){this.hold([this.dash.key]);this.dash=null;}return;}
      if(this.guardUntil>0){
        if(t<this.guardUntil&&self.grounded){this.hold(['block',direction(-side)]);return;}
        this.hold([]);this.guardUntil=0;this.guardAgain=t+.38;this.next=Math.min(this.next,t);
      }
      if(t+1e-8<this.next)return;
      this.wait(t);
      const ready=self.cooldown<=1e-8;
      // React only to projectiles in the same delayed observation history as
      // opponent poses, never a future path, unprocessed input or live enemy state.
      const incoming=other.projectiles?.find(q=>q.direction*(self.x-q.x)>0&&Math.abs(self.x-q.x)<250&&Math.abs(self.y-q.y)<215);
      if(incoming&&self.grounded&&t>=this.guardAgain){
        if(chance(this.rng,d.block)){this.guardUntil=t+Math.min(.62,.22+Math.abs(self.x-incoming.x)/550);this.hold(['block',direction(-side)]);this.action='guard projectile';return;}
        if(chance(this.rng,d.jump)){this.hold([]);this.pulse('jump');this.action='evade projectile';return;}
      }
      if(!self.grounded){
        if(ready&&self.ability?.ultimate.ready&&chance(this.rng,d.ultimate)){this.hold([direction(side)]);this.pulse('ultimate');this.action='air ultimate';return;}
        this.hold(gap>p.punchRange*.68?[direction(side)]:[]);
        if(ready&&gap<p.kickRange&&vertical<135&&!other.invulnerable&&chance(this.rng,.78-d.mistake))this.pulse(chance(this.rng,.35)?'kick':'punch');
        this.action='air';return;
      }
      // A finite guard window and mandatory non-guard interval prevent endless blocking.
      if(other.heavyPhase==='preparation'&&gap<=p.punchRange&&ready&&other.heavyRemaining>d.reaction+.25&&!other.invulnerable&&chance(this.rng,d.combo*.65)){
        this.hold([]);this.pulse('punch');this.action='interrupt';return;
      }
      if(other.heavyPhase==='preparation'&&gap>p.punchRange&&gap<420&&chance(this.rng,d.dash*.55)){
        this.hold([direction(-side)]);this.action='evade special';return;
      }
      if(threat&&other.heavyPhase!=='recovery'&&gap<(other.state==='special'?440:205)&&vertical<170&&t>=this.guardAgain&&chance(this.rng,d.block)){
        this.guardUntil=t+(other.heavyPhase==='preparation'?other.heavyRemaining+.25:.15+this.rng()*.28);this.hold(['block',direction(-side)]);this.action='guard';return;
      }
      if(chance(this.rng,d.mistake)){this.dash=null;this.hold(chance(this.rng,.45)?['crouch']:[]);this.action='hesitate';return;}
      const ability=self.ability;
      if(ready&&ability?.ultimate.ready&&(gap>=p.ultimateRange||other.state==='hit'||(other.guarding&&gap>p.punchRange))&&chance(this.rng,d.ultimate)){
        this.hold([]);this.pulse('ultimate');this.action='ultimate';this.retreats=0;return;
      }
      // Technical fighters prefer a stationary target for the telegraphed Heavy.
      
      const targetFactor=p.motionSensitive&&d.reaction<=.105?(Math.abs(other.vx)>180?.70:1.12):1;
      if(ready&&ability?.special.ready&&gap>=p.heavyMin&&gap<=p.heavyMax&&vertical<160&&!other.invulnerable&&chance(this.rng,d.heavy*p.heavyBias*targetFactor*(gap<=p.punchRange?.18:other.heavyPhase==='recovery'?1.25:.75)*(other.guarding?.25:1))){
        this.hold([]);this.pulse('heavy');this.action='heavy';this.retreats=0;return;
      }
      if(gap<=p.kickRange&&vertical<155&&ready&&!other.invulnerable){
        // A short hop/crouch is a genuine authored movement action, not an evasion bonus.
        if(gap>p.punchRange*.8&&chance(this.rng,d.jump*.36)){this.hold([direction(side)]);this.pulse('jump');this.action='jump';return;}
        if(gap<=p.punchRange||chance(this.rng,.78)){
          this.hold([]);this.pulse(gap>p.punchRange||chance(this.rng,p.kickChance)?'kick':'punch');this.action='attack';this.retreats=0;return;
        }
      }
      const room=side>0?self.x-world.minX:world.maxX-self.x;
      if(gap<p.preferred&&room>145&&this.retreats<2&&chance(this.rng,p.retreatChance*(threat?1.4:1))){
        this.hold([direction(-side)]);this.retreats++;this.action='space';return;
      }
      if(gap>p.punchRange*.85){
        if(gap>210&&chance(this.rng,d.jump*.28)){this.hold([direction(side)]);this.pulse('jump');this.action='jump';return;}
        this.move(side,t,gap>p.kickRange+25);this.retreats=0;return;
      }
      this.hold([]);this.action='reset spacing';
    }
  }
  class TrainingDummy extends VirtualController{
    constructor(index,type,emit){super(index,emit);this.type=type;this.reset();}
    reset(){this.clear();this.next=0;this.sign=-1;this.stats={};this.action=this.type;}
    clear(){super.clear();this.next=0;}
    update(t,self,_other,world){
      if(this.type==='idle'){this.hold([]);return;}
      if(this.type==='block'){this.hold(['block']);return;}
      if(this.type==='movement'){
        if(self.x<world.minX+150)this.sign=1;else if(self.x>world.maxX-150)this.sign=-1;
        else if(t>=this.next){this.sign*=-1;this.next=t+1.05;}
        this.hold([direction(this.sign)]);return;
      }
      this.hold([]);if(self.grounded&&t>=this.next){this.pulse('jump');this.next=t+1.05;}
    }
  }
  // Arena owns timing; this driver owns controller routing and delayed observations.
  class MatchInputDriver{
    constructor(arena,{mode='local',difficulty='normal',dummy='manual',seed=0x5eed1234}={}){
      this.arena=arena;this.mode=Object.hasOwn(MODES,mode)?mode:'local';this.difficulty=normalizeDifficulty(difficulty);this.dummy=normalizeDummy(dummy);this.seed=Number(seed)>>>0;
      this.controllers=[];this.history=[];this.reset();
    }
    owns(i){return !!this.controllers[i];}
    reset(){
      this.history=[];this.controllers=controllerTypes(this.mode,this.dummy).map((type,i)=>{
        const emit=(index,action,down)=>this.arena.input(index,action,down,this);
        return type==='human'?null:type==='cpu'?new CPUController(i,this.arena.fighters[i].body.character,this.difficulty,(this.seed^Math.imul(i+1,0x9e3779b9)^Math.imul(this.arena.round,0x85ebca6b))>>>0,emit):new TrainingDummy(i,type,emit);
      });
    }
    clear(){this.history=[];for(const c of this.controllers)c?.clear();}
    setDummy(type){this.dummy=normalizeDummy(type);this.arena.clearInputs();this.reset();}
    step(t){
      if(!this.controllers.some(Boolean))return;
      const fighters=this.arena.fighters,views=fighters.map(visible),own=fighters.map(f=>ownState(f,t));
      for(const q of this.arena.projectiles?.snapshot()||[])(views[q.owner].projectiles??=[]).push(q);
      this.history.push({time:t,views});
      while(this.history.length>1&&this.history[1].time<t-.45)this.history.shift();
      for(const [i,c] of this.controllers.entries()){
        if(!c)continue;
        const cutoff=t-(c.tuning?.reaction??0);let past=null;
        for(let j=this.history.length-1;j>=0;j--)if(this.history[j].time<=cutoff+1e-8){past=this.history[j].views[1-i];break;}
        c.update(t,own[i],past,this.arena.world);
      }
    }
    snapshot(){return {mode:this.mode,difficulty:this.difficulty,dummy:this.dummy,seed:this.seed,types:controllerTypes(this.mode,this.dummy),players:this.controllers.map(c=>c?{action:c.action,stats:{...c.stats},profile:c.profile?.style??c.type}:null)};}
  }
  global.CPUController=CPUController;global.MatchInputDriver=MatchInputDriver;global.CPU_DIFFICULTIES=DIFFICULTIES;global.GAME_MODES=MODES;global.TRAINING_DUMMIES=DUMMIES;global.controllerTypes=controllerTypes;global.seededRandom=seededRandom;
})(window);
