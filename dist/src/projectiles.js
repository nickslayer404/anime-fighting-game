(function(g){
  "use strict";
  // A projectile owns its launch state, not the live player's attack or renderer.
  // Fixed-step swept contacts; all actual damage/guard/KO goes through CombatArena.
  class ProjectileSystem{
    constructor(){this.reset();}
    reset(){this.items=[];}
    box(p,previous=p.x){return {left:Math.min(previous,p.x)-p.width/2,right:Math.max(previous,p.x)+p.width/2,top:p.y-p.height/2,bottom:p.y+p.height/2};}
    release(arena){
      for(const fighter of arena.fighters){
        for(const attack of [fighter.attack,fighter.pendingStrike]){
        const cfg=fighter.ability?.config?.special?.projectile;
        if(!cfg||attack?.key!=='special'||attack.phase!=='active'||attack.released||attack.clock.index<cfg.spawnFrame)continue;
        attack.released=true;
        const direction=attack.facing,x=(attack.origin||fighter.body).x+direction*cfg.offsetX,y=(attack.origin||fighter.body).y+cfg.offsetY;
        const projectile={owner:fighter.index,attack,effect:attack.ability.effect,direction,x,y,width:cfg.width,height:cfg.height,speed:cfg.speed,range:cfg.range,distance:0,age:0,
          damageMultiplier:fighter.ability.modifiers.damage,gaugeEligible:!fighter.ability.transform};
        this.items.push(projectile);
        arena.events.push({kind:'projectileRelease',player:fighter.index,x,y,direction,effect:attack.ability.effect});
        }
      }
    }
    advance(dt,arena){
      this.release(arena);
      const contacts=[];
      for(const p of this.items){
        const previous=p.x,delta=Math.min(p.range-p.distance,p.speed*dt);
        p.x+=delta*p.direction;p.distance+=delta;p.age+=dt;
        const defender=arena.fighters[1-p.owner],attacker=arena.fighters[p.owner],box=this.box(p,previous);
        const hurt=defender.hurtboxes().find(h=>g.PhysicsGeometry.overlap(h,box));
        if(defender.hp>0&&defender.invulnerable<=1e-8&&hurt){
          p.done=true;contacts.push({attacker,defender,attack:p.attack,hurt,box,projectile:p,sourceX:previous});
          arena.events.push({kind:'projectileImpact',player:p.owner,x:p.x,y:p.y,direction:p.direction,effect:p.attack.ability.effect});
        }else if(p.distance+1e-8>=p.range||p.x<arena.world.minX-p.width/2||p.x>arena.world.maxX+p.width/2)p.done=true;
      }
      this.items=this.items.filter(p=>!p.done);
      return contacts;
    }
    snapshot(){return this.items.map(p=>({owner:p.owner,x:p.x,y:p.y,direction:p.direction,age:p.age,distance:p.distance,range:p.range,width:p.width,height:p.height}));}
  }
  g.ProjectileSystem=ProjectileSystem;
})(window);
