(function(global){
  "use strict";
  const EPS=1e-8,clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const neutral=Object.freeze({speed:1,acceleration:1,attackRate:1,damage:1,defense:1});
  const sourceFrame=(character,animation,index)=>character.animations[animation]?.frames.findIndex((f,i)=>(f.sourceIndex??i)===index)??-1;
  function verify(character){
    const c=character.abilities;if(!c)return null;
    const valid=(x,min=0)=>Number.isFinite(x)&&x>=min;
    if(!c.energy||c.energy.max!==100||!valid(c.energy.initial)||c.energy.initial>100||!['light','heavy','airLight','airHeavy','special'].every(k=>valid(c.energy.rewards?.[k])))throw new Error('Invalid energy config: '+character.id);
    for(const slot of ['special','ultimate']){
      const a=c[slot];if(!a||!a.name||!a.effect||(slot==='ultimate'&&a.cost!==100))throw new Error('Invalid ability config: '+character.id+' '+slot);
    }
    // 'special' is the legacy sprite/attack ID for the new Heavy.
    const s=c.special,m=s.move,u=c.ultimate;
    if(!m||!['damage','rate','hitStun','knockback','lift','hitStop','shake','lunge','cooldown'].every(k=>valid(m[k]))||m.rate<=0||!['preparation','active','recovery'].every(k=>valid(m.phases?.[k],.01))||!Array.isArray(m.active)||!m.active.length||!Array.isArray(m.chains)||!Array.isArray(m.cancelFrames))throw new Error('Invalid special move: '+character.id);
    for(const a of m.active)if(sourceFrame(character,m.animation,a.frame)<0||(!s.projectile&&!a.boxes?.length)||!Array.isArray(a.boxes)||a.boxes.some(b=>![b.x,b.y,b.w,b.h].every(Number.isFinite)||b.w<=0||b.h<=0))throw new Error('Missing/invalid special frame: '+character.id+' #'+a.frame);
    const frames=character.animations[m.animation].frames,indices=m.active.map(a=>sourceFrame(character,m.animation,a.frame));
    if(Math.min(...indices)<1||Math.max(...indices)>=frames.length-1)throw new Error('Heavy needs authored preparation and recovery frames: '+character.id);
    if(s.projectile&&(!['speed','range','width','height'].every(k=>valid(s.projectile[k],1))||!['offsetX','offsetY'].every(k=>Number.isFinite(s.projectile[k]))||s.projectile.spawnFrame!==Math.min(...indices)||s.targeting))throw new Error('Invalid projectile: '+character.id);
    if(s.targeting&&(!['minRange','maxRange','width'].every(k=>valid(s.targeting[k],1))||s.targeting.maxRange<s.targeting.minRange||!valid(s.targeting.lockAt,0)||s.targeting.lockAt>=m.phases.preparation))throw new Error('Invalid targeting: '+character.id);
    if(!valid(u.activation,.05)||!valid(u.duration,.05)||!u.pose?.frames?.length||u.pose.frames.some(i=>sourceFrame(character,u.pose.animation,i)<0)||!Object.keys(neutral).every(k=>valid(u.modifiers?.[k],.05)))throw new Error('Invalid ultimate/pose: '+character.id);
    return c;
  }
  class AbilityController{
    constructor(owner){this.owner=owner;this.config=verify(owner.body.character);this.reset(false);}
    reset(unlimited=false){
      this.unlimited=!!unlimited;this.energy=this.config?(this.unlimited?this.config.energy.max:this.config.energy.initial):0;
      this.held=new Set();this.pending=null;this.cast=null;this.transform=null;this.returning=null;this.feedback=null;
    }
    clear(){this.held.clear();this.pending=null;}
    setUnlimited(enabled){if(!this.config)return;this.unlimited=!!enabled;this.energy=this.cast||this.transform?0:this.unlimited?this.config.energy.max:this.config.energy.initial;}
    gain(amount){if(this.config&&!this.cast&&!this.transform)this.energy=this.unlimited?this.config.energy.max:clamp(this.energy+amount,0,this.config.energy.max);}
    input(slot,down){if(!this.config||!['special','ultimate'].includes(slot))return;if(!down){this.held.delete(slot);return;}if(this.held.has(slot))return;this.held.add(slot);if(!this.pending)this.pending=slot;}
    get modifiers(){return this.transform?this.config.ultimate.modifiers:neutral;}
    // Cinematic overrides are authored art only; gameplay clocks remain unchanged.
    cinematicForm(id){
      const f=this.config?.ultimate.form,a=this.owner.animator;
      return f&&a.has(id,f)&&a.character.forms[f].animations[id].cinematic?f:null;
    }
    cancelReturn(){this.returning=null;}
    animateReturn(time){
      const r=this.returning;if(!r)return;
      const a=this.owner.animator;
      a.play('return',{form:r.form,loop:false});a.setRate(1);a.seekTime((time-r.start)*1000);
    }
    deny(slot,reason,time){this.feedback={slot,reason,until:time+1.25};return false;}
    tick(dt,time,arena){
      if(!this.config)return;
      
      if(this.feedback&&time>=this.feedback.until)this.feedback=null;
      if(this.returning&&time+EPS>=this.returning.until)this.cancelReturn();
      if(this.transform&&time+EPS>=this.transform.until){
        arena.events.push({kind:'transformEnd',player:this.owner.index,effect:this.config.ultimate.effect,name:this.config.ultimate.name});
        this.transform=null;this.energy=this.unlimited?this.config.energy.max:0;
        const form=this.cinematicForm('return');
        if(form){
          const duration=this.owner.body.character.forms[form].animations.return.frames.reduce((t,f)=>t+f.duration,0)/1000;
          this.returning={form,start:time,until:time+duration};
        }
      }
      if(this.cast&&time+EPS>=this.cast.until){
        this.cast=null;const u=this.config.ultimate;
        this.transform={name:u.name,effect:u.effect,until:time+u.duration,duration:u.duration};
        arena.events.push({kind:'transformStart',player:this.owner.index,effect:u.effect,name:u.name,shake:4});
      }
    }
    targetPosition(arena,opponent,facing,origin=null){
      const cfg=this.config.special.targeting,b=origin||this.owner.body;
      const d=clamp((opponent.body.x-b.x)*facing,cfg.minRange,cfg.maxRange);
      // Keep the entire indicator within the existing movement boundaries.
      return clamp(b.x+facing*d,arena.world.minX+cfg.width/2,arena.world.maxX-cfg.width/2);
    }
    trackSpecial(arena,opponent){
      const attack=this.owner.pendingStrike||this.owner.attack,cfg=this.config?.special?.targeting,a=attack?.ability;
      if(attack?.key!=='special'||!cfg||!a||a.targetLocked)return;
      // Called after the fixed-step movement and animation clocks. At the lock
      // tick sample the actual opponent position once; never follow thereafter.
      a.targetX=this.targetPosition(arena,opponent,attack.facing,attack.origin);
      if(attack.elapsed+EPS>=cfg.lockAt){a.targetLocked=true;a.lockedAt=cfg.lockAt;}
    }
    attempt(time,arena,opponent){
      if(!this.config||!this.pending)return false;
      const slot=this.pending;this.pending=null;const o=this.owner,b=o.body,a=this.config[slot];
      if((slot==='special'&&time+EPS<o.specialUntil)||time<o.landUntil||this.cast||o.attack||o.reaction||o.blockStun>EPS||o.blockHeld||(slot==='special'&&(!b.grounded||b.input.jump))||time+EPS<o.cooldownUntil)return this.deny(slot,'busy',time);
      if(slot==='ultimate'&&this.transform)return this.deny(slot,'transformed',time);
      if(slot==='ultimate'&&this.energy+EPS<a.cost)return this.deny(slot,'energy',time);
      this.cancelReturn();if(slot==='ultimate')this.energy=0;this.feedback=null;
      o.queue=null;o.guarding=false;b.crouching=false;b.dashRemaining=0;b.runDirection=0;b.jumpRemaining=0;
      const facing=b.facing;
      if(slot==='special'){
        let targetX=null;
        if(a.targeting)targetX=this.targetPosition(arena,opponent,facing);
        o.startAttack('heavy','special',a.move,1,{name:a.name,effect:a.effect,targetX,targetWidth:a.targeting?.width??0,...(a.targeting?{targetLocked:false,lockedAt:null}:{})});
      }else{
        this.cast={start:time,until:time+a.activation,facing};
        b.vx=0;this.animate(time);
      }
      arena.events.push({kind:'ability',player:o.index,slot,name:a.name,effect:a.effect,x:b.x,y:b.y,shake:slot==='ultimate'?6:2});
      // A presentation-only notification at the accepted fixed simulation tick.
      // No audio operation can modify or delay the ability state.
      if(slot==='ultimate')arena.onUltimateAccepted?.({character:b.character.id,player:o.index,time});
      return true;
    }
    animate(time){
      if(!this.cast)return;
      const pose=this.config.ultimate.pose,o=this.owner;
      const q=clamp((time-this.cast.start)/(this.cast.until-this.cast.start),0,.999);
      const form=this.cinematicForm('activation');
      if(form){
        o.animator.play('activation',{form,loop:false});o.animator.setRate(1);o.animator.seekTime(q*o.animator.duration);return;
      }
      o.animator.play(pose.animation,{loop:false});o.animator.seek(sourceFrame(o.body.character,pose.animation,pose.frames[Math.floor(q*pose.frames.length)]));
    }
    interrupt(time){this.cancelReturn();if(this.cast){this.cast=null;if(this.unlimited)this.energy=this.config.energy.max;this.deny('ultimate','interrupted',time);}}
    finish(){this.cast=null;this.transform=null;this.cancelReturn();this.clear();}
    reward(result,attacker){
      if(!this.config)return;
      const e=this.config.energy;
      if(attacker&&!result.blocked)this.gain(e.rewards[result.attack.key]??e.rewards.heavy);
    }
    snapshot(time){
      if(!this.config)return null;
      const o=this.owner;
      const states=['special','ultimate'].map(slot=>{
        const a=this.config[slot];
        const ready=time>=o.landUntil&&(slot!=='special'||time+EPS>=o.specialUntil)&&(slot==='special'||this.energy+EPS>=a.cost)&&!(slot==='ultimate'&&this.transform)&&!this.cast&&!o.attack&&!o.reaction&&!o.blockHeld&&o.blockStun<=EPS&&(slot==='ultimate'||(o.body.grounded&&!o.body.input.jump))&&time+EPS>=o.cooldownUntil&&!o.koState;
        return [slot,{name:a.name,ready,remaining:slot==='special'?Math.max(0,o.specialUntil-time):0}];
      });
      return {energy:this.energy,maxEnergy:this.config.energy.max,unlimited:this.unlimited,...Object.fromEntries(states),targeting:Number.isFinite(o.attack?.ability?.targetX)?{x:o.attack.ability.targetX,width:o.attack.ability.targetWidth,locked:o.attack.ability.targetLocked,lockedAt:o.attack.ability.lockedAt,elapsed:o.attack.elapsed}:null,heavyPhase:o.attack?.phase??null,heavyRemaining:o.attack?.phaseRemaining??0,state:this.cast?'activating':o.attack?.key==='special'?'special':this.transform?'transformed':this.returning?'returning':'normal',returning:this.returning?{remaining:Math.max(0,this.returning.until-time)}:null,transform:this.transform?{...this.transform,remaining:Math.max(0,this.transform.until-time)}:null,cast:this.cast?Math.max(0,this.cast.until-time):0,feedback:this.feedback?.reason??null};
    }
  }
  global.AbilityController=AbilityController;
})(window);
