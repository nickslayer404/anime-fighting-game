(function(global){
  "use strict";
  // Projection is presentation-only; the world never receives display dimensions.
  function project(world,width,height){
    const scale=Math.min(width/world.width,height/world.height);
    return {scale,offsetX:(width-world.width*scale)/2,offsetY:(height-world.height*scale)/2};
  }
  // Offset from the 384px cell center to the planted stance, in local pixels.
  // Keep the frame correction inside the facing transform so P2 mirrors P1.
  const stanceOffset={
    luffy:{powerStrike:137,uppercut:100,sweep:110,crouchBlock:108,guardBreak:104},
    enel:{powerStrike:84,uppercut:92,sweep:112,crouchBlock:108,guardBreak:94},
    'nick-slayer':{powerStrike:84,uppercut:94,sweep:112,crouchBlock:110,guardBreak:104},
    mitsos:{powerStrike:96,uppercut:92,sweep:110,crouchBlock:108,guardBreak:94}
  };
  // Match the V2 sheets to Luffy's ~244px base idle at the floor pivot.
  // The Bazooka art is wider throughout, including wind-up and recovery.
  const luffyScale={powerStrike:[.82,1.04],uppercut:[1.17,1.17],
    sweep:[1.07,1.07],crouchBlock:[1.18,1.18]};
  class PhysicsView{
    constructor(ctx,width,height){this.ctx=ctx;this.width=width;this.height=height;}
    draw(arena,debug=false,projection=null){
      const ctx=this.ctx,p=projection||project(arena.world,this.width,this.height),k=p.scale;
      const sx=x=>p.offsetX+x*k,sy=y=>p.offsetY+y*k;
      for(const fighter of arena.players){
        ctx.save();ctx.globalAlpha=Math.max(.12,.42*(1-(arena.world.ground-fighter.y)/350));
        ctx.fillStyle='#080b12';ctx.beginPath();ctx.ellipse(Math.round(sx(fighter.x)),sy(arena.world.ground)+5,fighter.config.pushWidth*k*.68*(fighter.character.shadowScale||1),7*k,0,0,2*Math.PI);ctx.fill();ctx.restore();
      }
      // Draw the higher fighter first, so grounded foreground silhouettes remain legible.
      for(const fighter of [...arena.players].sort((a,b)=>a.y-b.y)){
        const sprite=fighter.combatant?.sprite();
        if(sprite?.image?.naturalWidth){
          const {image,index,key,skin}=sprite;
          const offset=stanceOffset[skin]?.[key]??0;
          ctx.save();ctx.translate(sx(fighter.x),sy(fighter.y));ctx.scale(fighter.facing*k,k);
          const sizing=skin==='luffy'&&luffyScale[key];
          if(sizing)ctx.scale(sizing[0],sizing[1]);
          ctx.drawImage(image,index%2*768,Math.floor(index/2)*320,768,320,offset-384,-280,768,320);
          ctx.restore();continue;
        }
        fighter.animator.draw(ctx,sx(fighter.x),sy(fighter.y),fighter.facing,fighter.character.scale*k,fighter);
      }
      // Mirror matches keep the exact approved art. Small floor tags distinguish P1/P2.
      if(arena.players[0].character.id===arena.players[1].character.id){
        for(const fighter of arena.players){
          const x=Math.round(sx(fighter.x)),y=Math.round(sy(arena.world.ground))+14;
          ctx.save();ctx.fillStyle='#11151c';ctx.fillRect(x-13,y,26,15);
          ctx.fillStyle=fighter.index===0?'#ff8080':'#81c9ff';ctx.fillRect(x-13,y,26,2);
          ctx.font='bold 10px monospace';ctx.textAlign='center';ctx.fillText('P'+(fighter.index+1),x,y+12);ctx.restore();
        }
      }
      if(!debug)return;
      ctx.save();ctx.lineWidth=1.5;ctx.setLineDash([6,4]);ctx.strokeStyle='#c1c8d6';
      ctx.beginPath();ctx.moveTo(sx(arena.world.minX),sy(22));ctx.lineTo(sx(arena.world.minX),sy(arena.world.ground));ctx.moveTo(sx(arena.world.maxX),sy(22));ctx.lineTo(sx(arena.world.maxX),sy(arena.world.ground));ctx.moveTo(sx(arena.world.minX),sy(arena.world.ground));ctx.lineTo(sx(arena.world.maxX),sy(arena.world.ground));ctx.stroke();
      for(const fighter of arena.players){
        const b=fighter.box,color=fighter.index===0?'#eebb55':'#62d1e6',x=sx(fighter.x),y=sy(fighter.y),cx=x,cy=sy((b.top+b.bottom)/2);
        ctx.strokeStyle=color;ctx.fillStyle=fighter.index===0?'#eebb5514':'#62d1e614';ctx.fillRect(sx(b.left),sy(b.top),(b.right-b.left)*k,(b.bottom-b.top)*k);
        ctx.strokeRect(sx(b.left),sy(b.top),(b.right-b.left)*k,(b.bottom-b.top)*k);
        ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.moveTo(x,y-7);ctx.lineTo(x,y+7);
        ctx.moveTo(cx,cy);ctx.lineTo(cx+fighter.vx*k*.08,cy+fighter.vy*k*.08);ctx.stroke();ctx.setLineDash([6,4]);
        const label='P'+(fighter.index+1)+' · '+fighter.state.toUpperCase(),font='bold 11px system-ui, sans-serif';
        ctx.font=font;const textWidth=ctx.measureText(label).width+14,tx=Math.max(3,Math.min(this.width-textWidth-3,x-textWidth/2)),ty=Math.max(53,sy(b.top)-20);
        ctx.fillStyle='#131720e6';ctx.fillRect(tx,ty,textWidth,18);ctx.fillStyle=color;ctx.fillText(label,tx+7,ty+13);
      }
      ctx.restore();
    }
  }
  global.PhysicsView=PhysicsView;global.physicsProjection=project;
})(window);
