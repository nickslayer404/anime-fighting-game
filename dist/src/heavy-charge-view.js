(function(global){
  "use strict";
  // A single shared, lossless atlas. These coordinates refer to the visible
  // attacking-hand centers in the original preparation sprites (facing right).
  const URL='assets/vfx/heavy-charge/atlas.webp',W=256,H=320,PX=128,PY=168,COUNT=8;
  const config={
    luffy:{row:0,size:.50,hands:{normal:[[55,41],[75,33]],'gear-second':[[99,62],[90,60],[49,40]]}},
    enel:{row:1,size:.54,hands:{normal:[[77,59],[79,55],[97,51]],amaru:[[95,82],[85,77],[96,43],[94,43],[109,61]]}}
  };
  class HeavyChargeView{
    static async load(loader){
      const image=await loader.image(URL);
      if(image.naturalWidth!==W*COUNT||image.naturalHeight!==H*2)throw new Error('Invalid Heavy Charge atlas dimensions');
      HeavyChargeView.image=image;
      return image;
    }
    // No persistent timer, particles, event queue or mutation of the fighter.
    // The effect exists only while the simulation reports preparation.
    static sample(fighter,p,{reducedFlash=false,reducedMotion=false}={}){
      const a=fighter.attack,b=fighter.body,anim=fighter.animator,cfg=config[b.character.id];
      if(!cfg||!a?.ability||a.phase!=='preparation'||fighter.reaction||!anim.frame)return null;
      const duration=a.move.phases?.preparation;
      if(!(duration>0)||!Number.isFinite(a.phaseRemaining)||a.phaseRemaining<=0)return null;
      const progress=Math.max(0,Math.min(1,1-a.phaseRemaining/duration));
      const hands=cfg.hands[anim.form||'normal'];
      if(!hands)return null;
      const hand=hands[Math.min(anim.frame.sourceIndex??anim.index,hands.length-1)];
      if(!hand)return null;
      const [px,py]=anim.frame.pivot,side=b.facing<0?-1:1;
      const spriteScale=b.character.scale*anim.scaleMultiplier*p.scale;
      // Use exactly the rounded origin and same transform as Animator.draw.
      const x=Math.round(b.x*p.scale+p.offsetX)+side*(hand[0]-px+3)*spriteScale;
      const y=Math.round(b.y*p.scale+p.offsetY)+(hand[1]-py)*spriteScale;
      const frame=reducedMotion?3:Math.min(COUNT-1,Math.floor(progress*COUNT+1e-8));
      return {row:cfg.row,frame,progress,x,y,side,scale:cfg.size*p.scale*(b.character.visualScaleAdjustment||1),
        alpha:reducedFlash?.13+.17*progress:.50+.44*progress};
    }
    draw(ctx,fighter,p,options){
      const s=HeavyChargeView.sample(fighter,p,options),image=HeavyChargeView.image;
      if(!s||!image)return false;
      ctx.save();
      ctx.translate(Math.round(s.x),Math.round(s.y));
      ctx.scale(s.side*s.scale,s.scale);
      ctx.imageSmoothingEnabled=false;
      ctx.globalCompositeOperation='source-over';
      ctx.globalAlpha*=s.alpha;
      ctx.drawImage(image,s.frame*W,s.row*H,W,H,-PX,-PY,W,H);
      ctx.restore();
      return true;
    }
  }
  global.HeavyChargeView=HeavyChargeView;
})(window);
