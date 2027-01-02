(function(global){
  "use strict";
  // Timeline player: no input, movement, UI or character-specific assumptions.
  // Luffy V2.3 is a presentation layer. The authored clocks still drive collisions.
  const art = new Map();
  function preloadBaseArt() {
    if (!global.Image || art.size) return;
    for (const key of 'idle walk punch kick run dash jump fall landing crouch block hit victory defeat airLight airHeavy activation special'.split(' ')) {
      const img = new global.Image();
      img.src = 'assets/characters/luffy/v23/' + key + '.webp';
      art.set(key, img);
    }
  }
  function drawBase(a, ctx, x, y, facing, scale, body) {
    const c = body?.combatant, cast = c?.ability?.cast;
    if (a.character.id !== 'luffy' || (a.form && !cast) || c?.ability?.transform) return false;
    preloadBaseArt();
    let key = a.current, progress = a.progress, index;
    if (c?.koState) key = c.koState;
    else if (cast) {
      key = 'activation';
      progress = (c.now - cast.start) / (cast.until - cast.start);
    } else if (c?.reaction) {
      key = 'hit';
      progress = c.reaction.elapsed / c.reaction.duration;
    } else if (c?.attack) {
      key = ({light:'punch', heavy:'kick'})[c.attack.key] || c.attack.key;
      index = c.attack.clock?.index;
      if (key === "special" && c.attack.phase) {
        const atk = c.attack, list = c.ability.config.special.presentation[atk.phase];
        const q = Math.max(0, Math.min(.99999, 1 - atk.phaseRemaining / atk.move.phases[atk.phase]));
        index = list[Math.floor(q * list.length)];
      }
    } else if (c?.guarding || c?.blockStun > 0) {
      key = 'block';
      progress = c.blockStun > 0 ? 1 : Math.min(1, a.position / 180);
    } else if (body) {
      key = body.state;
      const cfg = body.config;
      if (key === 'dash') progress = 1 - body.dashRemaining / cfg.dashDuration;
      if (key === 'crouch') progress = 1;
      if (key === 'landing') progress = 1 - body.landingRemaining / cfg.landingDuration;
      if (key === 'jump' || key === 'fall') {
        progress = 2 * body.flightTime / body.flightDuration - (key === 'fall' ? 1 : 0);
      }
    }
    const img = art.get(key);
    if (!img?.naturalWidth) return false;
    const special = key === 'special', cols = special ? 2 : 6, w = special ? 640 : 256;
    const i = Math.max(0, Math.min(special ? 9 : 5, index ?? Math.floor((progress || 0) * (special ? 10 : 6))));
    // The airborne kick was drawn with a larger head and limbs than airLight.
    // Normalize the body, keeping the flight pivot and attack clock untouched.
    const k = scale * .46 * (key === 'airHeavy' ? .91 : 1);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(facing < 0 ? -k : k, k);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, (i % cols) * w, Math.floor(i / cols) * 256, w, 256, -122, -232, w, 256);
    ctx.restore();
    return true;
  }
  class Animator {
    constructor(character) {
      if(character.id==='luffy') preloadBaseArt();
      this.character=character; this.current='idle'; this.form=null; this.elapsed=0; this.index=0;
      this.finished=false; this.loopOverride=null; this.rate=1;
    }
    has(id,form=null) {const a=form?this.character.forms?.[form]?.animations[id]:this.character.animations[id];return Boolean(a?.frames.length&&(!form||a.available!==false));}
    get animation(){return this.form?this.character.forms?.[this.form]?.animations[this.current]:this.character.animations[this.current];}
    get frame(){return this.animation?.frames[this.index];}
    get scaleMultiplier(){return this.animation?.scale||1;}
    get loop(){return this.loopOverride===null?!!this.animation?.loop:this.loopOverride;}
    get duration(){return this.animation?.frames.reduce((n,f)=>n+f.duration,0)||0;}
    get position(){return this.animation?.frames.slice(0,this.index).reduce((n,f)=>n+f.duration,0)+this.elapsed||0;}
    get progress(){return this.duration?Math.min(1,this.position/this.duration):0;}
    play(id, options=false) {
      const opts=typeof options==='boolean'?{restart:options}:options;
      const form=opts.form??null;
      if(!this.has(id,form))return false;
      if(this.current===id&&this.form===form&&!opts.restart){if('loop' in opts)this.setLoop(opts.loop);return true;}
      const phase=opts.preservePhase?this.progress:0;
      this.current=id;this.form=form;this.index=0;this.elapsed=0;this.finished=false;
      this.loopOverride='loop' in opts?opts.loop:null;
      if(phase)this.seekTime(Math.min(this.duration-0.001,phase*this.duration));
      return true;
    }
    setRate(rate){this.rate=Number.isFinite(rate)?Math.max(.05,Math.min(4,rate)):1;}
    setLoop(loop=null){this.loopOverride=loop===null?null:!!loop;}
    seek(index,elapsed=0){
      const frames=this.animation?.frames||[];
      if(!frames.length)return false;
      this.index=Math.max(0,Math.min(frames.length-1,Math.trunc(index)||0));
      this.elapsed=Math.max(0,Math.min(frames[this.index].duration-.001,Number(elapsed)||0));this.finished=false;
      return true;
    }
    seekTime(ms){
      if(!this.duration)return false;
      let t=Math.max(0,Math.min(this.duration-.001,Number(ms)||0));
      for(let i=0;i<this.animation.frames.length;i++){const f=this.animation.frames[i];if(t<f.duration)return this.seek(i,t);t-=f.duration;}
      return this.seek(this.animation.frames.length-1);
    }
    step(delta){const n=this.animation?.frames.length||0;if(!n||!Number.isFinite(delta))return false;const i=this.index+Math.trunc(delta);return this.seek(this.loop?((i%n)+n)%n:i);}
    update(milliseconds) {
      if(this.finished||!this.frame||!Number.isFinite(milliseconds)||milliseconds<=0)return {finished:this.finished,loops:0};
      let loops=0, remaining=milliseconds*this.rate;
      // Skip entire cycles for long updates without losing elapsed time.
      if(this.loop&&remaining>=this.duration){loops=Math.floor(remaining/this.duration);remaining%=this.duration;}
      this.elapsed+=remaining;
      while(this.elapsed>=this.frame.duration){
        this.elapsed-=this.frame.duration;
        if(this.index+1<this.animation.frames.length)this.index++;
        else if(this.loop){this.index=0;loops++;}
        else{this.finished=true;this.elapsed=this.frame.duration;break;}
      }
      return {finished:this.finished,loops};
    }
    bounds(x,y,facing=1,scale=1,visible=false){
      if(!this.frame)return null;
      const f=this.frame,k=scale*this.scaleMultiplier,side=facing<0?-1:1;
      const [rx,ry,rw,rh]=visible&&f.alphaBounds?f.alphaBounds:[0,0,f.bitmap.width,f.bitmap.height];
      const px=Math.round(x),py=Math.round(y),a=px+side*(rx-f.pivot[0])*k,b=px+side*(rx+rw-f.pivot[0])*k;
      return {x:Math.min(a,b),y:py+(ry-f.pivot[1])*k,w:Math.abs(b-a),h:rh*k,pivotX:px,pivotY:py};
    }
    draw(ctx,x,y,facing=1,scale=1,body=null){
      if(drawBase(this,ctx,x,y,facing,scale,body))return;
      if(!this.frame)return;
      const {bitmap,pivot}=this.frame,normalized=scale*this.scaleMultiplier;
      ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale((facing<0?-1:1)*normalized,normalized);
      ctx.imageSmoothingEnabled=false;ctx.drawImage(bitmap,-pivot[0],-pivot[1]);
      if(this.form&&this.animation.eyeOverlay&&this.frame.rageEyes){ctx.fillStyle="#ee2835";for(const [ex,ey] of this.frame.rageEyes)ctx.fillRect(ex-pivot[0],ey-pivot[1],1,1);}
      ctx.restore();
    }
  }
  global.Animator=Animator;
})(window);
