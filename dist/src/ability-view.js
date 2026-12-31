(function(global){
  "use strict";
  // Presentation only. No sprite is generated, recolored or substituted.
  class AbilityView {
    constructor(ctx,width,height){this.ctx=ctx;this.width=width;this.height=height;this.charge=global.HeavyChargeView?new global.HeavyChargeView():null;this.nick=global.NickVFX?new global.NickVFX():null;this.mitsos=global.MitsosVFX?new global.MitsosVFX():null;this.reset();}
    reset(){this.nick?.reset();this.mitsos?.reset();this.clock=0;this.announcements=[];this.flash=0;this.flashColor='#e1f3ff';this.lastFlash=-10;}
    event(e){
      this.nick?.event(e);this.mitsos?.event(e);
      if(e.kind==='ability'){
        this.announcements=this.announcements.filter(a=>a.player!==e.player);
        this.announcements.push({...e,age:0,life:e.slot==='ultimate'?1.5:1.05});
      }
      if((e.kind==='ability'&&e.slot==='ultimate'||e.kind==='hit'&&e.effect)&&this.clock-this.lastFlash>.35){
        this.lastFlash=this.clock;this.flash=.13;this.flashColor=e.effect==='rage'||e.effect==='wrench'?'#ff8b67':e.effect?.startsWith('monster')?'#8cffb0':e.effect==='steam'||e.effect==='elastic'?'#ffbd9d':'#bde7ff';
      }
      if(e.kind==='transformEnd'||e.kind==='ko'){
        if(e.kind==='ko'){this.announcements=[];this.flash=0;}
      }
    }
    update(dt){this.nick?.update(dt);this.mitsos?.update(dt);this.clock+=dt;this.flash=Math.max(0,this.flash-dt);for(const a of this.announcements)a.age+=dt;this.announcements=this.announcements.filter(a=>a.age<a.life);}
    // Stepped rectangular segments create a pixel-like electrical bolt.
    bolt(points,color,core=true){
      const c=this.ctx;c.save();c.lineJoin='miter';c.lineCap='square';c.beginPath();c.moveTo(Math.round(points[0][0]),Math.round(points[0][1]));for(const [x,y] of points.slice(1))c.lineTo(Math.round(x),Math.round(y));
      c.strokeStyle=color;c.lineWidth=5;c.globalAlpha=.5;c.stroke();if(core){c.strokeStyle='#d5f8ff';c.lineWidth=2;c.globalAlpha=.85;c.stroke();}c.restore();
    }
    aura(fighter,p,reducedMotion,reducedFlash=false,time=0){
      const u=fighter.ability;if(fighter.body.character.id==='mitsos'){this.mitsos?.aura(this.ctx,fighter,p,{reducedMotion,reducedFlash,time});return;}if(!u?.transform&&!u?.cast)return;
      if(fighter.body.character.id==='nick-slayer'){this.nick?.aura(this.ctx,fighter,p,{reducedMotion,reducedFlash,time});return;}
      // Built-in steam/electricity on transformed frames replaces only this layer.
      const form=fighter.body.animator.form;
      if(form&&fighter.body.character.forms?.[form]?.bakedAura)return;
      const c=this.ctx,k=p.scale,x=p.offsetX+fighter.body.x*k,y=p.offsetY+fighter.body.y*k,h=fighter.body.config.standingHeight*k,w=fighter.body.config.pushWidth*k*.65,t=reducedMotion?0:this.clock;
      const steam=u.config.ultimate.effect==='steam',color=steam?'#d85e46':'#408ef2';
      c.save();c.globalAlpha=.24;c.fillStyle=color;
      // Layering leaves the original art untouched in the foreground.
      for(let j=0;j<10;j++){const v=j/10,half=w*(.65+.65*Math.sin(Math.PI*v));c.fillRect(Math.round(x-half),Math.round(y-h*(j+1)/10),Math.round(half*2),Math.ceil(h/10));}
      c.globalAlpha=steam?.74:.67;
      if(steam){
        for(let i=0;i<10;i++){
          const side=i%2?1:-1,phase=(i*.163+t*.7)%1,px=x+side*(w+8+Math.sin(phase*4+i)*13),py=y-14-phase*(h+20),size=3+Math.floor((1-phase)*5);
          c.fillStyle=i%3===0?'#ffe9db':'#efa992';c.globalAlpha=.66*(1-phase*.75);
          c.fillRect(Math.round(px),Math.round(py),size*2,size);c.fillRect(Math.round(px+side*size),Math.round(py-size),size,size);if(!reducedMotion)c.fillRect(Math.round(px-side*size),Math.round(py+size),size,size);
        }
        c.globalAlpha=.58;c.fillStyle='#ff8d72';for(const side of [-1,1])for(let i=0;i<4;i++){const py=y-20-i*h/4; c.fillRect(Math.round(x+side*(w+3+i*2)),Math.round(py),3,14);}
      }else{
        for(const side of [-1,1]){
          const jitter=reducedMotion?0:Math.sin(t*7+side)*8,px=x+side*w;
          this.bolt([[px,y-1],[px+side*(18+jitter),y-h*.22],[px+side*4,y-h*.39],[px+side*(22-jitter),y-h*.6],[px+side*9,y-h*.78],[px+side*17,y-h-8]],'#338aff');
        }
        c.fillStyle='#9bdfff';
        for(let i=0;i<8;i++){const phase=(i*.137+t*.35)%1;const side=i%2?1:-1;c.globalAlpha=.3+.3*phase;c.fillRect(Math.round(x+side*(w+13+Math.sin(i)*17)),Math.round(y-phase*(h+27)),3,3);}
      }
      c.restore();
    }
    auraFront(fighter,p,reducedMotion,reducedFlash=false,time=0){
      const id=fighter.body.character.id,opts={reducedMotion,reducedFlash,time,front:true};
      if(id==='nick-slayer')this.nick?.aura(this.ctx,fighter,p,opts);
      else if(id==='mitsos')this.mitsos?.aura(this.ctx,fighter,p,opts);
    }
    attacks(arena,p,reducedMotion,reducedFlash=false){
      const c=this.ctx,k=p.scale,sx=x=>Math.round(x*k+p.offsetX),sy=y=>Math.round(y*k+p.offsetY);
      for(const fighter of arena.fighters){
        const attack=fighter.pendingStrike||fighter.attack;if(!attack?.ability)continue;const a=attack.ability,active=fighter.hitboxes(attack),x=sx((attack.origin||fighter.body).x),y=sy((attack.origin||fighter.body).y);
        if(attack.phase==='preparation'){
          if(attack.origin){ /* The caster is now in hitstun. */ }else if(fighter.body.character.id==='mitsos')this.mitsos?.charge(c,fighter,p,{reducedMotion,reducedFlash});else if(fighter.body.character.id==='nick-slayer')this.nick?.charge(c,fighter,p,{reducedMotion,reducedFlash});else this.charge?.draw(c,fighter,p,{reducedMotion,reducedFlash});
          const top=sy(fighter.hurtbox().top)-26,progress=1-attack.phaseRemaining/attack.move.phases.preparation;
          c.save();c.fillStyle='#151321';c.fillRect(x-35,top,70,19);c.fillStyle='#f8ca77';c.font='bold 10px monospace';c.textAlign='center';c.fillText('SPECIAL',x,top+11);c.fillRect(x-33,top+14,66*progress,3);c.restore();
        }
        if(Number.isFinite(a.targetX)&&attack.phase!=='recovery'){
          const tx=sx(a.targetX),gy=sy(arena.world.ground),width=Math.round(a.targetWidth*k);
          c.save();c.strokeStyle=a.targetLocked?'#ffd482':'#7ed6ff';c.lineWidth=a.targetLocked?3:2;c.globalAlpha=active.length?.75:.72;c.strokeRect(tx-width/2,gy-7,width,10);
          c.fillStyle=a.targetLocked&&!active.length?'#e4b75c':'#55b7fd';c.globalAlpha=active.length?.22:.1;c.fillRect(tx-width/2,Math.max(0,sy(arena.world.ground-520)),width,gy-Math.max(0,sy(arena.world.ground-520)));
          c.restore();
          if(active.length){
            const top=Math.max(0,sy(arena.world.ground-520)),d=(gy-top)/10,j=reducedMotion?0:Math.sin(this.clock*9)*7;
            this.bolt([[tx-5,top],[tx+14+j,top+d],[tx+5,top+d*2],[tx-15,top+d*3],[tx+4,top+d*4],[tx-8-j,top+d*5],[tx+15,top+d*6],[tx+2,top+d*7],[tx-11,top+d*8],[tx+12,top+d*9],[tx+3,gy]],'#42a6ff');
            this.bolt([[tx+24,top],[tx+8,top+d*3.2],[tx+27,top+d*6.2],[tx+11,gy]],'#3e84df');
            c.save();c.fillStyle='#a8e7ff';c.globalAlpha=.55;for(let i=0;i<8;i++)c.fillRect(tx-31+i*9,gy-3-(i%3)*7,4,3);c.restore();
          }else{
            c.save();c.fillStyle=a.targetLocked?'#ffe6a1':'#a6dcff';c.font='bold 11px monospace';c.textAlign='center';c.fillText(a.targetLocked?'LOCKED':'TRACKING',tx,gy-12);c.restore();
          }
        }else if(active.length&&!reducedMotion&&!fighter.body.animator.form){
          // Speed lines follow the actual stretched artwork; never draw a replacement limb.
          if(attack.origin){c.save();c.strokeStyle='#ffae87';c.lineWidth=10*k;c.beginPath();c.moveTo(x,y-130*k);c.lineTo(sx(attack.facing===1?active[0].right:active[0].left),y-130*k);c.stroke();c.restore();}
          const b=active[0],px=sx(attack.facing===1?b.right:b.left),py=sy((b.top+b.bottom)/2);
          c.save();c.globalAlpha=.64;c.fillStyle='#ffe0a2';for(let i=0;i<6;i++){const len=16+i*7,xx=px-attack.facing*(12+i*13);c.fillRect(Math.round(xx-(attack.facing===1?len:0)),py-15+i*6,len,2);}c.restore();
        }
      }
      this.nick?.projectiles(c,arena,p,{reducedMotion,reducedFlash});this.mitsos?.projectiles(c,arena,p,{reducedMotion,reducedFlash});
    }
    overlay({reducedMotion=false,reducedFlash=false,cinematic=true,externalUltimate=false}={}){
      const c=this.ctx,w=this.width,h=this.height;
      if(!reducedFlash&&this.flash>0){c.save();c.globalAlpha=this.flash*.9;c.fillStyle=this.flashColor;c.fillRect(0,0,w,h);c.restore();}
      const ultimate=this.announcements.some(a=>a.slot==='ultimate'&&a.age<.42);
      if(ultimate&&cinematic&&!reducedMotion){
        c.save();c.fillStyle='#0a0d16';c.globalAlpha=.68;c.fillRect(0,0,w,15);c.fillRect(0,h-25,w,25);c.restore();
      }
      const announcements=externalUltimate?this.announcements.filter(a=>a.slot!=='ultimate'):this.announcements;
      for(const [i,a] of announcements.entries()){
        const center=announcements.length>1?w*(a.player===0?.26:.74):w/2,y=161;
        const color=a.effect==='rage'||a.effect==='wrench'?'#ff8b67':a.effect?.startsWith('monster')?'#8cffb0':a.effect==='elastic'||a.effect==='steam'?'#ffd3a0':'#b0e8ff',size=announcements.length>1?18:a.slot==='ultimate'?24:21;
        c.save();c.globalAlpha=reducedMotion?1:Math.min(1,(a.life-a.age)*4);c.textAlign='center';c.font='bold '+size+'px system-ui, sans-serif';
        const text=a.name,maxWidth=announcements.length>1?w*.47:w*.8,measured=Math.min(c.measureText(text).width,maxWidth),boxWidth=measured+24;
        c.fillStyle='#101522e8';c.fillRect(Math.round(center-boxWidth/2),y-23,Math.round(boxWidth),33);c.fillStyle=color;c.fillRect(Math.round(center-boxWidth/2),y+9,boxWidth,2);
        c.strokeStyle='#11151c';c.lineWidth=3;c.strokeText(text,center,y,maxWidth);c.fillText(text,center,y,maxWidth);c.restore();
      }
    }
  }
  global.AbilityView=AbilityView;
})(window);
