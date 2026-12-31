(function(g){
  "use strict";
  const assets='assets/characters/nick-slayer/vfx/';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  // Measured frame-local hand centers relative to the normalized root. Charge
  // follows the hand which holds the fictional energy canister before release.
  const hands=[[-18,-53],[-22,-52],[-19,-46],[-17,-52],[-12,-57],[-8,-59],[28,-70],[-39,-58]];
  class NickVFX{
    static async load(loader){
      const loaded=new Map();
      for(const [name,seq] of Object.entries(g.NICK_SLAYER_VFX||{})){
        const image=await loader.image(assets+seq.file);
        if(image.naturalWidth!==seq.size[0]||image.naturalHeight!==seq.size[1])throw new Error('Invalid Nick VFX dimensions: '+name);
        loaded.set(name,{...seq,image});
      }
      if(loaded.size!==5)throw new Error('Missing Nick VFX sequences');
      NickVFX.assets=loaded;
    }
    constructor(){this.reset();}
    reset(){this.impacts=[];}
    event(e){if(e.kind==='projectileImpact'&&e.effect==='monster')this.impacts.push({...e,age:0});if(e.kind==='ko')this.reset();}
    update(dt){for(const i of this.impacts)i.age+=dt;this.impacts=this.impacts.filter(i=>i.age<.32);}
    paint(ctx,name,frame,x,y,direction,scale,opacity,p){
      const a=NickVFX.assets?.get(name),f=a?.frames[frame];if(!f||opacity<=0)return false;
      const [rx,ry,rw,rh]=f.rect;
      ctx.save();ctx.translate(Math.round(x*p.scale+p.offsetX),Math.round(y*p.scale+p.offsetY));ctx.scale(direction*scale*p.scale,scale*p.scale);
      ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=opacity;ctx.globalCompositeOperation='source-over';
      ctx.drawImage(a.image,rx,ry,rw,rh,-f.pivot[0],-f.pivot[1],rw,rh);ctx.restore();return true;
    }
    charge(ctx,f,p,{reducedMotion=false,reducedFlash=false}={}){
      // Capsule is already held in the authored preparation poses.
      return false;
    }
    aura(ctx,f,p,{reducedMotion=false,reducedFlash=false,time=0,front=false}={}){
      if(f.body.character.id!=='nick-slayer'||f.koState)return false;
      const u=f.ability,trans=u?.transform,cast=u?.cast;
      if(!trans&&!cast)return false;
      const start=trans?trans.until-trans.duration:cast.start;
      const fade=trans?clamp((trans.until-time)/.35,0,1):clamp((time-cast.start)/(cast.until-cast.start),0,1);
      const frame=reducedMotion?0:Math.floor(Math.max(0,time-start)*12)%8;
      // Both layers have an identical source-space root and baseline. Only the
      // thin foreground sweep is drawn above the character.
      return this.paint(ctx,front?'ThunderVortexFront':'ThunderVortexBack',frame,
        f.body.x,f.body.y,f.body.facing,2.25,(reducedFlash?.24:1)*fade,p);
    }
    projectiles(ctx,arena,p,{reducedMotion=false,reducedFlash=false}={}){
      for(const item of arena.projectiles?.items||[]){
        if(item.effect&&item.effect!=='monster')continue;
        const frame=reducedMotion?0:Math.floor(item.age*14)%4,scale=.99,a=NickVFX.assets?.get('MonsterProjectile'),f=a?.frames[frame];
        this.paint(ctx,'MonsterTrail',frame,item.x-item.direction*(f?.pivot[0]??12)*scale,item.y,item.direction,scale,reducedFlash?.35:.85,p);
        this.paint(ctx,'MonsterProjectile',frame,item.x,item.y,item.direction,scale,reducedFlash?.75:1,p);
      }
      for(const i of this.impacts){
        const q=clamp(i.age/.32,0,.9999);
        this.paint(ctx,'MonsterImpact',reducedMotion?1:Math.floor(q*4),i.x,i.y,i.direction,1.6,(reducedFlash?.28:.9)*(1-q*.5),p);
      }
    }
  }
  g.NickVFX=NickVFX;
})(window);
