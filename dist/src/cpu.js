(function(global){
  "use strict";
  // Controller tuning only: these settings never modify fighter statistics.
  function level(lo,hi,block,correct,combo,anti,jump,aerial,punish,mistake,chain,adapt){
    return Object.freeze({lo,hi,block,correct,combo,anti,jump,aerial,punish,mistake,chain,adapt,reaction:lo});
  }
  const DIFFICULTIES=Object.freeze({
    easy:level(.50,.75,.20,.30,.15,.10,0,0,.10,.30,2,0),
    normal:level(.32,.50,.45,.55,.40,.35,.25,.20,.35,.20,3,.35),
    hard:level(.20,.32,.65,.75,.70,.65,.60,.55,.65,.10,5,.75),
    expert:level(.14,.24,.80,.90,.90,.85,.85,.80,.85,.05,5,1)
  });
  const profiles={
    luffy:{style:'Unpredictable',range:109,reach:391,heavy:280,pressure:.90,jump:.20,special:.34,smash:.15},
    enel:{style:'Strategist',range:275,reach:840,heavy:246,pressure:.40,jump:.06,special:.90,smash:.38},
    'nick-slayer':{style:'Predator',range:110,reach:650,heavy:183,pressure:.94,jump:.12,special:.24,smash:.26},
    mitsos:{style:'Juggernaut',range:158,reach:600,heavy:245,pressure:.52,jump:.04,special:.32,smash:.39}
  };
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
    return {id:f.id,low:f.lowGuard,guardHits:f.guardHits,recovery:!!(f.attack&&(f.attack.phase==='recovery'||f.attack.age>=f.attack.end)),x:f.body.x,y:f.body.y,vx:f.body.vx,vy:f.body.vy,grounded:f.body.grounded,facing:f.body.facing,state:f.stateName,guarding:f.guarding,hp:f.hp,invulnerable:f.invulnerable>0,transform:!!f.ability?.transform,heavyPhase:f.attack?.phase??null,heavyRemaining:f.attack?.phaseRemaining??0};
  }
  function ownState(f,time){
    const a=f.attack;
    return {...visible(f),comboCount:f.combo.count,jumpUsed:f.jumpUsed,airCount:f.airCount,landed:time<f.landUntil,holdBlock:f.blockHeld,stunned:!!f.reaction||f.blockStun>1e-8,cast:!!f.ability?.cast,cooldown:Math.max(0,f.cooldownUntil-time),maxChain:f.config.maxChain,
      attack:a?{key:a.key,chain:a.chain,confirmed:a.confirmed,frame:a.clock.frame?.sourceIndex??a.clock.index,hitTime:a.hitTime}:null,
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
      super(index,emit);this.level=normalizeDifficulty(difficulty);this.tuning=DIFFICULTIES[this.level];
      this.id=character.id;this.seed=seed;this.reset();
    }
    reset(){
      this.clear();this.stats={};this.rng=seededRandom(this.seed);
      this.profile={...(profiles[this.id]??{style:"Balanced",range:138,reach:390,heavy:175,pressure:.62,jump:.12,special:.28,smash:.23})};
      for(const key of ['pressure','jump','special','smash'])this.profile[key]*=.9+.2*this.rng();
      const l=this.tuning;this.delay=l.lo+this.rng()*(l.hi-l.lo);
    }
    clear(){super.clear();this.memory=[];this.last=null;this.next=0;this.confirm=-1;this.action='observe';}
    update(t,s,o,w){
      if(!o)return;
      const l=this.tuning,p=this.profile,roll=n=>chance(this.rng,n),dx=o.x-s.x,d=Math.abs(dx),toward=direction(Math.sign(dx)||s.facing),back=toward==='left'?'right':'left';
      const seen=o.guarding?(o.low?'lowBlock':'block'):!o.grounded?'jump':o.vx*Math.sign(dx)>100?'retreat':o.state;
      if(seen!==this.last){
        this.last=seen;
        if(!['idle','hit','walk','run'].includes(seen))this.memory.push({seen,t});
      }
      this.memory=this.memory.filter(e=>t-e.t<5).slice(-8);
      const spam=k=>l.adapt*Math.min(1,this.memory.filter(e=>e.seen===k).length/3);
      const act=(name,held=[],pulse=null,delay=.12)=>{
        this.next=t+delay;this.action=name;this.hold(held);if(pulse)this.pulse(pulse);
      };
      if(s.cast||s.stunned||s.landed){this.hold([]);return;}
      if(s.attack){
        const a=s.attack;
        if(!a.confirmed||a.hitTime===this.confirm||s.comboCount>=l.chain)return;
        this.confirm=a.hitTime;
        if(['light','heavy','uppercut'].includes(a.key)&&!s.jumpUsed&&roll(l.jump*(a.key==='uppercut'?1:this.id==='luffy'?.14:.25))){
          return act('jump cancel',[toward],'jump',.09);
        }
        if(a.key==='airLight'&&roll(l.aerial))return act('air finisher',[],'kick');
        if(['light','heavy'].includes(a.key)&&roll(l.combo)){
          if(a.chain>=2&&roll(l.jump))return act('launcher',['crouch'],'punch');
          return act('chain',[],a.chain>=2||roll(.52)?'kick':'punch');
        }
        return;
      }
      if(t<this.next)return;
      const risk=s.hp<1000,corner=s.x<w.minX+110||s.x>w.maxX-110;
      const close=o.id==='enel'||spam('retreat')>.45||spam('special')>.5;
      const pressure=p.pressure+(s.transform?.24:0)+(o.hp<1000?.14:0)-(s.hp<2500&&!risk?.10:0)+(risk?(p.pressure>.7?.15:-.14):0)-(o.transform?.17:0);
      const ideal=(s.transform&&this.id==='enel'?150:p.range)+(o.id==='mitsos'?28:0)-(close?20:0);
      if(roll(l.mistake))return act('hesitate',[],null,.18);
      if(!s.grounded){
        if(!s.airCount&&d<186&&s.vy>-320)return act('jump-in',[toward],roll(l.aerial)?'punch':'kick');
        return act('air drift',[toward],null,.06);
      }
      if(s.ability?.ultimate.ready&&(this.level==='easy'||risk||d>260||o.recovery||o.invulnerable))return act('awaken',[],'ultimate');
      if(!o.invulnerable&&!o.grounded&&d<160&&roll(l.anti+.18*spam('jump')+(o.id==='luffy'?.06:0)))return act('anti-air',['crouch'],'punch');
      if(s.guardHits===3&&!corner&&d<220&&roll(.75))return act('escape guard break',[back],'jump',.18);
      if(o.recovery&&d<215&&roll(l.punish))return act('recovery opening',[],d<146?'punch':d<=p.heavy?'powerStrike':'kick');
      const threat=(!o.recovery&&['light','heavy','powerStrike','sweep','airHeavy','airLight','uppercut'].includes(o.state)&&d<290)||o.state==='special'||o.projectiles?.length;
      if(threat&&roll(l.block+(this.id==='mitsos'?.08:0))){
        const low=roll(l.correct)?o.state==='sweep'||(o.state==='light'&&roll(spam('light'))):o.state!=='sweep';
        return act('guard',low?['crouch','block']:['block'],null,o.state==='special'?.45:.22);
      }
      if(o.invulnerable)return act('space wake-up',d>ideal+45?[toward]:[],null,.09);
      if(d<145&&spam('light')>.5&&roll(.55))return act('duck and rise',['crouch'],'punch');
      if(d<200&&spam('powerStrike')>.45&&!corner&&roll(.45))return act('bait',[back],null,.19);
      // The long windup loses to a close approach. Use Bazooka at its tip instead.
      if(this.id==='luffy'&&d>172&&d<=p.heavy&&o.grounded&&roll(this.level==='expert'?.52:.32))return act('tip range',[],'powerStrike');
      if(this.id==='nick-slayer'&&o.id==='enel'&&d>198&&d<430&&!o.guarding&&roll(.65))
        return act('cut off retreat',[toward],null,.15);
      if(this.id==='nick-slayer'&&o.id==='luffy'&&d>198&&d<325&&!o.guarding&&roll(.50))
        return act('close reach gap',[toward],null,.15);
      if(d>(this.id==='luffy'?325:this.id==='nick-slayer'?320:195)&&d<p.reach&&s.ability?.special.ready&&roll(p.special))return act('ranged',[],'special',.20);
      if(d<ideal-42&&!corner&&roll(1-pressure))return act('make space',[back],null,.19);
      if(d<188&&(o.guarding||spam('block')>.5||spam('lowBlock')>.5)){
        if(o.guardHits===3&&d<138)return act('break guard',[],'punch');
        if(o.low||spam('lowBlock')>.5||roll(spam('sweep')*.3))return act('overhead',[],'powerStrike');
        return act('sweep',['crouch'],'kick');
      }
      if(this.id==='nick-slayer'&&d<153&&roll(o.id==='luffy'?.55:.38))return act('close pressure',[],roll(o.id==='luffy'?.25:.58)?'kick':'punch');
      if(this.id==='nick-slayer'&&d>=153&&d<198&&roll(o.id==='luffy'?.62:.42))return act('cut off',[toward],'kick');
      if(this.id==='luffy'&&d<148&&!o.low&&roll(.48))return act('quick pressure',[],'punch');
      if(d<=p.heavy&&roll(p.smash+(s.transform?.10:0)))return act('heavy',[],'powerStrike');
      if(d>165&&d<395&&roll(p.jump+(corner?.18:0)))return act('cross-up',[toward],'jump',.12);
      if(d>165||d>ideal&&roll(pressure))return act('approach',[toward],null,.13);
      if(roll(.14))return act('low mix',['crouch'],'kick');
      if(roll(.08))return act('launch',['crouch'],'punch');
      return act('pressure',[],d>143||roll(.35)?'kick':'punch');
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
    constructor(arena,{mode='local',difficulty='normal',firstLevel=difficulty,dummy='manual',seed=0x5eed1234}={}){
      this.arena=arena;this.mode=Object.hasOwn(MODES,mode)?mode:'local';this.difficulty=normalizeDifficulty(difficulty);this.firstLevel=normalizeDifficulty(firstLevel);this.dummy=normalizeDummy(dummy);this.seed=Number(seed)>>>0;
      this.controllers=[];this.history=[];this.reset();
    }
    owns(i){return !!this.controllers[i];}
    reset(){
      this.history=[];this.controllers=controllerTypes(this.mode,this.dummy).map((type,i)=>{
        const emit=(index,action,down)=>this.arena.input(index,action,down,this);
        return type==='human'?null:type==='cpu'?new CPUController(i,this.arena.fighters[i].body.character,i===0?this.firstLevel:this.difficulty,(this.seed^Math.imul(i+1,0x9e3779b9)^Math.imul(this.arena.round,0x85ebca6b))>>>0,emit):new TrainingDummy(i,type,emit);
      });
    }
    clear(){this.history=[];for(const c of this.controllers)c?.clear();}
    setDummy(type){this.dummy=normalizeDummy(type);this.arena.clearInputs();this.reset();}
    step(t){
      if(!this.controllers.some(Boolean))return;
      const fighters=this.arena.fighters;
      for(const [i,c] of this.controllers.entries()){
        if(!c)continue;
        const dashing=fighters[i].body.dashRemaining>0;
        if(dashing&&!c.wasDashing)c.stats.dash=(c.stats.dash||0)+1;
        c.wasDashing=dashing;
      }
      const views=fighters.map(visible),own=fighters.map(f=>ownState(f,t));
      for(const q of this.arena.projectiles?.snapshot()||[])(views[q.owner].projectiles??=[]).push(q);
      this.history.push({time:t,views});
      while(this.history.length>1&&this.history[1].time<t-.80)this.history.shift();
      for(const [i,c] of this.controllers.entries()){
        if(!c)continue;
        const cutoff=t-(c.delay??0);let past=null;
        for(let j=this.history.length-1;j>=0;j--)if(this.history[j].time<=cutoff+1e-8){past=this.history[j].views[1-i];break;}
        c.update(t,own[i],past,this.arena.world);
      }
    }
    snapshot(){return {mode:this.mode,difficulty:this.difficulty,firstLevel:this.firstLevel,dummy:this.dummy,seed:this.seed,types:controllerTypes(this.mode,this.dummy),players:this.controllers.map(c=>c?{action:c.action,stats:{...c.stats},profile:c.profile?.style??c.type}:null)};}
  }
  global.CPUController=CPUController;global.MatchInputDriver=MatchInputDriver;global.CPU_DIFFICULTIES=DIFFICULTIES;global.GAME_MODES=MODES;global.TRAINING_DUMMIES=DUMMIES;global.controllerTypes=controllerTypes;global.seededRandom=seededRandom;
})(window);
