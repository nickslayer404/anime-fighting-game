(function(g){
  "use strict";
  const root='assets/characters/mitsos/vfx/',clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  // Local pixel coordinates of the visible metal wrench head in authored
  // Special frames. The other preparation poses contain no visible wrench.
  const wrenchAnchor={2:[28,58],3:[26,54]};
  // Per-frame head landmarks in original sprite-local pixel coordinates (near ear, far edge, forehead).
  const headAnchors={"idle":[[[29,21],[53,20],[44,11]],[[28,22],[52,21],[44,12]],[[28,22],[53,21],[44,12]],[[28,22],[52,21],[43,12]],[[29,23],[53,22],[44,13]],[[29,22],[53,21],[44,12]],[[30,22],[53,21],[45,12]],[[28,22],[52,21],[44,12]]],"walk":[[[31,22],[53,21],[45,12]],[[29,21],[51,20],[43,11]],[[26,22],[47,21],[40,12]],[[26,23],[48,22],[40,13]],[[29,22],[50,21],[43,12]],[[26,21],[47,20],[40,11]],[[26,22],[47,21],[40,12]],[[30,22],[54,21],[46,12]]],"run":[[[38,23],[61,22],[53,13]],[[34,22],[58,21],[50,12]],[[44,23],[68,22],[60,13]],[[46,21],[70,20],[62,11]],[[42,22],[66,21],[57,12]],[[39,23],[63,22],[54,13]],[[45,23],[69,22],[60,13]],[[44,23],[66,22],[58,13]]],"jump":[[[26,22],[48,21],[40,12]],[[28,20],[50,19],[42,10]],[[32,22],[56,21],[48,12]],[[36,22],[56,21],[49,12]],[[22,22],[45,21],[37,12]],[[24,20],[48,19],[40,11]],[[26,21],[48,20],[40,11]],[[24,20],[46,19],[38,11]]],"fall":[[[24,22],[46,21],[38,12]],[[24,22],[46,21],[38,12]],[[24,22],[47,21],[39,12]],[[25,22],[47,21],[39,12]]],"landing":[[[24,23],[48,22],[40,13]],[[25,23],[47,22],[39,13]],[[25,23],[48,22],[40,13]],[[25,22],[48,21],[40,12]]],"crouch":[[[32,22],[56,21],[48,12]],[[32,22],[55,21],[47,12]],[[30,22],[54,21],[46,12]],[[32,23],[55,22],[46,13]]],"block":[[[32,22],[55,21],[46,12]],[[32,22],[55,21],[47,12]],[[32,23],[55,22],[46,13]],[[32,23],[56,22],[47,13]]],"punch":[[[32,22],[55,21],[46,12]],[[31,21],[56,20],[47,11]],[[31,22],[56,21],[47,12]],[[32,22],[57,21],[48,12]],[[32,22],[55,21],[46,12]],[[32,22],[56,21],[47,12]],[[32,22],[56,21],[47,12]],[[32,22],[56,21],[47,12]]],"kick":[[[28,23],[52,22],[44,13]],[[26,22],[51,21],[42,12]],[[26,22],[50,21],[42,12]],[[27,22],[51,21],[42,12]],[[29,21],[52,20],[44,11]],[[26,22],[51,21],[42,12]],[[27,22],[51,21],[42,12]],[[26,22],[52,21],[42,12]]],"airPunch":[[[33,23],[60,22],[50,13]],[[33,22],[60,21],[50,12]],[[28,22],[54,21],[44,12]],[[35,22],[62,21],[52,12]],[[31,23],[56,22],[47,13]],[[29,23],[56,22],[46,13]]],"airKick":[[[35,23],[61,22],[51,13]],[[32,23],[57,22],[48,13]],[[26,22],[52,21],[42,12]],[[32,21],[59,20],[49,11]],[[26,23],[54,22],[44,13]],[[29,22],[57,21],[47,12]]],"hit":[[[32,21],[55,20],[47,11]],[[10,22],[38,21],[28,12]],[[33,22],[58,21],[49,12]],[[30,22],[55,21],[46,12]]],"victory":[[[26,22],[50,21],[41,12]],[[26,22],[50,21],[42,12]],[[25,22],[50,21],[41,12]],[[16,20],[39,19],[31,11]],[[28,22],[51,21],[42,12]],[[22,22],[47,21],[38,12]],[[19,20],[45,19],[35,11]],[[18,21],[43,20],[34,11]]],"defeat":[[[27,22],[48,21],[41,12]],[[30,23],[53,22],[44,13]],[[30,23],[54,22],[45,13]],[[38,22],[62,21],[53,12]],[[38,23],[62,22],[54,13]],[[36,23],[59,22],[51,13]],[[31,23],[55,22],[46,13]],[[27,22],[53,21],[43,12]]],"special":[[[26,23],[50,22],[42,13]],[[28,22],[51,21],[42,12]],[[27,22],[50,21],[42,12]],[[30,23],[53,22],[44,13]],[[26,23],[50,22],[42,13]],[[28,23],[52,22],[43,13]],[[27,21],[51,20],[42,11]],[[28,23],[51,22],[42,13]]],"activation":[[[31,23],[54,22],[46,13]],[[28,22],[51,21],[43,12]],[[30,21],[53,20],[44,11]],[[30,22],[55,21],[46,12]],[[28,23],[52,22],[44,13]],[[36,22],[59,21],[50,12]],[[26,23],[51,22],[42,13]],[[26,23],[50,22],[41,13]]],"return":[[[27,23],[52,22],[43,13]],[[25,23],[50,22],[41,13]],[[24,23],[49,22],[40,13]],[[25,23],[50,22],[41,13]],[[25,23],[50,22],[41,13]],[[24,23],[49,22],[40,13]]]};
  const projectileVisualScale=4; // Previous renderer was 2; twice both axes, never the collision box.
  class MitsosVFX{
    static async load(loader){
      const loaded=new Map();
      for(const [name,seq] of Object.entries(g.MITSOS_VFX||{})){
        const image=await loader.image(root+seq.file);
        if((image.naturalWidth??image.width)!==seq.size[0]||(image.naturalHeight??image.height)!==seq.size[1])throw new Error('Invalid Mitsos VFX '+name);
        loaded.set(name,{...seq,image});
      }
      if(loaded.size!==6)throw new Error('Missing Mitsos VFX');MitsosVFX.assets=loaded;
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
    aura(ctx,f,p,{reducedMotion=false,reducedFlash=false,time=0,front=false}={}){
      if(f.body.character.id!=='mitsos'||f.koState)return false;
      const trans=f.ability?.transform,cast=f.ability?.cast,ret=f.ability?.returning;if(!trans&&!cast&&!ret)return false;
      const fade=trans?1:cast?clamp((time-cast.start)/(cast.until-cast.start),0,1):clamp((ret.until-time)/(ret.until-ret.start),0,1);
      const start=trans?trans.until-trans.duration:(cast||ret).start;
      const frame=reducedMotion?0:Math.floor(Math.max(0,time-start)*10)%8;
      const a=f.animator,side=f.body.facing,k=f.body.character.visualScaleAdjustment||1;
      const spriteScale=f.body.character.scale*a.scaleMultiplier;
      const points=headAnchors[({light:'punch',heavy:'kick',airLight:'airPunch',airHeavy:'airKick'})[a.current]||a.current]?.[a.index],pivot=a.frame?.pivot;
      const at=point=>[f.body.x+side*(point[0]-pivot[0])*spriteScale,f.body.y+(point[1]-pivot[1])*spriteScale];
      if(front){
        if(!points||!pivot)return false;
        const [x,y]=at(points[2]);
        return this.paint(ctx,'anger-mark',reducedMotion?0:Math.floor(Math.max(0,time-start)*7)%4,x,y,side,.60*k,(reducedFlash?.54:.95)*fade,p);
      }
      this.paint(ctx,'rage-lightning',frame,f.body.x,f.body.y,side,2.12*k,(reducedFlash?.26:.95)*fade,p);
      if(points&&pivot){
        // Steam's narrow end is the pivot. Draw both puffs behind the head,
        // mirrored outward so they never conceal the eyes or forehead.
        const [x1,y1]=at(points[0]),[x2,y2]=at(points[1]);
        this.paint(ctx,'ear-steam',frame,x1,y1,side,.72*k,(reducedFlash?.32:.85)*fade,p);
        this.paint(ctx,'ear-steam',frame,x2,y2,-side,.72*k,(reducedFlash?.32:.85)*fade,p);
      }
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
