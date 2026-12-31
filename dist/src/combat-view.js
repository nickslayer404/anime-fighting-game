(function(global){
  "use strict";
  class CombatView{
    constructor(ctx,width,height){this.ctx=ctx;this.width=width;this.height=height;this.physicsView=new global.PhysicsView(ctx,width,height);this.abilityView=new global.AbilityView(ctx,width,height);this.reset();}
    reset(){this.stage?.reset();this.particles=[];this.impacts=[];this.indicators=[];this.shake=0;this.seed=51307;this.age=0;this.abilityView.reset();}
    random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
    spawn(event){
      this.abilityView.event(event);
      if(event.kind!=='hit'&&event.kind!=='block'){if(event.kind==='ko')this.shake=Math.max(this.shake,5);if(event.shake)this.shake=Math.max(this.shake,event.shake);return;}
      const blocked=event.kind==='block',colors=blocked?['#c5f5ff','#57cbff','#ffffff']:event.effect==='lightning'?['#c5f5ff','#57cbff','#377fe8']:['#fff2b6','#ffce60','#ff994a','#fffbea'];
      if(event.effect!=='monster')this.impacts.push({...event,age:0,life:blocked?.14:.18});
      for(let i=0;i<(event.heavy?24:14);i++){
        const angle=(this.random()-.5)*Math.PI*1.65+(event.direction===1?0:Math.PI),speed=80+this.random()*300;
        this.particles.push({x:event.x,y:event.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,age:0,life:.17+this.random()*.23,size:2+Math.floor(this.random()*4),color:colors[i%colors.length]});
      }
      const recent=this.indicators.filter(d=>d.defender===event.defender&&d.age<.45);
      this.indicators.push({...event,age:0,life:.78,lane:recent.length%3});
      if(this.indicators.length>12)this.indicators.shift();
      if(this.particles.length>96)this.particles.splice(0,this.particles.length-96);
      this.shake=Math.min(12,Math.max(this.shake,event.shake));
    }
    update(dt){
      this.abilityView.update(dt);this.age+=dt;this.shake*=Math.exp(-dt*17);
      for(const p of this.particles){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=175*dt;}
      for(const p of [...this.impacts,...this.indicators])p.age+=dt;
      this.particles=this.particles.filter(p=>p.age<p.life);this.impacts=this.impacts.filter(p=>p.age<p.life);this.indicators=this.indicators.filter(p=>p.age<p.life);
    }
    draw(arena,backdrop,ms=0,{debug=false,shakeStrength=1,paused=false,reducedMotion=false,reducedFlash=false,cinematic=true,environment=true,cameraZoom=1,onEvent=null}={}){
      for(const event of arena.drainEvents()){this.spawn(event);onEvent?.(event); }
      if(!paused)this.update(Math.min(.05,Math.max(0,ms/1000)));
      // Intro uses a wider temporary zoom ceiling, while the regular camera retains its existing fit and visibility constraints.
      const t=Math.max(0,Math.min(1,arena.stateTime/1.1)),introFocus=arena.matchState==='INTRO'?1:arena.matchState==='COUNTDOWN'?1-t*t*(3-2*t):0;
      const c=this.ctx,p=this.stage?this.stage.draw(c,arena.physics,ms,{enabled:environment,reducedMotion,reducedFlash,paused,maxZoom:cameraZoom,introFocus}):global.physicsProjection(arena.world,this.width,this.height),k=p.scale;
      const sx=x=>Math.round(x*k+p.offsetX),sy=y=>Math.round(y*k+p.offsetY);
      c.save();c.imageSmoothingEnabled=false;if(!this.stage){c.fillStyle='#151921';c.fillRect(0,0,this.width,this.height);}
      if(!reducedMotion)c.translate(Math.round(Math.sin(this.age*143)*this.shake*shakeStrength),Math.round(Math.cos(this.age*195)*this.shake*.62*shakeStrength));
      if(!this.stage)c.drawImage(backdrop,0,0);for(const fighter of arena.fighters)this.abilityView.aura(fighter,p,reducedMotion,reducedFlash,arena.time);this.physicsView.draw(arena.physics,false,p);for(const fighter of arena.fighters)this.abilityView.auraFront(fighter,p,reducedMotion,reducedFlash,arena.time);this.abilityView.attacks(arena,p,reducedMotion,reducedFlash);
      for(const impact of this.impacts){
        const {x,y,age,life,direction,heavy}=impact,q=age/life,px=sx(x),py=sy(y),block=impact.kind==='block';
        c.save();c.globalAlpha=1-q;c.fillStyle=block?'#a1eaff':'#fff0a5';
        // Pixel star and staggered horizontal motion streaks; no graphic effects.
        const radius=Math.round((heavy?22:14)*(reducedMotion?1:1+q));
        for(let i=-radius;i<=radius;i+=3){const thickness=Math.max(2,Math.round((1-Math.abs(i)/radius)*5));c.fillRect(px+i,py-Math.floor(thickness/2),3,thickness);c.fillRect(px-Math.floor(thickness/2),py+i,thickness,3);}
        c.fillStyle='#fff';c.fillRect(px-4,py-4,8,8);
        for(let i=0;i<(reducedMotion?0:heavy?7:4);i++){const len=Math.round((14+i*4)*(1+q));c.fillRect(px+direction*(13+i*5+q*33)-(direction<0?len:0),py+(i-3)*9, len,2);}
        c.restore();
      }
      for(const item of reducedMotion?[]:this.particles){
        c.globalAlpha=1-item.age/item.life;c.fillStyle=item.color;c.fillRect(sx(item.x),sy(item.y),item.size,item.size);
      }
      c.globalAlpha=1;
      for(const d of this.indicators){
        const q=d.age/d.life,label=(d.kind==='block'?'BLOCK  ':'')+'−'+(d.actualDamage??d.damage);
        c.save();c.globalAlpha=Math.min(1,(1-q)*2.5);c.textAlign='center';c.font='italic 900 '+Math.round((d.attackKey==='special'?24:20)*(reducedMotion?1:1+.16*Math.max(0,1-q*5)))+'px system-ui, sans-serif';c.lineWidth=4;c.strokeStyle='#151921';
        const x=Math.max(55,Math.min(this.width-55,sx(d.x)+(d.lane===1?20:d.lane===2?-20:0))),y=Math.max(105,sy(d.y)-30-(d.lane||0)*17-(reducedMotion?0:Math.round(q*54)));
        c.strokeText(label,x,y);c.fillStyle=d.kind==='block'?'#aab0b9':d.awakened?({luffy:'#ff8073',enel:'#70d2ff','nick-slayer':'#7dfb85',mitsos:'#ff9557'}[d.character]||'#ffcb69'):d.attackKey==='special'?'#ff9b43':['heavy','airHeavy'].includes(d.attackKey)?'#ffe16b':'#ffffff';c.fillText(label,x,y);c.restore();
      }
      if(debug){
        c.lineWidth=1.5;
        function box(b,fill,stroke,dash=[]){c.setLineDash(dash);c.fillStyle=fill;c.strokeStyle=stroke;const x=sx(b.left),y=sy(b.top),w=Math.round((b.right-b.left)*k),h=Math.round((b.bottom-b.top)*k);c.fillRect(x,y,w,h);c.strokeRect(x,y,w,h);}
        for(const projectile of arena.projectiles?.items||[])box(arena.projectiles.box(projectile),'#72ff8833','#72ff88');
        for(const fighter of arena.fighters){
          box(fighter.body.box,'#538fff14','#538fff',[3,3]);
          for(const hurt of fighter.hurtboxes())box(hurt,fighter.invulnerable?'#b8c5df10':'#66f3bb20',fighter.invulnerable?'#d7e2fc':'#66f3bb',fighter.invulnerable?[3,3]:[]);
          for(const b of [...fighter.hitboxes(),...(fighter.pendingStrike?fighter.hitboxes(fighter.pendingStrike):[])])box(b,'#ff836b33','#ff836b');
          c.setLineDash([]);c.font='bold 11px monospace';c.fillStyle='#11151c';const label='P'+(fighter.index+1)+' '+(fighter.attack?.phase?'SPECIAL '+fighter.attack.phase.toUpperCase()+' '+fighter.attack.phaseRemaining.toFixed(2)+'s':({light:'PUNCH',heavy:'KICK',special:'SPECIAL',airLight:'AIR PUNCH',airHeavy:'AIR KICK'}[fighter.stateName]||fighter.stateName.toUpperCase()))+' #'+((fighter.sprite()?.index??fighter.animator.index)+1);const w=c.measureText(label).width+14,x=Math.max(3,Math.min(this.width-w-3,sx(fighter.body.x)-w/2)),y=Math.max(88,sy(fighter.hurtbox().top)-19);c.fillRect(x,y,w,16);c.fillStyle='#e2f5ee';c.fillText(label,x+7,y+11);
        }
      }
      c.restore();
      this.abilityView.overlay({reducedMotion,reducedFlash,cinematic,externalUltimate:!!onEvent});
      // Keep debug status and HUD stable even during camera shake.
      if(debug&&arena.hitStop>0){c.save();c.fillStyle='#1f2c3b';c.fillRect(this.width/2-48,86,96,18);c.textAlign='center';c.font='bold 11px monospace';c.fillStyle='#ffdb8d';c.fillText('HIT STOP',this.width/2,99);c.restore();}
    }
  }
  global.CombatView=CombatView;
})(window);
