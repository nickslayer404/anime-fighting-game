(function(global){
  "use strict";
  const {STEP,overlap}=global.PhysicsGeometry,EPS=1e-8;
  const DEFAULT_MAX_HEALTH=5000, MATCH_STATES=Object.freeze({INTRO:'INTRO',COUNTDOWN:'COUNTDOWN',FIGHTING:'FIGHTING',KO:'KO',RESULTS:'RESULTS'});
  const {INTRO,COUNTDOWN,FIGHTING,KO,RESULTS}=MATCH_STATES;
  // Public control names map to the existing authored combat/animation IDs.
  const ACTIONS=Object.freeze({powerStrike:'powerStrike',special:'special',punch:'light',kick:'heavy',heavy:'special',ultimate:'ultimate',block:'block'});
  const INTRO_SECONDS=2, COUNTDOWN_SECONDS=3, KO_SECONDS=2;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const rect=(body,box,facing)=>({left:body.x+(facing===1?box.x:-box.x-box.w),right:body.x+(facing===1?box.x+box.w:-box.x),top:body.y+box.y,bottom:body.y+box.y+box.h});
  const validBox=b=>b&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>0&&b.h>0;
  function verify(character){
    const c=character.combat&&{...character.combat,maxHealth:character.combat.maxHealth??DEFAULT_MAX_HEALTH};
    if(!c||!c.attacks||!c.hurtboxes||!Number.isFinite(c.maxHealth)||c.maxHealth<=0)throw new Error('Combat config missing: '+character.id);
    for(const k of ['blockFactor','blockStun','recoveryInvulnerability','inputBuffer','comboWindow','comboScaleStep','comboMinScale','maxChain','knockbackFriction'])if(!Number.isFinite(c[k])||c[k]<0)throw new Error('Invalid combat parameter: '+character.id+' '+k);
    if(c.blockFactor>1||c.comboMinScale>1||c.maxChain<1)throw new Error('Invalid combat scaling: '+character.id);
    for(const stance of ['standing','crouch','air'])if(!validBox(c.hurtboxes[stance]))throw new Error('Invalid hurtbox: '+character.id+' '+stance);
    if(!['light','heavy'].every(k=>Array.isArray(c.reactionFrames?.[k])&&c.reactionFrames[k].length&&c.reactionFrames[k].every(i=>character.animations.hit?.frames.some((f,j)=>(f.sourceIndex??j)===i))))throw new Error('Missing reaction frames: '+character.id);
    for(const type of ['light','heavy','airLight','airHeavy']){
      const m=c.attacks[type];if(!m||!character.animations[m.animation]?.frames.length)throw new Error('Unavailable attack: '+character.id+' '+type);
      const frames=character.animations[m.animation].frames;
      if(!['damage','rate','cooldown','hitStun','knockback','lift','hitStop','shake','lunge'].every(k=>Number.isFinite(m[k])&&m[k]>=0)||m.rate<=0||!m.active.length)throw new Error('Invalid move data: '+type);
      for(const active of m.active)if(!frames.some((f,i)=>(f.sourceIndex??i)===active.frame)||!active.boxes.length||!active.boxes.every(validBox))throw new Error('Invalid hitbox/frame: '+character.id+' '+type+' #'+active.frame);
    }
    for(const anim of ['hit','block','victory'])if(!character.animations[anim]?.frames.length)throw new Error('Missing combat animation: '+character.id+' '+anim);
    return {...c,comboScaleStep:.15,comboMinScale:.55,maxChain:5};
  }

  // damage, startup / active / recovery (ms), horizontal reach
  const tuning={
 "luffy": {
  "light": [64,85,55,155,122],
  "heavy": [122,160,80,240,174],
  "airLight": [58,85,70,140,110],
  "airHeavy": [108,145,90,210,165],
  "powerStrike": [265,340,100,430,280],
  "uppercut": [148,130,90,320,117],
  "sweep": [116,185,90,320,205],
  "special": [200,650,250,450,391]
 },
 "enel": {
  "light": [68,105,60,180,118],
  "heavy": [128,185,85,265,185],
  "airLight": [60,95,75,155,108],
  "airHeavy": [114,160,90,225,172],
  "powerStrike": [280,400,110,480,246],
  "uppercut": [160,160,100,340,126],
  "sweep": [125,210,100,355,190],
  "special": [250,1000,250,550,840]
 },
 "nick-slayer": {
  "light": [66,90,55,165,120],
  "heavy": [130,165,80,245,162],
  "airLight": [59,85,70,145,111],
  "airHeavy": [115,150,90,210,153],
  "powerStrike": [290,350,105,465,183],
  "uppercut": [170,140,90,335,115],
  "sweep": [130,195,95,325,171],
  "special": [200,850,250,500,650]
 },
 "mitsos": {
  "light": [80,120,65,215,118],
  "heavy": [140,205,90,280,166],
  "airLight": [72,115,75,180,110],
  "airHeavy": [125,175,95,245,153],
  "powerStrike": [325,460,120,550,245],
  "uppercut": [185,185,105,380,112],
  "sweep": [143,235,105,390,169],
  "special": [230,1000,250,500,600]
 }
};
  const sheets={"luffy":{"name":"Luffy","moves":{"powerStrike":[85,85,85,85,50,50,215,215],"uppercut":[33,33,32,32,45,45,160,160],"sweep":[47,46,46,46,45,45,160,160],"crouchBlock":[50,50,80,90,90,80,50,50],"guardBreak":[80,70,170,180,180,170,80,70],"knockdown":[40,50,50,40,50,50,60,260],"getUp":[30,30,30,40,40,50,40,40]}},
  "enel":{"name":"Enel","moves":{"powerStrike":[80,80,80,80,80,110,240,240],"uppercut":[40,40,40,40,50,50,170,170],"sweep":[53,53,52,52,50,50,178,177],"crouchBlock":[50,50,80,90,90,80,50,50],"guardBreak":[80,70,170,180,180,170,80,70],"knockdown":[40,50,50,40,50,50,60,260],"getUp":[30,30,30,40,40,50,40,40]}},
  "nick-slayer":{"name":"Nick","moves":{"powerStrike":[88,88,87,87,53,52,233,232],"uppercut":[35,35,35,35,45,45,168,167],"sweep":[49,49,49,48,48,47,163,162],"crouchBlock":[50,50,80,90,90,80,50,50],"guardBreak":[80,70,170,180,180,170,80,70],"knockdown":[40,50,50,40,50,50,60,260],"getUp":[30,30,30,40,40,50,40,40]}},
  "mitsos":{"name":"Mitsos","moves":{"powerStrike":[115,115,115,115,60,60,275,275],"uppercut":[47,46,46,46,53,52,190,190],"sweep":[59,59,59,58,53,52,195,195],"crouchBlock":[50,50,80,90,90,80,50,50],"guardBreak":[80,70,170,180,180,170,80,70],"knockdown":[40,50,50,40,50,50,60,260],"getUp":[30,30,30,40,40,50,40,40]}},
  "gear-second":{"name":"Gear-Second","moves":{"powerStrike":[93,93,93,41,41,118,117,117],"uppercut":[54,53,25,25,24,88,87,87],"sweep":[76,76,25,25,24,88,87,87],"crouchBlock":[50,50,80,90,90,80,50,50],"guardBreak":[80,70,170,180,180,170,80,70],"knockdown":[40,50,50,40,50,50,60,260],"getUp":[30,30,30,40,40,50,40,40]}},
  "amaru":{"name":"Amaru","moves":{"powerStrike":[119,119,119,49,49,143,143,143],"uppercut":[72,71,30,30,29,102,101,101],"sweep":[94,93,30,30,29,106,106,105],"crouchBlock":[50,50,80,90,90,80,50,50],"guardBreak":[80,70,170,180,180,170,80,70],"knockdown":[40,50,50,40,50,50,60,260],"getUp":[30,30,30,40,40,50,40,40]}}};
  const cooldown={luffy:3,enel:5,'nick-slayer':3.5,mitsos:4};
  const extended=['powerStrike','uppercut','sweep'];
  const images=new Map();
  function sheetImage(id,key){
    if(!global.Image)return null;
    const owner=({'gear-second':'luffy',amaru:'enel'})[id]||id;
    const url='assets/characters/'+owner+'/combat-v2/'+sheets[id].name+'-'+key+'.webp';
    if(!images.has(url)){const image=new global.Image();image.src=url;images.set(url,image);
      // Decode once during roster validation, before the first use in a fight.
      // Keep the existing animation fallback if a sheet cannot be decoded.
      image.decode?.().catch(()=>{});}
    return images.get(url);
  }
  function frameAt(times,ms){
    for(let i=0;i<times.length;i++){ms-=times[i];if(ms<0)return i;}
    return times.length-1;
  }
  function height(key){
    if(key==='light')return 'high';
    if(key==='sweep')return 'low';
    return ['powerStrike','airLight','airHeavy'].includes(key)?'overhead':'mid';
  }
  function isLow(c){return c.body.grounded&&(c.body.crouching||c.lowGuard||c.attack?.key==='sweep');}
  function canBlock(c,key){
    return c.guarding&&c.body.grounded&&(height(key)==='mid'||(height(key)==='low')===isLow(c));
  }
  class Combatant {
    constructor(body){this.body=body;this.index=body.index;this.config=verify(body.character);this.ability=global.AbilityController&&body.character.abilities?new global.AbilityController(this):null;this.reset();body.combatant=this;
      for(const id of [this.id,this.ability?.config.ultimate.form])if(sheets[id])for(const key of Object.keys(sheets[id].moves))sheetImage(id,key);
    }
    get animator(){return this.body.animator;}
    get hpRatio(){return this.hp/this.config.maxHealth;}
    get stateName(){return this.koState||(this.reaction?'hit':this.ability?.cast?'ultimateCast':this.blockStun>EPS?'blockstun':this.attack?this.attack.key:this.guarding?'block':this.body.state);}
    reset(unlimited=false){
      this.ability?.reset(unlimited);this.hp=this.config.maxHealth;this.attack=null;this.reaction=null;this.invulnerable=0;this.blockStun=0;this.blockHeld=false;this.guarding=false;this.queue=null;
      this.guardHits=0;this.guardAge=0;this.regenAt=0;this.lowGuard=false;this.specialUntil=0;this.pendingStrike=null;
      this.airCount=0;this.airConfirmed=false;this.airKey=null;this.jumpUsed=false;this.launched=false;this.landUntil=0;this.now=0;
      this.held=new Set();this.cooldownUntil=0;this.combo={count:0,damage:0,expires:0};this.lastHitBy=null;this.koState=null;
    }
    clear(){this.ability?.clear();this.held.clear();this.blockHeld=false;this.queue=null;}
    input(action,down,time){
      if(action==='special'||action==='ultimate'){this.ability?.input(action,down);return;}
      if(!['light','heavy','block','powerStrike'].includes(action))return;
      if(action==='block'){this.blockHeld=down;return;}
      if(!down){this.held.delete(action);return;}
      if(this.held.has(action))return;this.held.add(action);
      if((this.attack&&!this.attack.confirmed)||this.attack?.move.phases||this.reaction||time<this.landUntil||this.blockStun>EPS)return;
      this.queue={type:action,expires:time+(this.attack?.confirmed ? .18 : this.config.inputBuffer)};
    }

    get id(){return this.body.character.id;}
    get skin(){const form=this.ability?.transform&&this.ability.config.ultimate.form;return sheets[form]?form:this.id;}
    choose(type){
      const b=this.body;
      if(!b.grounded)return type==='light'?'airLight':type==='heavy'?'airHeavy':null;
      if(b.input.held.has('crouch')&&type!=='powerStrike')return type==='light'?'uppercut':'sweep';
      return type;
    }
    begin(type,time,chain=1){
      const b=this.body;
      if(!this.attack&&b.grounded&&b.input.jump)b.startJump();
      const key=this.choose(type);
      if(!key||(!b.grounded&&(this.airCount>=2||(this.airCount&&!this.airConfirmed))))return;
      if(key==='uppercut'&&this.launched&&chain>1)return;
      const custom=extended.includes(key),base=this.config.attacks[custom?'heavy':key];
      const [damage,start,active,end,reach]=(tuning[this.id]??tuning.luffy)[key],rate=this.ability?.modifiers.attackRate||1;
      const move={...base,damage,reach,rate:1,cooldown:0,phases:null,
        hitStun:({light:.24,heavy:.31,uppercut:.64,airLight:.34})[key]||.28,
        knockback:({light:78,heavy:140,uppercut:62,airLight:72,airHeavy:300,sweep:245,powerStrike:({luffy:450,enel:590,'nick-slayer':420,mitsos:650})[this.id]??450})[key],
        lift:key==='uppercut'?1:0,lunge:custom?0:base.lunge};
      this.startAttack(custom?'heavy':type,key,move,chain);
      Object.assign(this.attack,{age:0,start:start/1000/rate,end:(start+active)/1000/rate,total:(start+active+end)/1000/rate,rate,skin:this.skin});
      if(!b.grounded){this.airCount++;this.airConfirmed=false;this.airKey=key;}
    }
    meleeFrame(a){
      const clock=a.clock,frames=clock.animation.frames;
      const active=frames.map((f,i)=>i).filter(i=>a.move.active.some(entry=>entry.frame===(frames[i].sourceIndex??i)));
      const start=active[0]??0,end=(active.at(-1)??0)+1;
      const [from,to,q]=a.age<a.start?[0,start,a.age/a.start]:a.age<a.end?[start,end,(a.age-a.start)/(a.end-a.start)]:[end,frames.length,(a.age-a.end)/(a.total-a.end)];
      clock.seek(clamp(from+Math.floor(q*(to-from)),0,frames.length-1));
      this.syncAttackPresentation();
      clock.finished=a.age+EPS>=a.total;
    }
    sprite(){
      if(this.koState)return null;
      const r=this.reaction,a=this.attack;
      let key,ms,skin=this.skin;
      if(r?.kind){
        key=r.kind;ms=r.elapsed*1000;
        if(key==='knockdown'){
          if(!this.body.grounded)ms=Math.min(ms,169);
          else if(r.landed!=null)ms=170+(r.elapsed-r.landed)*1000;
        }
      }else if(a&&extended.includes(a.key)){
        key=a.key;skin=a.skin;ms=a.age*1000*(skin===this.id?a.rate:1);
      }else if(this.lowGuard){key='crouchBlock';ms=Math.min(300,this.guardAge*1000);}
      else return null;
      if(!sheets[skin])return null;
      return {skin,image:sheetImage(skin,key),index:frameAt(sheets[skin].moves[key],ms),key};
    }
    prepare(dt,time,arena,opponent){
      const b=this.body;
      this.now=time;this.wasAir=!b.grounded;
      if(!b.grounded){b.input.jump=false;b.jumpRemaining=0;}
      this.lowGuard=false;
      this.invulnerable=Math.max(0,this.invulnerable-dt);
      this.blockStun=Math.max(0,this.blockStun-dt);
      if(this.combo.count&&time>this.combo.expires+EPS)this.combo={count:0,damage:0,expires:0};
      if(!this.combo.count){this.launched=false;this.jumpUsed=false;}
      if(this.guardHits&&time+EPS>=this.regenAt){this.guardHits--;this.regenAt+=.75;}
      if(this.queue&&this.queue.expires<time-EPS)this.queue=null;
      const r=this.reaction;
      if(r){
        r.elapsed+=dt;
        if(r.kind==='knockdown'&&b.grounded&&r.landed==null)r.landed=Math.max(.17,r.elapsed);
        if(r.kind==='knockdown'){
          this.invulnerable=1;
          if(r.landed!=null&&r.elapsed+EPS>=r.landed+.42)this.reaction={...r,elapsed:0,duration:.3,kind:'getUp'};
        }else if(r.elapsed+EPS>=r.duration){
          this.reaction=null;
          this.invulnerable=r.kind==='getUp'?.1:0;
        }
      }
      if(this.attack?.clock.finished){this.cooldownUntil=time;this.attack=null;}
      if(this.attack&&time-this.attack.hitTime>.18+EPS)this.queue=null;
      const a=this.attack;
      if(b.input.jump&&b.grounded&&a?.confirmed&&!this.jumpUsed&&time-a.hitTime<=.18+EPS&&['light','heavy','uppercut'].includes(a.key)){
        this.jumpUsed=true;this.attack=null;b.startJump();b.input.jump=false;
      }
      if(this.ability?.pending)this.ability.attempt(time,arena,opponent);
      if(this.reaction||this.ability?.cast||time<this.landUntil){this.guarding=false;return;}
      if(this.queue&&this.blockStun<=EPS){
        const current=this.attack;
        if(current){
          if(current.confirmed&&current.chain<5&&['light','heavy','airLight'].includes(current.key)&&time-current.hitTime<=.18+EPS){
            this.begin(this.queue.type,time,current.chain+1);
          }
        }else if(time+EPS>=this.cooldownUntil)this.begin(this.queue.type,time);
      }
      this.guarding=!this.attack&&b.grounded&&(this.blockHeld||this.blockStun>EPS);
      this.lowGuard=this.guarding&&b.input.held.has('crouch');
      this.guardAge=this.lowGuard?this.guardAge+dt:0;
      if(this.guarding&&this.animator.current!=='block')this.playBlock(true);
    }

    // Gameplay always follows the original authored attack timeline; the
    // transformed display is phase-mapped independently, even on expiration.
    combatForm(id){
      const f=this.ability?.transform?this.ability.config.ultimate.form:null;
      return f&&this.animator.has(id,f)&&this.body.character.forms[f].animations[id].combat?f:null;
    }
    syncAttackPresentation(){
      const attack=this.attack,clock=attack.clock,a=this.animator;
      if(clock===a)return;
      const form=this.combatForm(attack.key);
      a.play(form?attack.key:attack.move.animation,{form,loop:false});
      const phases=attack.move.phases,presentation=this.ability?.config?.special?.presentation;
      if(form&&phases&&presentation){
        // Phase partition matches authored transformed poses rather than
        // normal-sheet duration ratios. Collision still uses the normal clock.
        const list=presentation[attack.phase],frames=a.animation.frames;
        const q=clamp(1-attack.phaseRemaining/phases[attack.phase],0,.999999),pos=q*list.length;
        const i=list[Math.floor(pos)];a.seek(i,(pos%1)*frames[i].duration);
      }else if(form)a.seekTime(clock.progress*a.duration);
      else a.seek(clock.index,clock.elapsed);
      a.setRate(clock.rate);
      if(clock.finished){a.finished=true;a.elapsed=a.frame.duration;}
    }
    playBlock(restart=false){
      const a=this.animator,form=this.combatForm('block');
      a.play('block',{form,restart,preservePhase:!restart&&a.current==='block',loop:false});
    }
    advanceBlock(dt,impact=false){
      this.playBlock();
      const a=this.animator;
      // Enel's last two base cels lower his arms. Hold the crossed-arm pose.
      const hold=this.id==='enel'&&!a.form?3:a.animation.frames.length-1;
      a.setRate(1);
      if(!impact&&a.index<hold)a.update(dt*1000);
      if((impact&&a.index!==hold)||a.index>hold)a.seek(hold);
    }
    playReaction(){
      const r=this.reaction,a=this.animator,form=this.combatForm('hit'),progress=clamp(r.elapsed/r.duration,0,.999);
      a.play('hit',{form,loop:false});
      if(form){const count=a.animation.frames.length,limit=r.heavy?count:Math.min(count,3);a.seek(Math.min(limit-1,Math.floor(progress*limit)));}
      else a.seek(r.frames[Math.min(r.frames.length-1,Math.floor(progress*r.frames.length))]);
    }
    startAttack(type,key,move,chain=1,ability=null){
      const clock=(move.phases||this.combatForm(key))?new global.Animator(this.body.character):this.animator;
      this.invulnerable=0;this.attack={key,type,move,chain,ability,clock,hitTargets:new Set(),confirmed:false,facing:this.body.facing};
      if(move.phases){this.specialUntil=this.now+(cooldown[this.id]??4);this.attack.phase='preparation';this.attack.phaseRemaining=move.phases.preparation;this.attack.elapsed=0;}
      this.guarding=false;this.queue=null;this.body.crouching=false;this.body.dashRemaining=0;this.body.runDirection=0;
      if(this.body.grounded&&!this.body.input.held.has('left')&&!this.body.input.held.has('right'))this.body.vx=this.attack.facing*move.lunge;
      clock.play(move.animation,{restart:true,loop:false});clock.setRate(move.rate*(this.ability?.modifiers.attackRate??1));this.syncAttackPresentation();
    }

    policy(){
      const m=this.ability?.modifiers, movement=this.body.character.movement.combatSpeed||{light:.9,heavy:.8,airLight:.9,airHeavy:.8,special:.5,block:.4,ultimate:.7};
      const mobile=(key,facing)=>({horizontalOnly:true,skipAnimation:true,speedScale:(movement[key]??.22)*(m?.speed??1),accelerationScale:m?.acceleration??1,facing});
      if(this.now<this.landUntil&&!this.reaction)return {lockInput:true,friction:1900,form:this.ability?.transform?this.ability.config.ultimate.form:null};
      if(this.ability?.cast)return mobile('ultimate',this.ability.cast.facing);
      if(this.reaction)return {lockInput:true,skipAnimation:true,friction:this.config.knockbackFriction,airFriction:300,facing:this.reaction.facing};
      if(this.attack)return mobile(this.attack.key,this.attack.facing);
      if(this.blockStun>EPS)return {lockInput:true,skipAnimation:true,friction:1900,airFriction:850};
      if(this.lowGuard)return {lockInput:true,skipAnimation:true,friction:1900};
      if(this.guarding)return mobile('block');
      return m?{speedScale:m.speed,accelerationScale:m.acceleration,form:this.ability.transform?this.ability.config.ultimate.form:null}:{};
    }
    advanceSpecial(a,dt){
      const clock=a.clock,p=a.move.phases;
          a.elapsed+=dt;
          const frames=clock.animation.frames,active=new Set(a.move.active.map(e=>e.frame)),indices=frames.map((f,i)=>i).filter(i=>active.has(frames[i].sourceIndex??i));
          const first=indices[0],last=indices.at(-1),total=p.preparation+p.active+p.recovery;
          const parts=[['preparation',0,p.preparation,Array.from({length:first},(_,i)=>i)],['active',p.preparation,p.active,indices],['recovery',p.preparation+p.active,p.recovery,Array.from({length:frames.length-last-1},(_,i)=>last+1+i)]];
          const [phase,start,duration,list]=parts.find(([,start,duration])=>a.elapsed<start+duration-EPS)||parts[2];
          a.phase=phase;a.phaseRemaining=Math.max(0,start+duration-a.elapsed);
          const fraction=clamp((a.elapsed-start)/duration,0,.999999),position=fraction*list.length;
          const index=list[Math.floor(position)]??(phase==='preparation'?0:frames.length-1);
          clock.seek(index,(position%1)*frames[index].duration);clock.setRate(1);
          if(a.elapsed+EPS>=total)clock.finished=true;
    }
    animate(dt,time){
      const b=this.body;
      if(this.lowGuard||this.attack?.key==='sweep')b.crouching=true;
      if(this.wasAir&&b.grounded){
        if(!this.reaction){
          this.landUntil=time+({airLight:.10,airHeavy:.15}[this.airKey]??.06);
          if(this.attack?.key.startsWith('air'))this.attack=null;
          this.queue=null;
        }
        this.airCount=0;this.airConfirmed=false;this.airKey=null;
      }
      if(this.pendingStrike){
        this.advanceSpecial(this.pendingStrike,dt);
        if(this.pendingStrike.clock.finished)this.pendingStrike=null;
      }
      if(this.reaction)this.playReaction();
      else if(this.ability?.cast)this.ability.animate(time);
      else if(this.attack){
        const a=this.attack;
        if(a.move.phases){this.advanceSpecial(a,dt);this.syncAttackPresentation();}
        else{a.age+=dt;this.meleeFrame(a);}
      }
      else if(this.guarding||this.blockStun>EPS)this.advanceBlock(dt);
      // The return sequence never adds recovery or interrupts live inputs.
      if(this.ability?.returning){
        if(!this.reaction&&!this.ability.cast&&!this.attack&&!this.guarding&&this.blockStun<=EPS&&this.body.grounded&&this.body.state==='idle')this.ability.animateReturn(time);
        else this.ability.cancelReturn();
      }
    }
    hurtbox(){
      const stance=!this.body.grounded?'air':isLow(this)?'crouch':'standing';
      const box=rect(this.body,this.config.hurtboxes[stance],this.body.facing);
      const a=this.attack;
      if(a?.key==='uppercut'&&a.age<a.start)box.top+=42;
      if(a?.key==='powerStrike'&&a.age>=a.start)box.top+=14;
      return box;
    }
    hurtboxes(){
      const boxes=[this.hurtbox()];
      if(this.id==='luffy'&&['light','powerStrike','uppercut','airLight'].includes(this.attack?.key))boxes.push(...this.hitboxes());
      return boxes;
    }
    hitboxes(a=this.attack){
      if(!a||a.clock.finished)return [];
      if(a.key==='special'){
        if(a.phase!=='active')return [];
        const target=a.ability.targetX,anchor=Number.isFinite(target)?{x:target,y:this.body.world.ground}:a.origin||this.body;
        const frame=a.clock.frame?.sourceIndex??a.clock.index;
        return a.move.active.filter(entry=>entry.frame===frame).flatMap(entry=>entry.boxes.map(box=>rect(anchor,box,Number.isFinite(target)?1:a.facing)));
      }
      if(a.age<a.start||a.age>=a.end)return [];
      const q=(a.age-a.start)/(a.end-a.start);
      const [top,bottom]=({light:[-168,-119],heavy:[-147,-65],airLight:[-152,-50],airHeavy:[-120,28],
        powerStrike:[-193,-63],sweep:[-57,-3],uppercut:[-179-143*q,-48-105*q]})[a.key];
      const extension=Math.min(1,.8+q*.65);
      return [rect(this.body,{x:10,y:top,w:a.move.reach*extension-10,h:bottom-top},a.facing)];
    }
    receive(result){
      const {attacker,attack,blocked,damage,training,time}=result;
      if(!training)this.hp=blocked?Math.max(1,this.hp-damage):Math.max(0,this.hp-damage);
      this.lastHitBy=attacker.index;
      if(this.ability?.cast&&this.hp>0)return; // Activation super armor: damage still applies.
      const sign=attack.facing;
      this.body.dashRemaining=0;this.body.runDirection=0;this.body.jumpRemaining=0;
      if(blocked){
        this.guardHits++;this.regenAt=time+1.5;
        if(this.guardHits>=4){
          this.guardHits=0;this.guarding=false;this.blockStun=0;this.queue=null;
          this.reaction={kind:'guardBreak',duration:1,elapsed:0,heavy:true,frames:[0],facing:this.body.facing};
          this.body.vx=sign*80;return;
        }
        this.blockStun=this.config.blockStun;this.guarding=true;this.body.vx=sign*attack.move.knockback*.38;
        if(!attack.move.phases)attacker.body.vx=-sign*attack.move.knockback*.22;
        // Contact does not restart a held guard. Lock the braced pose on impact.
        this.advanceBlock(0,true);
        return;
      }
      if(this.attack?.key==='special'&&!this.attack.released&&!this.attack.hitTargets.size&&this.attack.phase!=='recovery'){
        this.pendingStrike=this.attack;this.pendingStrike.origin={x:this.body.x,y:this.body.y};
      }
      this.ability?.interrupt(time);this.attack=null;this.queue=null;this.guarding=false;this.blockStun=0;this.invulnerable=0;
      const frames=this.config.reactionFrames[attack.type==='heavy'?'heavy':'light'].map(i=>this.body.character.animations.hit.frames.findIndex((f,j)=>(f.sourceIndex??j)===i));
      this.reaction={elapsed:0,duration:attack.move.hitStun,frames,heavy:attack.type==='heavy',facing:this.body.facing};
      const down=['powerStrike','sweep','airHeavy'].includes(attack.key);
      if(down){this.reaction.kind='knockdown';this.invulnerable=1;}
      this.body.vx=sign*attack.move.knockback;
      let lift=down?235:attack.key==='uppercut'?Math.sqrt(2*this.body.config.gravity*this.body.config.jumpHeight):attack.move.lift;
      if(attack.key==='airLight'&&!this.body.grounded)this.body.vy=Math.min(this.body.vy,-115);
      if(lift>0&&(this.body.grounded||down||attack.key==='uppercut')){this.body.grounded=false;this.body.crouching=false;this.body.vy=-lift;this.body.flightTime=0;this.body.flightDuration=2*lift/this.body.config.gravity;this.body.landingRemaining=0;}
      this.playReaction();
    }
    snapshot(time=0){
      return {...this.body.snapshot(), guardHits:this.guardHits,specialCooldown:Math.max(0,this.specialUntil-time),reactionKind:this.reaction?.kind,hp:this.hp,maxHealth:this.config.maxHealth,combatState:this.stateName,guarding:this.guarding,invulnerable:this.invulnerable>EPS,hitStun:this.reaction?Math.max(0,this.reaction.duration-this.reaction.elapsed):0,blockStun:this.blockStun,combo:{...this.combo},cooldown:Math.max(0,this.cooldownUntil-time),attack:this.attack?.key||null,heavyPhase:this.attack?.phase??null,heavyRemaining:this.attack?.phaseRemaining??0,logicFrame:this.attack?.clock.index??null,chain:this.attack?.chain||0,hitboxes:this.hitboxes(),hurtbox:this.hurtbox(),ability:this.ability?.snapshot(time)??null};
    }
  }
  class CombatArena{
    constructor(characters,options={}){
      this.physics=new global.PhysicsArena(characters,options.world||{});this.world=this.physics.world;this.spawns=options.spawnPositions||[this.world.width*.35,this.world.width*.65];
      this.presentation=options.presentation!==false;this.projectiles=global.ProjectileSystem?new global.ProjectileSystem():null;this.fighters=this.physics.players.map(b=>new Combatant(b));this.training=false;this.unlimitedEnergy=false;this.round=0;this.restart();
    }
    restart({fresh=false}={}){
      this.round=fresh?1:this.round+1;this.projectiles?.reset();this.physics.reset();this.physics.players[0].x=this.spawns[0];this.physics.players[1].x=this.spawns[1];this.physics.face();
      for(const c of this.fighters)c.reset(this.unlimitedEnergy);
      this.time=0;this.accumulator=0;this.hitStop=0;this.matchState=this.presentation?INTRO:FIGHTING;this.stateTime=0;this.preheld=[new Set(),new Set()];this.winner=null;this.koTime=0;this.events=[];this.inputDriver?.reset();
    }
    // Backward-compatible diagnostics; matchState is the authoritative flow state.
    get phase(){return this.matchState===FIGHTING?'fight':this.matchState.toLowerCase();}
    get countdown(){return this.matchState===COUNTDOWN?Math.max(1,Math.ceil(COUNTDOWN_SECONDS-this.stateTime-EPS)):null;}
    get announcement(){return this.matchState===INTRO?'ROUND '+this.round:this.matchState===COUNTDOWN?String(this.countdown):this.matchState===KO?(this.winner===null?'DOUBLE K.O.!':'K.O.!'):this.matchState===FIGHTING&&this.presentation&&this.stateTime<.75?'FIGHT!':'';}
    setTraining(enabled){this.training=!!enabled;if(!this.training)this.unlimitedEnergy=false;this.restart({fresh:true});}
    setUnlimitedEnergy(enabled){this.unlimitedEnergy=this.training&&!!enabled;for(const c of this.fighters)c.ability?.setUnlimited(this.unlimitedEnergy);}
    setInputDriver(driver){this.clearInputs();this.inputDriver=driver;driver?.reset();}
    clearInputs({preservePreheld=false}={}){this.physics.clearInputs();for(const c of this.fighters)c.clear();this.inputDriver?.clear();if(!preservePreheld)for(const held of this.preheld)held.clear();}
    input(index,action,down,source=null){
      if(this.inputDriver?.owns(index)&&source!==this.inputDriver&&!(source==='preview'&&this.training&&['heavy','ultimate'].includes(action)))return;
      if(!this.fighters[index])return;
      // A key pressed during the cinematic must be released before its first legal press.
      if(this.matchState!==FIGHTING){if(this.matchState===INTRO||this.matchState===COUNTDOWN){if(down)this.preheld[index].add(action);else this.preheld[index].delete(action);}return;}
      if(this.preheld[index].has(action)){if(!down)this.preheld[index].delete(action);return;}
      if(Object.hasOwn(ACTIONS,action))this.fighters[index].input(ACTIONS[action],down,this.time);
      else this.physics.input(index,action,down);
    }
    advance(ms){
      this.accumulator+=clamp(Number(ms)||0,0,250)/1000;
      while(this.accumulator+EPS>=STEP){this.accumulator-=STEP;this.step(STEP);}
    }
    step(dt){
      if(this.matchState===INTRO||this.matchState===COUNTDOWN){
        this.stateTime+=dt;
        for(const c of this.fighters)c.animator.update(dt*1000);
        if(this.matchState===INTRO&&this.stateTime+EPS>=INTRO_SECONDS){this.matchState=COUNTDOWN;this.stateTime=0;}
        else if(this.matchState===COUNTDOWN&&this.stateTime+EPS>=COUNTDOWN_SECONDS){this.clearInputs({preservePreheld:true});this.matchState=FIGHTING;this.stateTime=0;}
        return;
      }
      if(this.matchState===KO||this.matchState===RESULTS){
        if(this.matchState===RESULTS)return;
        this.stateTime+=dt;this.koTime=this.stateTime;
        this.physics.step(dt,this.fighters.map(c=>({lockInput:true,skipAnimation:true,friction:c.config.knockbackFriction,airFriction:400})));
        for(const c of this.fighters)c.animator.update(dt*1000);
        if(this.stateTime+EPS>=KO_SECONDS){this.matchState=RESULTS;this.stateTime=0;this.koTime=KO_SECONDS;}
        return;
      }
      this.stateTime+=dt;
      if(this.hitStop>EPS){this.hitStop=Math.max(0,this.hitStop-dt);return;}
      this.inputDriver?.step(this.time);
      this.time+=dt;this.physics.time=this.time;
      for(const c of this.fighters)c.ability?.tick(dt,this.time,this);
      for(const c of this.fighters)c.prepare(dt,this.time,this,this.fighters[1-c.index]);
      this.physics.step(dt,this.fighters.map(c=>c.policy()));
      for(const c of this.fighters)c.animate(dt,this.time);
      for(const c of this.fighters)c.ability?.trackSpecial(this,this.fighters[1-c.index]);
      const results=[];
      // Same resolution for melee, targeted specials and independent projectiles.
      const collect=({attacker,defender,attack,hurt,box,projectile=null,sourceX=attacker.body.x})=>{
        const inFront=projectile?defender.body.facing===-attack.facing:(sourceX-defender.body.x)*defender.body.facing>=-EPS;
        if(attack.hitTargets.has(defender.index)||defender.invulnerable>EPS||height(attack.key)==='high'&&isLow(defender))return;
        const blocked=inFront&&canBlock(defender,attack.key);
        const continued=!blocked&&attacker.combo.expires>=this.time&&attacker.combo.count>0&&!!defender.reaction&&defender.lastHitBy===attacker.index;
        if(continued&&(attacker.combo.count>=5||attack.key==='uppercut'&&attacker.launched))return;
        const count=blocked?0:continued?attacker.combo.count+1:1;
        const scale=blocked?defender.config.blockFactor:Math.max(attacker.config.comboMinScale,1-(count-1)*attacker.config.comboScaleStep);
        const damage=Math.max(1,Math.round(attack.move.damage*scale*(projectile?.damageMultiplier??attacker.ability?.modifiers.damage??1)*(defender.ability?.modifiers.defense??1)));
        results.push({attacker,defender,attack,blocked,count,damage,training:this.training,unlimitedEnergy:this.unlimitedEnergy,time:this.time,continued,projectile,
          x:(Math.max(box.left,hurt.left)+Math.min(box.right,hurt.right))/2,y:(Math.max(box.top,hurt.top)+Math.min(box.bottom,hurt.bottom))/2});
      };
      // Collect contacts before applying either, allowing simultaneous trades.
      for(const attacker of this.fighters){
        const defender=this.fighters[1-attacker.index];
        for(const attack of [attacker.attack,attacker.pendingStrike]){
          if(!attack||attack.hitTargets.has(defender.index)||defender.invulnerable>EPS||defender.hp<=0)continue;
          for(const hurt of defender.hurtboxes()){
            const box=attacker.hitboxes(attack).find(b=>overlap(hurt,b));
            if(box){collect({attacker,defender,attack,hurt,box});break;}
          }
        }
      }
      for(const contact of this.projectiles?.advance(dt,this)||[])collect(contact);
      for(const result of results){
        const {attacker,defender,attack,blocked,count,damage,continued,x,y}=result;
        attack.hitTargets.add(defender.index);attack.confirmed=!blocked;attack.hitTime=this.time;
        if(!continued){attacker.jumpUsed=false;attacker.launched=false;}
        if(!blocked&&attack.key==='uppercut')attacker.launched=true;
        if(attack.key.startsWith('air'))attacker.airConfirmed=!blocked;
        attacker.combo=blocked?{count:0,damage:0,expires:0}:{count,damage:(continued?attacker.combo.damage:0)+damage,expires:this.time+Math.max(.75,attacker.config.comboWindow)};
        const previousHP=defender.hp,wasFull=attacker.ability?.energy>=attacker.ability?.config?.energy.max;
        const awakened=result.projectile?result.projectile.gaugeEligible===false:!!attacker.ability?.transform;
        defender.receive(result);if(result.projectile?.gaugeEligible!==false)attacker.ability?.reward(result,true);defender.ability?.reward(result,false);
        this.hitStop=Math.max(this.hitStop,attack.move.hitStop*(blocked?.55:1));
        this.events.push({kind:blocked?'block':'hit',x,y,damage,actualDamage:previousHP-defender.hp,attackKey:attack.key,character:attacker.body.character.id,awakened,gaugeReady:!wasFull&&attacker.ability?.energy>=attacker.ability?.config?.energy.max,attacker:attacker.index,defender:defender.index,direction:attack.facing,heavy:attack.type==='heavy',shake:attack.move.shake*(blocked?.5:1),combo:count,effect:attack.ability?.effect??null});
      }
      if(this.fighters.some(c=>c.hp<=0))this.endRound();
    }
    endRound(){
      if(this.matchState!==FIGHTING||this.training)return;
      const alive=this.fighters.filter(c=>c.hp>0);
      this.winner=alive.length===1?alive[0].index:null;this.projectiles?.reset();this.matchState=KO;this.stateTime=0;this.koTime=0;this.hitStop=0;this.clearInputs();
      for(const c of this.fighters){
        c.koState=c.index===this.winner?'victory':'defeat';
        const form=c.ability?.transform?c.ability.cinematicForm(c.koState):null;
        c.pendingStrike=null;c.ability?.finish();c.attack=null;c.reaction=null;c.guarding=false;c.invulnerable=0;
        c.animator.play(form?c.koState:c.koState==='victory'?'victory':c.animator.has('defeat')?'defeat':'hit',{form,restart:true,loop:false});c.animator.setRate(1);
      }
      this.events.push({kind:'ko',winner:this.winner});
    }
    drainEvents(){const out=this.events;this.events=[];return out;}
    snapshot(){return {phase:this.phase,matchState:this.matchState,stateTime:this.stateTime,countdown:this.countdown,announcement:this.announcement,winner:this.winner,round:this.round,training:this.training,unlimitedEnergy:this.unlimitedEnergy,time:this.time,hitStop:this.hitStop,koTime:this.koTime,players:this.fighters.map(c=>c.snapshot(this.time)),...(this.projectiles?{projectiles:this.projectiles.snapshot()}:{})};}
  }
  global.combatBaseDamage=(id,key)=>tuning[id]?.[key]?.[0]??0;
  global.MATCH_STATES=MATCH_STATES;global.DEFAULT_MAX_HEALTH=DEFAULT_MAX_HEALTH;global.CombatArena=CombatArena;global.Combatant=Combatant;global.CombatGeometry={rect,overlap};
})(window);
