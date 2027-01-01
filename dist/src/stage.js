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
      const art=stageArt(c);if(art.x>Math.min(0,w.minX)||art.y>0||art.x+art.w<Math.max(w.width,w.maxX)||art.y+art.h<(c.camera.bounds?w.ground:w.height))throw Error('Stage artwork does not cover logical world: '+c.id);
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
      // Keep a fixed full-stage view with reduced motion, even at opposite walls.
      const fixedZoom=clamp(W/(base*(w.maxX-w.minX+144)),floor,Math.min(1,cap));
      const targetZoom=reducedMotion?fixedZoom:Math.min(separationZoom+(cap-separationZoom)*focus,fit);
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
  // Particle seeds depend only on the index, never on a frame or gameplay RNG.
  const seeds=Array.from({length:1023},(_,i)=>Math.abs(Math.sin(i*12.798)*43758.5)%1);
  const rnd=i=>seeds[i];
  class StageEffects{
    constructor(config){this.config=config;this.time=0;}
    reset(){this.time=0;}
    draw(ctx,r,ms,{enabled=true,reducedMotion=false,reducedFlash=false,paused=false}={}){
      if(!enabled||reducedMotion)return;
      if(!paused)this.time+=Math.max(0,Math.min(250,ms))/1000;const t=this.time;
      const id=['sea','petals','fog','magma','sand','fire','bell','rain'].indexOf(this.config.effects[0]);
      if(id<0)return;
      ctx.save();
      ctx.translate(r.x,r.y);
      ctx.scale(r.w/2800,r.h/1200);
      this.paint(ctx,id,t,reducedFlash,r);
      ctx.restore();
    }
    paint(c,id,t,reducedFlash,r){


  const sin=Math.sin,cos=Math.cos
  function glow(x,y,w,h,col,a){
   c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha=a
   let g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'transparent')
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  c.save();c.beginPath();c.rect(0,0,2800,1010);c.clip()
  c.globalCompositeOperation='lighter'
  if(!reducedFlash && (id===1||id===7)){
   const q=(t+3)%9
   if(q<1.6)glow(id===7?1640:530,240,900,740,'#98bfff',.25*Math.pow(sin(q*1.9635),2))
  }
  if(id===2||id===4||id===6){
   for(let i=0;i<16;i++){
    let x=(i*239+t*(id===4?66:23))%3700-450
    glow(x,860+100*sin(i*8+t*.3),520,70+65*rnd(i),['','','#7beed1','','#ffce87','','#fff4cb'][id],.13)
   }
  }
  // Cabin lamps stay in frame when the sea is outside the close camera.
  if(id===0)for(const x of [1292,1630])glow(x,827,65,84,'#ffb545',.19+.055*sin(t*2+x))
  if(id===5)for(let x of [190,590,930,1870,2210,2610])glow(x,785,100,124,'#ff912b',.26+.07*sin(9*t+x)+.06*sin(17*t+x))
  if(id===3)glow(2440,770,380,280,'#ff5919',.22+.1*sin(t*3))
  if(id===6)glow(1880,348,240,225,'#ffe178',.12+.09*sin(t*1.7))
  // Skip fully clipped rain streaks. Keep the same time, positions and blend order.
  if(id===7){
   const left=r&&c.canvas?-r.x*2800/r.w:0,right=r&&c.canvas?(c.canvas.width-r.x)*2800/r.w:2800;
   const top=r&&c.canvas?-r.y*1200/r.h:0,bottom=r&&c.canvas?(c.canvas.height-r.y)*1200/r.h:1010;
   c.lineWidth=1.6;c.strokeStyle='#c1eaff';
   for(let i=1;i<=680;i++){
    const a=rnd(i),speed=.55+rnd(i+88),y=((a*1100+t*890*speed)%1100)-50;
    if(y>bottom+2||y+28*speed<top-2)continue;
    const x=(rnd(i+342)*2800+2800-y*.32)%2800;
    if(x<left-2||x-9*speed>right+2)continue;
    c.globalAlpha=.13+.22*a;c.beginPath();c.moveTo(x,y);c.lineTo(x-9*speed,y+28*speed);c.stroke();
   }
   c.restore();return;
  }
  for(let i=1;i<=135;i++){
   const a=rnd(i),b=rnd(i+342),speed=.55+rnd(i+88),p=(a+t*.14*speed)%1
   let x=b*2800,y=980-p*650
   c.globalAlpha=sin(p*Math.PI)*.74;c.fillStyle='#ffcb6b'
   switch(id){
    case 0:
     x=b<.5?b*1200:2200+(b-.5)*1200;y=590+270*a
     c.globalAlpha=Math.max(0,sin(3*t*speed+i))**12*.85;c.fillStyle='#ddffff'
     c.fillRect(x+14*sin(t+i),y,16*speed,2);continue
    case 1:
     c.globalCompositeOperation='source-over';c.fillStyle='#ffb1db';x=(x+80*t)%2800;y=p*1010
     c.save();c.translate(x,y);c.rotate(t*2+i);c.beginPath();c.ellipse(0,0,6*speed,2.7*cos(t+i)**2+.6,0,0,7);c.fill();c.restore();continue
    case 2:
     c.fillStyle='#80ffdf';x+=26*sin(i+t);y=980-p*310;c.globalAlpha*=.55;break
    case 3:
     if(b<.37){c.fillStyle='#a1eaff';y=p*1000}
     x+=38*sin(4*p+i);break
    case 4:
     x=p*2800;y=830+b*178+22*sin(14*p+i);c.fillRect(x,y,10*speed,1.8);continue
    case 5:
     x=[190,590,930,1870,2210,2610][i%6]+55*sin(i+p*5);y=785-p*205;break
    case 6:
     y=970-p*850;x+=40*sin(t+i);c.globalAlpha*=.45+.45*sin(i+4*t);break
   }
   c.fillRect(x,y,3*speed,4*speed)
  }c.restore()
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

