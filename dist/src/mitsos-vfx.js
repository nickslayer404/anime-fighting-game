(function(g){
  "use strict";
  const root='assets/vfx/mitsos/',clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  // Local pixel coordinates of the visible metal wrench head in authored
  // Special frames. The other preparation poses contain no visible wrench.
  const wrenchAnchor={2:[28,58],3:[26,54]};
  const projectileVisualScale=4; // Previous renderer was 2; twice both axes, never the collision box.
  class MitsosVFX{
    static async load(loader){
      const loaded=new Map();
      for(const [name,seq] of Object.entries(g.MITSOS_VFX||{})){
        const image=await loader.image(root+seq.file);
        if((image.naturalWidth??image.width)!==seq.size[0]||(image.naturalHeight??image.height)!==seq.size[1])throw new Error('Invalid Mitsos VFX '+name);
        loaded.set(name,{...seq,image});
      }
      if(loaded.size!==5)throw new Error('Missing Mitsos VFX');MitsosVFX.assets=loaded;
    }
    constructor(){this.reset();}
    reset(){this.impacts=[];}
    event(e){if(e.kind==='projectileImpact'&&e.effect==='wrench')this.impacts.push({...e,age:0});if(e.kind==='ko')this.reset();}
    update(dt){for(const i of this.impacts)i.age+=dt;this.impacts=this.impacts.filter(i=>i.age<.32);}
    paint(ctx,name,frame,x,y,direction,scale,opacity,p){
      const a=MitsosVFX.assets?.get(name),f=a?.frames[frame];if(!f||opacity<=0)return false;
      const [rx,ry,rw,rh]=f.rect;
      ctx.save();ctx.translate(Math.round(x*p.scale+p.offsetX),Math.round(y*p.scale+p.offsetY));ctx.scale(direction*scale*p.scale,scale*p.scale);
      ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=opacity;ctx.drawImage(a.image,rx,ry,rw,rh,-f.pivot[0],-f.pivot[1],rw,rh);ctx.restore();return true;
    }
    charge(ctx,f,p,{reducedMotion=false,reducedFlash=false}={}){
      if(f.body.character.id!=='mitsos'||f.attack?.phase!=='preparation')return false;
      const a=f.animator,point=wrenchAnchor[a.index];
      if(!point||!a.frame)return false;
      const q=clamp(1-f.attack.phaseRemaining/f.attack.move.phases.preparation,0,.999);
      // Same sprite-local pivot, scale and facing as Animator.draw, also in Rage Mode.
      const k=f.body.character.scale*a.scaleMultiplier,side=f.body.facing;
      const x=f.body.x+side*(point[0]-a.frame.pivot[0])*k,y=f.body.y+(point[1]-a.frame.pivot[1])*k;
      const frame=reducedMotion?0:Math.floor(clamp((q-.4)/.4,0,.999)*8);
      return this.paint(ctx,'mechanic-sparks',frame,x,y,side,1.15*(f.body.character.visualScaleAdjustment||1),(reducedFlash?.30:.85)*(.4+q*.6),p);
    }
    aura(ctx,f,p,{reducedMotion=false,reducedFlash=false,time=0}={}){
      if(f.body.character.id!=='mitsos')return false;
      const trans=f.ability?.transform,cast=f.ability?.cast,ret=f.ability?.returning;if(!trans&&!cast&&!ret)return false;
      const fade=trans?1:cast?clamp((time-cast.start)/(cast.until-cast.start),0,1):clamp((ret.until-time)/(ret.until-ret.start),0,1);
      const frame=reducedMotion?0:Math.floor(time*10)%8;
      const b=f.animator.bounds(f.body.x,f.body.y,f.body.facing,f.body.character.scale,true);
      // Aura and steam follow actual pose bounds and never affect physics.
      const k=f.body.character.visualScaleAdjustment||1;
      this.paint(ctx,'dark-rage-aura',frame,f.body.x,f.body.y-104*k,1,1.8*k,(reducedFlash?.26:.78)*fade,p);
      this.paint(ctx,'steam',frame,f.body.x+(b?clamp(b.x+b.w/2-f.body.x,-24*k,24*k):0),b?b.y-5*k:f.body.y-207*k,1,1.25*k,(reducedFlash?.32:.65)*fade,p);
      return true;
    }
    projectiles(ctx,arena,p,{reducedMotion=false,reducedFlash=false}={}){
      for(const item of arena.projectiles?.items||[]){
        if(item.effect!=='wrench')continue;
        const frame=reducedMotion?0:Math.floor(item.age*16)%8;
        // Draw the charge ring behind the rotating projectile; both share its
        // live center and disappear together on impact, range expiry or reset.
        this.paint(ctx,'mechanic-sparks',frame,item.x,item.y,item.direction,1.8,reducedFlash?.30:.85,p);
        this.paint(ctx,'wrench-projectile',frame,item.x,item.y,item.direction,projectileVisualScale,1,p);
      }
      for(const i of this.impacts){const q=clamp(i.age/.32,0,.9999);this.paint(ctx,'wrench-impact',reducedMotion?1:Math.floor(q*4),i.x,i.y,i.direction,1.7,(reducedFlash?.30:.9)*(1-q*.5),p);}
    }
  }
  g.MitsosVFX=MitsosVFX;
})(window);
