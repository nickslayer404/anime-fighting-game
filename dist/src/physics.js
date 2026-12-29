(function(global){
  "use strict";
  // Logical world dimensions are independent of CSS and device pixel ratio.
  const ARENA=Object.freeze({width:1200,height:625,ground:520,minX:64,maxX:1136});
  const STEP=1/120,EPS=1e-8;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const approach=(value,target,amount)=>value<target?Math.min(value+amount,target):Math.max(value-amount,target);
  const overlap=(a,b)=>a.left<b.right-EPS&&a.right>b.left+EPS&&a.top<b.bottom-EPS&&a.bottom>b.top+EPS;
  const REQUIRED=['walkSpeed','runSpeed','dashSpeed','dashDuration','doubleTapWindow','acceleration','deceleration','airAcceleration','airDeceleration','airSpeed','jumpHeight','gravity','jumpBuffer','landingDuration','pushWidth','standingHeight','crouchHeight'];
  function validate(character){
    const c=character.movement;
    if(!c||REQUIRED.some(key=>!Number.isFinite(c[key])||c[key]<=0))throw new Error('Movement manifest is incomplete: '+character.id);
    if(c.crouchHeight>c.standingHeight)throw new Error('Invalid crouch height: '+character.id);
    for(const id of ['idle','walk','run','jump'])if(!character.animations[id]?.frames.length)throw new Error('Missing movement animation: '+character.id+' '+id);
    for(const key of ['crouchPose','landingPose']){
      const p=c[key];if(!p||!Number.isInteger(p.frame)||!character.animations[p.animation]?.frames[p.frame])throw new Error('Missing authored '+key+' for '+character.id);
    }
    if(!character.animations[c.dashAnimation]?.frames.length)throw new Error('Missing dash fallback animation: '+character.id);
    return c;
  }
  class MovementInput {
    constructor(){this.clear();}
    clear(){this.held=new Set();this.lastDirection=0;this.lastTap=-Infinity;this.dash=0;this.jump=false;}
    set(action,down,time,window){
      if(!['left','right','jump','crouch'].includes(action))return;
      if(!down){this.held.delete(action);return;}
      if(this.held.has(action))return; // Browser repeats are not new taps.
      this.held.add(action);
      if(action==='jump')this.jump=true;
      const dir=action==='left'?-1:action==='right'?1:0;
      if(dir){
        if(dir===this.lastDirection&&time-this.lastTap<=window+EPS){this.dash=dir;this.lastTap=-Infinity;this.lastDirection=0;}
        else{this.lastDirection=dir;this.lastTap=time;}
      }
    }
    take(){
      const intent={horizontal:Number(this.held.has('right'))-Number(this.held.has('left')),crouch:this.held.has('crouch'),jump:this.jump,dash:this.dash};
      this.jump=false;this.dash=0;return intent;
    }
  }
  class PhysicsFighter {
    constructor(character,world,index,x){
      this.character=character;this.config=validate(character);this.world=world;this.index=index;this.animator=new global.Animator(character);this.input=new MovementInput();this.spawn=x;
      this.reset();
    }
    reset(){
      this.x=this.spawn;this.y=this.world.ground;this.previousX=this.x;this.previousY=this.y;
      this.vx=0;this.vy=0;this.grounded=true;this.facing=this.index===0?1:-1;this.crouching=false;
      this.dashRemaining=0;this.dashDirection=0;this.runDirection=0;this.jumpRemaining=0;this.flightTime=0;this.flightDuration=0;this.landingRemaining=0;
      this.state='idle';this.relative='neutral';this.lastHorizontal=0;this.blocked=false;this.input.clear();
      this.animator.setRate(1);this.animator.play('idle',{restart:true,loop:null});
    }
    get halfWidth(){return this.config.pushWidth/2;}
    get bodyHeight(){return this.crouching?this.config.crouchHeight:this.config.standingHeight;}
    get box(){return {left:this.x-this.halfWidth,right:this.x+this.halfWidth,top:this.y-this.bodyHeight,bottom:this.y};}
    startJump(){
      const c=this.config;const launch=Math.sqrt(2*c.gravity*c.jumpHeight);
      this.grounded=false;this.crouching=false;this.vy=-launch;this.flightTime=0;this.flightDuration=2*launch/c.gravity;this.jumpRemaining=0;
      this.dashRemaining=0;this.landingRemaining=0;this.runDirection=0;
    }
    integrate(dt,intent,policy={}){
      // Optional external control policy. Movement mode supplies none.
      if(policy.lockInput){intent={horizontal:0,crouch:false,jump:false,dash:0};this.jumpRemaining=0;this.runDirection=0;this.dashRemaining=0;}
      if(policy.horizontalOnly){intent={...intent,crouch:false,jump:false,dash:0};this.jumpRemaining=0;this.runDirection=0;this.dashRemaining=0;}
      const c=this.config,w=this.world,h=intent.horizontal,speed=policy.speedScale??1,accel=policy.accelerationScale??1;
      this.previousX=this.x;this.previousY=this.y;this.blocked=false;this.lastHorizontal=h;
      this.landingRemaining=Math.max(0,this.landingRemaining-dt);
      this.jumpRemaining=Math.max(0,this.jumpRemaining-dt);
      if(intent.jump)this.jumpRemaining=c.jumpBuffer;
      if(!h||h!==this.runDirection)this.runDirection=0;
      if(this.grounded&&this.jumpRemaining>EPS)this.startJump();
      // Dash is grounded only; holding the second tap becomes run after the burst.
      if(this.grounded&&!intent.crouch&&intent.dash&&(h===0||h===intent.dash)){
        this.dashDirection=intent.dash;this.dashRemaining=c.dashDuration;this.runDirection=h===intent.dash?intent.dash:0;
        this.vx=intent.dash*c.dashSpeed*speed;
      }
      if(this.grounded){
        if(intent.crouch){this.dashRemaining=0;this.runDirection=0;}
        this.crouching=!!intent.crouch&&this.dashRemaining<=EPS;
        if(this.dashRemaining>EPS){
          this.vx=this.dashDirection*c.dashSpeed*speed;
          this.dashRemaining=Math.max(0,this.dashRemaining-dt);
        }else{
          const target=this.crouching?0:h*(this.runDirection===h&&h?c.runSpeed:c.walkSpeed)*speed;
          const reducing=!target||Math.sign(target)!==Math.sign(this.vx)||Math.abs(target)<Math.abs(this.vx);
          this.vx=approach(this.vx,target,(policy.friction??(reducing?c.deceleration:c.acceleration)*accel)*dt);
        }
        this.y=w.ground;this.vy=0;
      }else{
        this.crouching=false;this.dashRemaining=0;this.runDirection=0;
        this.vx=approach(this.vx,h*c.airSpeed*speed,(policy.airFriction??(h?c.airAcceleration:c.airDeceleration)*accel)*dt);
        this.y+=this.vy*dt+.5*c.gravity*dt*dt;this.vy+=c.gravity*dt;this.flightTime+=dt;
        if(this.y>=w.ground&&this.vy>=0){
          this.y=w.ground;this.vy=0;this.grounded=true;this.landingRemaining=c.landingDuration;
          this.crouching=!!intent.crouch;
        }
      }
      this.x+=this.vx*dt;this.clampToArena();
    }
    clampToArena(){
      const left=this.world.minX+this.halfWidth,right=this.world.maxX-this.halfWidth;
      if(this.x<left){this.x=left;if(this.vx<0){this.vx=0;this.dashRemaining=0;this.blocked=true;}}
      if(this.x>right){this.x=right;if(this.vx>0){this.vx=0;this.dashRemaining=0;this.blocked=true;}}
    }
    pose(id,frame,form=null){
      if(this.animator.current!==id||this.animator.form!==form)this.animator.play(id,{form,restart:true,loop:false});
      this.animator.setLoop(false);this.animator.seek(frame);
    }
    animate(dt,policy={}){
      const c=this.config,a=this.animator;
      // Form art is a visual override, never a change to movement or collisions.
      const form=policy.form||null,variant=id=>form&&a.has(id,form)?form:null;
      const direction=Math.abs(this.vx)>1?Math.sign(this.vx):this.lastHorizontal;
      this.relative=direction===0?'neutral':direction===this.facing?'forward':'backward';
      if(!this.grounded){
        this.state=this.vy<0?'jump':'fall';
        const t=clamp(this.flightTime/this.flightDuration,0,.999);
        if(form&&this.character.forms?.[form]?.authoredAir&&variant(this.state)){const id=this.state,count=this.character.forms[form].animations[id].frames.length;const progress=id==='jump'?Math.min(.999,t*2):Math.max(0,Math.min(.999,t*2-1));this.pose(id,Math.floor(progress*count),form);return;}
        if(variant('jump')){const count=this.character.forms[form].animations.jump.frames.length;this.pose('jump',Math.floor(t*count),form);return;}
        if(c.authoredAir&&a.has(this.state)){
          const id=this.state,count=this.character.animations[id].frames.length;
          const progress=id==='jump'?Math.min(.999,t*2):Math.max(0,Math.min(.999,t*2-1));
          this.pose(id,Math.floor(progress*count));return;
        }
        const count=this.character.animations.jump.frames.length;
        const first=count>2?1:0,last=count>2?count-2:count-1;
        this.pose('jump',first+Math.min(last-first,Math.floor(t*(last-first+1))));return;
      }
      if(this.landingRemaining>EPS){
        this.state='landing';
        if(variant('landing')){if(a.current!=='landing'||a.form!==form)a.play('landing',{form,restart:true,loop:false});a.setRate(1);a.update(dt*1000);return;}
        if(c.authoredAir&&a.has('landing')){
          if(a.current!=='landing')a.play('landing',{restart:true,loop:false});
          a.setRate(1);a.update(dt*1000);return;
        }
        this.pose(c.landingPose.animation,c.landingPose.frame);return;
      }
      if(this.crouching){
        this.state='crouch';
        if(variant('crouch')){
          const last=this.character.forms[form].animations.crouch.frames.length-1,hold=Math.max(0,last-1);
          if(a.current!=='crouch'||a.form!==form||a.index===last||a.finished)a.play('crouch',{form,restart:true,loop:false});
          a.setRate(1);if(a.index<hold)a.update(dt*1000);if(a.index>hold)a.seek(hold);return;
        }
        if(c.authoredCrouch&&a.has('crouch')){if(a.current!=='crouch'||a.form!==null)a.play('crouch',{restart:true,loop:false});a.setRate(1);a.update(dt*1000);return;}
        this.pose(c.crouchPose.animation,c.crouchPose.frame);return;
      }
      // Finish authored landing / crouch-release only while stationary. New
      // movement, attacks, or expiration interrupt immediately (no extra lock).
      if(form&&a.form===form&&!this.lastHorizontal&&Math.abs(this.vx)<=8&&!a.finished){
        if(a.current==='landing'){this.state='idle';a.setRate(1);a.update(dt*1000);return;}
        if(a.current==='crouch'){this.state='idle';const last=a.animation.frames.length-1;if(a.index<last)a.seek(last);a.setRate(1);a.update(dt*1000);return;}
      }
      if(c.authoredCrouch&&a.current==='crouch'&&!this.lastHorizontal&&Math.abs(this.vx)<=8&&a.position>dt*1000){this.state='idle';a.seekTime(a.position-dt*1000);return;}
      let id='idle',rate=1;
      if(this.dashRemaining>EPS){this.state='dash';id=c.dashAnimation;rate=1.65;}
      else if(Math.abs(this.vx)>8||this.lastHorizontal){
        const running=this.lastHorizontal&&this.runDirection===this.lastHorizontal;
        this.state=running?'run':'walk';id=this.state;rate=this.character.animations[id].playbackRate||1;
      }else this.state='idle';
      const phase=['walk','run'].includes(a.current)&&['walk','run'].includes(id);
      const selectedForm=variant(id);
      if(a.current!==id||a.form!==selectedForm)a.play(id,{form:selectedForm,restart:true,preservePhase:phase,loop:null});else a.setLoop(null);
      a.setRate(rate*(id==='idle'?1:policy.speedScale??1));a.update(dt*1000);
    }
    snapshot(){
      return {id:this.character.id,x:this.x,y:this.y,vx:this.vx,vy:this.vy,facing:this.facing,grounded:this.grounded,crouching:this.crouching,state:this.state,relative:this.relative,animation:this.animator.current,form:this.animator.form,frame:this.animator.index,box:this.box,blocked:this.blocked};
    }
  }
  class PhysicsArena {
    constructor(characters,options={}){
      if(characters.length!==2)throw new Error('Movement test requires two characters.');
      const {spawnPositions,...geometry}=options;this.world={...ARENA,...geometry};
      const spawns=spawnPositions||[this.world.width*.32,this.world.width*.68];
      this.players=[new PhysicsFighter(characters[0],this.world,0,spawns[0]),new PhysicsFighter(characters[1],this.world,1,spawns[1])];
      if(this.players[0].config.pushWidth+this.players[1].config.pushWidth>this.world.maxX-this.world.minX)throw new Error('Arena too narrow for collision boxes.');
      this.reset();
    }
    reset(){this.time=0;this.accumulator=0;for(const p of this.players){p.reset();p.clampToArena();}this.resolve();this.face();}
    clearInputs(){for(const p of this.players){p.input.clear();p.runDirection=0;p.dashRemaining=0;p.jumpRemaining=0;}}
    input(index,action,down){const p=this.players[index];if(p)p.input.set(action,down,this.time,p.config.doubleTapWindow);}
    advance(ms){
      // Drop excess time on a long/suspended frame so the simulation does not teleport.
      this.accumulator+=clamp(Number(ms)||0,0,250)/1000;
      while(this.accumulator+EPS>=STEP){this.accumulator-=STEP;this.step(STEP);this.time+=STEP;}
    }
    step(dt,policies=[]){
      for(const p of this.players)p.integrate(dt,p.input.take(),policies[p.index]||{});
      this.resolve();this.face();
      for(const p of this.players){
        const policy=policies[p.index]||{};
        if(policy.facing===1||policy.facing===-1)p.facing=policy.facing;
        if(!policy.skipAnimation)p.animate(dt,policy);
      }
    }
    resolve(){
      const [a,b]=this.players;
      if(!overlap(a.box,b.box))return;
      // Resolve body pushboxes horizontally. A fighter whose vertical interval is
      // clear can cross above the other; preserve side order on contact.
      const current=a.x-b.x,previous=a.previousX-b.previousX;
      let left=current<-EPS?a:current>EPS?b:previous<=0?a:b;
      const right=left===a?b:a;
      const depth=left.box.right-right.box.left;
      if(depth<=EPS)return;
      const roomLeft=left.x-(this.world.minX+left.halfWidth),roomRight=(this.world.maxX-right.halfWidth)-right.x;
      let pushLeft=Math.min(depth/2,Math.max(0,roomLeft)),pushRight=Math.min(depth-pushLeft,Math.max(0,roomRight));
      pushLeft+=Math.min(depth-pushLeft-pushRight,Math.max(0,roomLeft-pushLeft));
      left.x-=pushLeft;right.x+=pushRight;
      // If approaching, cancel inward velocity and dash rather than tunneling.
      if(left.vx>0){left.vx=0;left.dashRemaining=0;left.blocked=true;}
      if(right.vx<0){right.vx=0;right.dashRemaining=0;right.blocked=true;}
      left.clampToArena();right.clampToArena();
    }
    face(){const [a,b]=this.players;if(Math.abs(a.x-b.x)>EPS){a.facing=a.x<b.x?1:-1;b.facing=-a.facing;}}
    snapshot(){return {time:this.time,world:{...this.world},players:this.players.map(p=>p.snapshot()),overlap:overlap(this.players[0].box,this.players[1].box)};}
  }
  global.PhysicsArena=PhysicsArena;global.PhysicsFighter=PhysicsFighter;global.MovementInput=MovementInput;
  global.PhysicsGeometry={ARENA,STEP,overlap};
})(window);
