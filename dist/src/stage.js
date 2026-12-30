(function(global){
  "use strict";
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mod=(n,m)=>((n%m)+m)%m;
  class ArenaRegistry{
    constructor(configs=[],imageFactory=()=>new Image()){this.entries=new Map();this.cache=new Map();this.factory=imageFactory;for(const c of configs)this.register(c);}
    register(c){
      if(!c?.id||!c.name||!c.background||!c.thumbnail||this.entries.has(c.id)||c.id==='@random')throw Error('Invalid arena ID');
      const w=c.world;if(!w||!['width','height','ground','minX','maxX'].every(k=>Number.isFinite(w[k]))||w.minX>=w.maxX||w.ground>=w.height)throw Error('Invalid arena geometry: '+c.id);
      if(!c.dimensions?.every(v=>Number.isFinite(v)&&v>0)||c.dimensions.length!==2||!Number.isFinite(c.groundPixel)||c.groundPixel<=0||c.groundPixel>=c.dimensions[1]||!c.spawns?.combat||!c.spawns?.movement||!c.camera||!c.effects)throw Error('Incomplete stage: '+c.id);
      for(const row of [c.spawns.combat,c.spawns.movement])if(row.length!==2||row.some(x=>x<w.minX||x>w.maxX)||row[0]>=row[1])throw Error('Invalid stage spawns: '+c.id);
      const art=stageArt(c);if(art.x>0||art.y>0||art.x+art.w<w.width||art.y+art.h<w.height)throw Error('Stage artwork does not cover logical world: '+c.id);
      const bounds=c.camera.bounds||art;
      if(bounds.x<art.x-1e-8||bounds.y<art.y-1e-8||bounds.x+bounds.w>art.x+art.w+1e-8||bounds.y+bounds.h>art.y+art.h+1e-8)throw Error('Camera envelope outside artwork: '+c.id);
      this.entries.set(c.id,c);return this;
    }
    get ids(){return [...this.entries.keys()];}
    get(id){return this.entries.get(id)||null;}
    random(rng=Math.random){const ids=this.ids;if(!ids.length)throw Error('No arenas');return ids[clamp(Math.floor(rng()*ids.length),0,ids.length-1)];}
    load(id){
      const config=this.get(id);if(!config)return Promise.reject(Error('Unknown arena '+id));
      if(this.cache.has(id)){const value=this.cache.get(id);this.cache.delete(id);this.cache.set(id,value);return value;}
      const promise=new Promise((resolve,reject)=>{const image=this.factory();image.onload=()=>{if(image.naturalWidth!==config.dimensions[0]||image.naturalHeight!==config.dimensions[1])reject(Error('Unexpected stage dimensions: '+id));else resolve({config,image});};image.onerror=()=>reject(Error('Arena image unavailable: '+config.name));image.src=config.background;});
      this.cache.set(id,promise);promise.catch(()=>{if(this.cache.get(id)===promise)this.cache.delete(id);});
      while(this.cache.size>2)this.cache.delete(this.cache.keys().next().value);
      return promise;
    }
  }
  function stageArt(c){const w=c.camera.artWidth,h=w*c.dimensions[1]/c.dimensions[0];return {x:(c.world.width-w)/2,y:c.world.ground-c.groundPixel*h/c.dimensions[1],w,h};}
  class StageCamera{
    constructor(config,width,height){this.config=config;this.width=width;this.height=height;this.art=stageArt(config);this.bounds=config.camera.bounds||this.art;this.reset();}
    reset(){this.initialized=false;this.zoom=1;this.x=0;this.y=0;this.projection=null;}
    update(arena,ms=0,{reducedMotion=false,paused=false,maxZoom=this.config.camera.defaultZoom,introFocus=0}={}){
      const {width:W,height:H,bounds,config:c}=this,w=arena.world,base=Math.max(Math.min(W/w.width,H/w.height),W/bounds.w,H/bounds.h);
      const ext=arena.players.map(f=>{const b=f.animator.bounds(f.x,f.y,f.facing,f.character.scale,true);return b?{left:Math.min(f.x-32,b.x),right:Math.max(f.x+32,b.x+b.w),top:Math.min(f.y-f.config.standingHeight,b.y),bottom:Math.max(f.y,b.y+b.h)}:{left:f.x-40,right:f.x+40,top:f.y-f.config.standingHeight,bottom:f.y};});
      const left=Math.min(...ext.map(b=>b.left)),right=Math.max(...ext.map(b=>b.right)),top=Math.min(...ext.map(b=>b.top)),bottom=Math.max(...ext.map(b=>b.bottom));
      // Camera units are relative to the old fit (1×). Never reveal pixels outside
      // the flattened art; a narrow/wide viewport may need a higher coverage floor.
      const camera=c.camera, floor=Math.max(camera.minZoom, W/(base*bounds.w), H/(base*bounds.h));
      const normalCap=clamp(Number(maxZoom)||camera.defaultZoom,floor,camera.maxZoom);
      const focus=reducedMotion?0:clamp(introFocus,0,1),cap=normalCap+(Math.max(normalCap,1.48)-normalCap)*focus;
      const gap=Math.abs(arena.players[0].x-arena.players[1].x);
      const separation=clamp((gap-camera.zoomNear)/(camera.zoomFar-camera.zoomNear),0,1);
      const separationZoom=cap+(floor-cap)*separation;
      const fit=clamp(Math.min(cap,W/(base*(right-left+48)),H/(base*(bottom-top+48))),floor,cap);
      const targetZoom=reducedMotion?Math.min(cap,1):Math.min(separationZoom+(cap-separationZoom)*focus,fit);
      const lerp=1-Math.exp(-Math.max(0,Math.min(250,ms))/1000*camera.damping);
      if(!this.initialized||reducedMotion)this.zoom=targetZoom;
      else if(!paused)this.zoom=clamp(this.zoom+(targetZoom-this.zoom)*lerp,floor,fit);
      else this.zoom=clamp(this.zoom,floor,Math.max(camera.maxZoom,cap));
      const scale=base*this.zoom,vw=W/scale,vh=H/scale,loX=bounds.x,hiX=bounds.x+bounds.w-vw,loY=bounds.y,hiY=bounds.y+bounds.h-vh;
      const tx=clamp((reducedMotion?w.width/2:(left+right)/2)-vw/2,loX,Math.max(loX,hiX));
      let ty=w.ground-vh*(w.ground/w.height);
      if(!reducedMotion){ty=Math.min(ty,top-12);ty=Math.max(ty,bottom-vh+14);}
      ty=clamp(ty,loY,Math.max(loY,hiY));
      if(!this.initialized||reducedMotion){this.x=tx;this.y=ty;}else if(!paused){this.x+=(tx-this.x)*lerp;this.y+=(ty-this.y)*lerp;}
      if(!reducedMotion&&!paused){
        // Visibility constraints are immediate only when smoothing would clip a fighter.
        if(right-left+16<=vw)this.x=clamp(this.x,right-vw+8,left-8);
        if(bottom-top+12<=vh)this.y=clamp(this.y,bottom-vh+6,top-6);
        // If extended attack/aura art cannot all fit, prioritize both fighters' roots.
        const roots=arena.players.map(f=>f.x),feet=arena.players.map(f=>f.y);
        const rootL=Math.min(...roots),rootR=Math.max(...roots),footT=Math.min(...feet),footB=Math.max(...feet);
        if(rootR-rootL<=vw)this.x=clamp(this.x,rootR-vw,rootL);
        if(footB-footT<=vh)this.y=clamp(this.y,footB-vh,footT);
      }
      this.x=clamp(this.x,loX,Math.max(loX,hiX));this.y=clamp(this.y,loY,Math.max(loY,hiY));this.initialized=true;
      return this.projection={scale,offsetX:-this.x*scale,offsetY:-this.y*scale,zoom:this.zoom,x:this.x,y:this.y,width:vw,height:vh};
    }
  }
  // Procedural accents over flattened artwork, NOT separately extracted parallax layers.
  // Fixed small particle counts, time-only state, drawn before fighters/HUD; no gameplay input.
  class StageEffects{
    constructor(config){this.config=config;this.time=0;}
    reset(){this.time=0;}
    draw(ctx,r,ms,{enabled=true,reducedMotion=false,reducedFlash=false,paused=false}={}){
      if(!enabled||reducedMotion)return;
      if(!paused)this.time+=Math.max(0,Math.min(250,ms))/1000;const t=this.time;
      const px=x=>Math.round(r.x+x*r.w),py=y=>Math.round(r.y+y*r.h),unit=Math.max(1,r.w/960);
      const dot=(x,y,w,h,color,alpha)=>{ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.fillRect(px(x),py(y),Math.max(1,Math.round(w*unit)),Math.max(1,Math.round(h*unit)));};
      // Separate, depth-offset decorative overlays on the original flattened PNGs.
      // All coordinates are normalized to the registered art; no gameplay coordinates
      // or collision state are modified. Only independently drawn sky elements parallax.
      const far=clamp((ctx.canvas.width/2-(r.x+r.w/2))/r.w*.14,-.045,.045);
      const line=(points,color,alpha,width=1)=>{ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,width*unit);ctx.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];if(i)ctx.lineTo(px(x),py(y));else ctx.moveTo(px(x),py(y));}ctx.stroke();};
      const glow=(x,y,radius,color,alpha)=>{ctx.globalAlpha=alpha;const size=radius*unit;const gx=px(x),gy=py(y),g=ctx.createRadialGradient(gx,gy,0,gx,gy,size);g.addColorStop(0,color);g.addColorStop(1,'#00000000');ctx.fillStyle=g;ctx.fillRect(gx-size,gy-size,size*2,size*2);};
      const cloud=(x,y,w,alpha,color)=>{for(let j=0;j<7;j++)dot(x+j*w/7,y+Math.abs(j-3)*.008,w*r.w/7/unit,4+Math.sin(j*.7)*3,color,alpha);};
      const flight=(x,y,i,bat)=>{const a=Math.sin(t*(bat?5:3.3)+i*2),d=bat?.007:.009;line([[x-d,y+a*.008],[x-.003,y-.003],[x,y+.002],[x+.003,y-.003],[x+d,y+a*.008]],bat?'#161c36':'#eaf6ff',bat?.7:.7,1.5);if(bat)dot(x-.001,y,2,3,'#151a2e',.7);};
      ctx.save();
      for(const type of this.config.effects){
        if(type==='onigashima'){
          // Slow local pulse only; no full-screen flashes. Artwork's original bolts remain.
          const charge=reducedFlash?0:.055+.075*Math.pow((1+Math.sin(t*.72))/2,4);
          if(charge>0){line([[.295,.00],[.321,.05],[.346,.065],[.359,.12],[.343,.185],[.350,.245],[.348,.37]],'#c08bff',charge,5);line([[.83,.01],[.862,.06],[.883,.07],[.867,.13],[.861,.21],[.878,.34]],'#d9b8ff',charge,5);}
          for(let i=0;i<8;i++){const x=.22+mod(i*.149+t*.006,.64)+far,y=.16+(i%4)*.068+Math.sin(t*.55+i)*.012;dot(x,y,4+i%3,6,'#202440',.75);dot(x+.001,y+.002,2,4,'#62679d',.5);}
          for(let i=0;i<18;i++){const x=mod(i*.219+t*.019+Math.sin(t*.9+i)*.018,1),y=mod(i*.117+t*(.034+(i%4)*.007),.77);dot(x,y,3+i%2,2,i%2?'#ffc9ef':'#e899d7',.65);}
          for(const [x,y] of [[.052,.26],[.15,.38],[.181,.43],[.197,.46],[.924,.39],[.953,.34],[.993,.37],[.083,.61],[.916,.62]]){glow(x,y,21,'#ffa54e',reducedFlash?.09:.09+.035*Math.sin(t*1.6+x*13));}
          for(let i=0;i<12;i++){const x=(i%2?.083:.916)+Math.sin(i*17+t)*.007,y=.623-mod(i*.018+t*.04,.075);dot(x,y,2,2,'#ffd77c',.48*(1-(.623-y)/.08));}
          for(let i=0;i<5;i++)cloud(mod(.07+i*.21+t*.009+far,1.15)-.07,.15+(i%3)*.09,.1,.07,'#b3b0ed');
        }else if(type==='baratie'){
          // Waves and foam confined to the open water on either side of the ship.
          for(let i=0;i<24;i++){const right=i%2,x=(right?.846:.032)+mod(i*.067+t*.025,.12),y=.553+(i%4)*.011+Math.sin(t*1.7+i)*.004;dot(x,y,8+i%6,1,'#b6f5ff',.22+.12*Math.sin(t*1.4+i));dot(x+.004,y-.006,2,2,'#efffff',.45);}
          for(let i=0;i<12;i++){const x=(i%2?.866:.069)+mod(i*.043+t*.021,.085),y=.576+Math.sin(t*1.2+i)*.011;dot(x,y,7,2,'#f8fdff',.16+.1*Math.sin(t*1.5+i));}
          for(let i=0;i<5;i++){const right=i%2,x=(right?.815:.035)+mod(i*.071+t*.015+far,.14),y=.14+(i%3)*.075;flight(x,y,i,false);}
          for(let i=0;i<4;i++){const right=i%2,x=(right?.82:.015)+mod(i*.055+t*.006+far,.12);cloud(x,.13+(i%2)*.08,.085,.12,'#e6f4ff');}
          // Light ripples gently travel over the existing sails, not image deformation.
          for(const [x,y] of [[.235,.154],[.31,.076],[.758,.102],[.818,.047]])glow(x+Math.sin(t*.7+x*5)*.006,y,18,'#fff6d8',.11);
        }else if(type==='thriller-bark'){
          // Fog is limited to the scenery above the floor; opaque art stays intact.
          for(let i=0;i<9;i++){const x=mod(i*.139+t*(.008+i%2*.005),1.16)-.08,y=.70+(i%3)*.027+Math.sin(t*.45+i)*.009;glow(x,y,55+i%3*13,'#6de9b3',.13);}
          for(let i=0;i<5;i++){const x=mod(i*.193+t*.035+far,1.12)-.06,y=.17+(i%3)*.083+Math.sin(t*.9+i)*.022;flight(x,y,i,true);}
          for(let i=0;i<5;i++)cloud(mod(i*.203+t*.006+far,1.17)-.08,.12+(i%3)*.11,.12,.08,'#9b95d0');
          for(const [x,y] of [[.558,.35],[.562,.51],[.556,.25],[.529,.285],[.589,.28],[.503,.395],[.610,.386]])glow(x,y,19,'#dc8aff',reducedFlash?.09:.09+.035*Math.sin(t*.77+x*22));
          // Gentle shadows remain at the distant edges, not over playable fighters.
          for(let i=0;i<4;i++)glow(i%2?.92:.08,.58+(i%2)*.04+Math.sin(t*.4+i)*.01,65,'#13162d',.09);
        }else if(type==='clouds')for(let i=0;i<5;i++){const x=mod(i*.24+t*.009,1.18)-.08,y=.13+(i%3)*.10;for(let j=0;j<4;j++)dot(x+j*.015,y+Math.abs(j-1.5)*.006,16,5,'#e1f4ff',.13);}
        else if(type==='petals')for(let i=0;i<27;i++){const y=mod(i*.137+t*(.034+(i%4)*.009),.91),x=mod(i*.271+t*.012+Math.sin(t*.8+i)*.027,1);dot(x,y,3+i%3,2,i%2?'#ffc6eb':'#ef83cb',.62);dot(x+.002,y+.003,2,2,'#f8acd6',.4);}
        else if(type==='lanterns'){for(const [x,y] of [[.107,.443],[.157,.464],[.189,.48],[.254,.58],[.498,.58],[.861,.58]]){const a=reducedFlash?.07:.07+.025*Math.sin(t*.9+x*8);dot(x-.01,y-.015,18,24,'#ffd267',a);dot(x-.005,y-.01,9,16,'#ffe9a4',a);}}
        else if(type==='waves')for(let i=0;i<14;i++){const x=.01+mod(i*.083+t*.023,.24),y=.467+(i%5)*.016,q=.15+.11*Math.sin(t*1.5+i);dot(x,y,7+i%5,1,'#d7f6ff',q);}
        else if(type==='atmosphere')for(let i=0;i<14;i++){const x=mod(i*.319+t*.018,1),y=.46+mod(i*.13-t*.008,.25);dot(x,y,2,2,'#e2ecff',.22);}
        else if(type==='sand')for(let i=0;i<28;i++){const x=mod(i*.219+t*(.046+(i%4)*.008),1),y=.65+(i%9)*.018+Math.sin(t*.8+i)*.006;dot(x,y,2+i%4,1,'#ffe0a2',.35);}
        else if(type==='crowd')for(let i=0;i<34;i++){const x=.04+mod(i*.173,.92),y=.32+Math.sin(x*Math.PI)*.08;dot(x,y,1,2,i%2?'#f1d0a6':'#b4d7e8',.18+.08*Math.sin(t*2+i));}
        else if(type==='banners')for(const [x,y] of [[.113,.49],[.366,.51],[.42,.48],[.59,.48],[.646,.51],[.895,.49]]){dot(x-.003,y+.03,3,8,'#ffc177',.11+.045*Math.sin(t*1.6+x*20));}
        else if(type==='waterfall')for(let i=0;i<36;i++){const band=[.166,.513,.675,.866][i%4],x=band+(i%7)*.006,y=.45+mod(i*.081+t*.26,.17);dot(x,y,1,6+i%4,'#c7f7ff',.24);}
        else if(type==='mist')for(let i=0;i<12;i++){const x=mod(i*.117+t*.012,1),y=.607+Math.sin(t*.5+i)*.013;dot(x,y,10+i%6,4,'#e6f4ff',.13);}
      }
      ctx.restore();
    }
  }
  class StageRenderer{
    constructor(asset,width,height){this.asset=asset;this.config=asset.config;this.camera=new StageCamera(this.config,width,height);this.effects=new StageEffects(this.config);}
    reset(){this.camera.reset();this.effects.reset();}
    draw(ctx,arena,ms,options={}){
      const p=this.camera.update(arena,ms,options),a=this.camera.art,k=p.scale,r={x:a.x*k+p.offsetX,y:a.y*k+p.offsetY,w:a.w*k,h:a.h*k};
      ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(this.asset.image.native||this.asset.image,r.x,r.y,r.w,r.h);this.effects.draw(ctx,r,ms,options);ctx.restore();return p;
    }
  }
  global.ArenaRegistry=ArenaRegistry;global.StageCamera=StageCamera;global.StageRenderer=StageRenderer;global.StageEffects=StageEffects;global.stageArt=stageArt;
})(window);
