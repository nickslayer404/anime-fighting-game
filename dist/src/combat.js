(function(global){
  "use strict";
  const {STEP,overlap}=global.PhysicsGeometry,EPS=1e-8;
  const DEFAULT_MAX_HEALTH=5000, MATCH_STATES=Object.freeze({INTRO:'INTRO',COUNTDOWN:'COUNTDOWN',FIGHTING:'FIGHTING',KO:'KO',RESULTS:'RESULTS'});
  const {INTRO,COUNTDOWN,FIGHTING,KO,RESULTS}=MATCH_STATES;
  // Public control names map to the existing authored combat/animation IDs.
  const ACTIONS=Object.freeze({punch:'light',kick:'heavy',heavy:'special',ultimate:'ultimate',block:'block'});
  const INTRO_SECONDS=2, COUNTDOWN_SECONDS=5, KO_SECONDS=2;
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
    return c;
  }
  class Combatant {
    constructor(body){this.body=body;this.index=body.index;this.config=verify(body.character);this.ability=global.AbilityController&&body.character.abilities?new global.AbilityController(this):null;this.reset();}
    get animator(){return this.body.animator;}
    get hpRatio(){return this.hp/this.config.maxHealth;}
    get stateName(){return this.koState||(this.reaction?'hit':this.ability?.cast?'ultimateCast':this.blockStun>EPS?'blockstun':this.attack?this.attack.key:this.guarding?'block':this.body.state);}
    reset(unlimited=false){
      this.ability?.reset(unlimited);this.hp=this.config.maxHealth;this.attack=null;this.reaction=null;this.invulnerable=0;this.blockStun=0;this.blockHeld=false;this.guarding=false;this.queue=null;
      this.held=new Set();this.cooldownUntil=0;this.combo={count:0,damage:0,expires:0};this.lastHitBy=null;this.koState=null;
    }
    clear(){this.ability?.clear();this.held.clear();this.blockHeld=false;this.queue=null;}
    input(action,down,time){
      if(action==='special'||action==='ultimate'){this.ability?.input(action,down);return;}
      if(!['light','heavy','block'].includes(action))return;
      if(action==='block'){this.blockHeld=down;return;}
      if(!down){this.held.delete(action);return;}
      if(this.held.has(action))return;this.held.add(action);
      if(this.attack?.move.phases)return;
      this.queue={type:action,expires:time+this.config.inputBuffer};
    }
    choose(type){return this.body.grounded?type:type==='light'?'airLight':'airHeavy';}
    begin(type,time,chain=1){
      if(!this.attack&&this.body.grounded&&this.body.input.jump)this.body.startJump();
      const key=this.choose(type),move=this.config.attacks[key];
      this.startAttack(type,key,move,chain);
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
      a.play('block',{form,restart,preservePhase:!restart&&a.current==='block',loop:!this.config.holdGuard});
    }
    playReaction(){
      const r=this.reaction,a=this.animator,form=this.combatForm('hit'),progress=clamp(r.elapsed/r.duration,0,.999);
      a.play('hit',{form,loop:false});
      if(form){const count=a.animation.frames.length,limit=r.heavy?count:Math.min(count,3);a.seek(Math.min(limit-1,Math.floor(progress*limit)));}
      else a.seek(r.frames[Math.min(r.frames.length-1,Math.floor(progress*r.frames.length))]);
    }
    startAttack(type,key,move,chain=1,ability=null){
      const clock=(move.phases||this.combatForm(key))?new global.Animator(this.body.character):this.animator;
      this.attack={key,type,move,chain,ability,clock,hitTargets:new Set(),confirmed:false,facing:this.body.facing};
      if(move.phases){this.attack.phase='preparation';this.attack.phaseRemaining=move.phases.preparation;this.attack.elapsed=0;}
      this.guarding=false;this.queue=null;this.body.crouching=false;this.body.dashRemaining=0;this.body.runDirection=0;
      if(this.body.grounded&&!this.body.input.held.has('left')&&!this.body.input.held.has('right'))this.body.vx=this.attack.facing*move.lunge;
      clock.play(move.animation,{restart:true,loop:false});clock.setRate(move.rate*(this.ability?.modifiers.attackRate??1));this.syncAttackPresentation();
    }
    prepare(dt,time,arena,opponent){
      this.invulnerable=Math.max(0,this.invulnerable-dt);this.blockStun=Math.max(0,this.blockStun-dt);
      if(this.combo.count&&time>this.combo.expires+EPS)this.combo={count:0,damage:0,expires:0};
      if(this.queue&&this.queue.expires<time-EPS)this.queue=null;
      if(this.reaction){
        this.reaction.elapsed+=dt;
        if(this.reaction.elapsed+EPS>=this.reaction.duration){this.reaction=null;this.invulnerable=this.config.recoveryInvulnerability;}
      }
      if(this.attack&&this.attack.clock.finished){
        this.cooldownUntil=Math.max(this.cooldownUntil,time+this.attack.move.cooldown);
        this.attack=null;
      }
      if(this.ability?.pending)this.ability.attempt(time,arena,opponent);
      if(this.reaction||this.ability?.cast){this.guarding=false;return;}
      if(this.queue&&this.blockStun<=EPS){
        if(this.attack){
          const a=this.attack,frame=a.clock.frame?.sourceIndex??a.clock.index;
          if(!a.move.phases&&a.confirmed&&a.chain<this.config.maxChain&&a.move.chains.includes(this.queue.type)&&frame>=a.move.cancelFrames[0]&&frame<=a.move.cancelFrames[1]){
            this.begin(this.queue.type,time,a.chain+1);
          }
        }else if(time+EPS>=this.cooldownUntil)this.begin(this.queue.type,time);
      }
      this.guarding=!this.attack&&this.body.grounded&&(this.blockHeld||this.blockStun>EPS);
      if(this.guarding&&(this.animator.current!=='block'||this.animator.form!==this.combatForm('block')))this.playBlock(this.animator.current!=='block');
    }
    policy(){
      const m=this.ability?.modifiers, movement=this.body.character.movement.combatSpeed||{light:.9,heavy:.8,airLight:.9,airHeavy:.8,special:.5,block:.4,ultimate:.7};
      const mobile=(key,facing)=>({horizontalOnly:true,skipAnimation:true,speedScale:movement[key]*(m?.speed??1),accelerationScale:m?.acceleration??1,facing});
      if(this.ability?.cast)return mobile('ultimate',this.ability.cast.facing);
      if(this.reaction)return {lockInput:true,skipAnimation:true,friction:this.config.knockbackFriction,airFriction:300,facing:this.reaction.facing};
      if(this.attack)return mobile(this.attack.key,this.attack.facing);
      if(this.blockStun>EPS)return {lockInput:true,skipAnimation:true,friction:1900,airFriction:850};
      if(this.guarding)return mobile('block');
      return m?{speedScale:m.speed,accelerationScale:m.acceleration,form:this.ability.transform?this.ability.config.ultimate.form:null}:{};
    }
    animate(dt,time){
      if(this.reaction){
        this.playReaction();
      }else if(this.ability?.cast){this.ability.animate(time);}
      else if(this.attack){
        const a=this.attack,clock=a.clock,p=a.move.phases;
        if(p){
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
        }else{clock.setRate(a.move.rate*(this.ability?.modifiers.attackRate??1));clock.update(dt*1000);}
        this.syncAttackPresentation();
      }
      else if(this.guarding||this.blockStun>EPS){this.playBlock();this.animator.setRate(1);this.animator.update(dt*1000);}
      // The return sequence never adds recovery or interrupts live inputs.
      if(this.ability?.returning){
        if(!this.reaction&&!this.ability.cast&&!this.attack&&!this.guarding&&this.blockStun<=EPS&&this.body.grounded&&this.body.state==='idle')this.ability.animateReturn(time);
        else this.ability.cancelReturn();
      }
    }
    hurtbox(){
      const stance=!this.body.grounded?'air':this.body.crouching?'crouch':'standing';
      return rect(this.body,this.config.hurtboxes[stance],this.body.facing);
    }
    hitboxes(){
      if(!this.attack||this.attack.clock.finished||(this.attack.move.phases&&this.attack.phase!=='active'))return [];
      const clock=this.attack.clock,frame=clock.frame?.sourceIndex??clock.index;
      const target=this.attack.ability?.targetX;
      const anchor=Number.isFinite(target)?{x:target,y:this.body.world.ground}:this.body;
      return this.attack.move.active.filter(entry=>entry.frame===frame).flatMap(entry=>entry.boxes.map(box=>rect(anchor,box,Number.isFinite(target)?1:this.attack.facing)));
    }
    receive(result){
      const {attacker,attack,blocked,damage,training,time}=result;
      if(!training)this.hp=blocked?Math.max(1,this.hp-damage):Math.max(0,this.hp-damage);
      this.lastHitBy=attacker.index;
      if(this.ability?.cast&&this.hp>0)return; // Activation super armor: damage still applies.
      const sign=attack.facing;
      this.body.dashRemaining=0;this.body.runDirection=0;this.body.jumpRemaining=0;
      if(blocked){
        this.blockStun=this.config.blockStun;this.guarding=true;this.body.vx=sign*attack.move.knockback*.28;
        this.playBlock(true);return;
      }
      this.ability?.interrupt(time);this.attack=null;this.queue=null;this.guarding=false;this.blockStun=0;this.invulnerable=0;
      const frames=this.config.reactionFrames[attack.type==='heavy'?'heavy':'light'].map(i=>this.body.character.animations.hit.frames.findIndex((f,j)=>(f.sourceIndex??j)===i));
      this.reaction={elapsed:0,duration:attack.move.hitStun,frames,heavy:attack.type==='heavy',facing:this.body.facing};
      this.body.vx=sign*attack.move.knockback;
      if(attack.move.lift>0&&this.body.grounded){this.body.grounded=false;this.body.crouching=false;this.body.vy=-attack.move.lift;this.body.flightTime=0;this.body.flightDuration=2*attack.move.lift/this.body.config.gravity;this.body.landingRemaining=0;}
      this.playReaction();
    }
    snapshot(time=0){
      return {...this.body.snapshot(), hp:this.hp,maxHealth:this.config.maxHealth,combatState:this.stateName,guarding:this.guarding,invulnerable:this.invulnerable>EPS,hitStun:this.reaction?Math.max(0,this.reaction.duration-this.reaction.elapsed):0,blockStun:this.blockStun,combo:{...this.combo},cooldown:Math.max(0,this.cooldownUntil-time),attack:this.attack?.key||null,heavyPhase:this.attack?.phase??null,heavyRemaining:this.attack?.phaseRemaining??0,logicFrame:this.attack?.clock.index??null,chain:this.attack?.chain||0,hitboxes:this.hitboxes(),hurtbox:this.hurtbox(),ability:this.ability?.snapshot(time)??null};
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
        const blocked=defender.guarding&&defender.body.grounded&&inFront;
        const continued=!blocked&&attacker.combo.expires>=this.time&&attacker.combo.count>0&&!!defender.reaction&&defender.lastHitBy===attacker.index;
        // Nick's faster recovery must not allow wall-pinned endless hitstun.
        // After the configured 3-hit chain, require the normal recovery window.
        if(continued&&attacker.config.boundedCombo&&attacker.combo.count>=attacker.config.maxChain)return;
        const count=blocked?0:continued?attacker.combo.count+1:1;
        const scale=blocked?defender.config.blockFactor:Math.max(attacker.config.comboMinScale,1-(count-1)*attacker.config.comboScaleStep);
        const damage=Math.max(1,Math.round(attack.move.damage*scale*(projectile?.damageMultiplier??attacker.ability?.modifiers.damage??1)*(defender.ability?.modifiers.defense??1)));
        results.push({attacker,defender,attack,blocked,count,damage,training:this.training,unlimitedEnergy:this.unlimitedEnergy,time:this.time,continued,projectile,
          x:(Math.max(box.left,hurt.left)+Math.min(box.right,hurt.right))/2,y:(Math.max(box.top,hurt.top)+Math.min(box.bottom,hurt.bottom))/2});
      };
      // Collect contacts before applying either, allowing simultaneous trades.
      for(const attacker of this.fighters){
        const defender=this.fighters[1-attacker.index],attack=attacker.attack;
        if(!attack||attack.hitTargets.has(defender.index)||defender.invulnerable>EPS||defender.hp<=0)continue;
        const hurt=defender.hurtbox(),box=attacker.hitboxes().find(b=>overlap(hurt,b));
        if(box)collect({attacker,defender,attack,hurt,box});
      }
      for(const contact of this.projectiles?.advance(dt,this)||[])collect(contact);
      for(const result of results){
        const {attacker,defender,attack,blocked,count,damage,continued,x,y}=result;
        attack.hitTargets.add(defender.index);attack.confirmed=!blocked;
        attacker.combo=blocked?{count:0,damage:0,expires:0}:{count,damage:(continued?attacker.combo.damage:0)+damage,expires:this.time+attacker.config.comboWindow};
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
        c.ability?.finish();c.attack=null;c.reaction=null;c.guarding=false;c.invulnerable=0;
        c.animator.play(form?c.koState:c.koState==='victory'?'victory':c.animator.has('defeat')?'defeat':'hit',{form,restart:true,loop:false});c.animator.setRate(1);
      }
      this.events.push({kind:'ko',winner:this.winner});
    }
    drainEvents(){const out=this.events;this.events=[];return out;}
    snapshot(){return {phase:this.phase,matchState:this.matchState,stateTime:this.stateTime,countdown:this.countdown,announcement:this.announcement,winner:this.winner,round:this.round,training:this.training,unlimitedEnergy:this.unlimitedEnergy,time:this.time,hitStop:this.hitStop,koTime:this.koTime,players:this.fighters.map(c=>c.snapshot(this.time)),...(this.projectiles?{projectiles:this.projectiles.snapshot()}:{})};}
  }
  global.MATCH_STATES=MATCH_STATES;global.DEFAULT_MAX_HEALTH=DEFAULT_MAX_HEALTH;global.CombatArena=CombatArena;global.Combatant=Combatant;global.CombatGeometry={rect,overlap};
})(window);
