(function(global){
  "use strict";
  const LOCOMOTION=new Set(['idle','walk','run']);
  // Input-independent animation state machine. Training preview and combat can
  // both issue requests/intent. Only the data manifest owns the sprite timing.
  class FighterMotion {
    constructor(animator,options={}){
      this.animator=animator;
      this.ground=options.ground??416;this.center=options.center??480;
      this.speeds={walk:195,run:390,air:240,...options.speeds};
      this.reset();
    }
    get state(){return this.animator.current;}
    get kind(){return this.animator.animation?.kind||(LOCOMOTION.has(this.state)?'locomotion':this.state==='jump'?'airborne':this.state==='block'?'guard':'attack');}
    get locked(){return !['locomotion','guard'].includes(this.kind)&&!this.animator.finished;}
    reset(){
      this.x=this.center;this.y=this.ground;this.facing=1;this.manual=null;this.buffer=null;
      this.animator.setRate(1);this.animator.play('idle',{restart:true,loop:null});
    }
    request(id,{force=false,manual=false}={}){
      if(!this.animator.has(id))return false;
      if(!force&&this.locked&&!['hit','victory','idle'].includes(id)){
        // A single short input buffer near the end of one-shot moves.
        if(this.animator.progress>=.65)this.buffer=id;
        return false;
      }
      this.manual=manual&&['walk','run'].includes(id)?id:null;
      this.buffer=null;this.y=this.ground;
      this.animator.play(id,{restart:true,loop:null});
      return true;
    }
    moveState(id){
      if(this.state===id)return;
      const phase=['walk','run'].includes(this.state)&&['walk','run'].includes(id);
      this.animator.play(id,{preservePhase:phase,loop:null});
    }
    update(dt,{horizontal=0,running=false}={}){
      dt=Math.max(0,Math.min(100,Number(dt)||0));
      if(horizontal&&(!this.locked||this.kind==='airborne'))this.facing=horizontal<0?-1:1;
      if(!this.locked){
        const movement=horizontal?(running?'run':'walk'):this.manual;
        if(movement&&this.animator.has(movement)){this.moveState(movement);this.x+=this.facing*this.speeds[movement]*dt/1000;}
        else if(LOCOMOTION.has(this.state))this.moveState('idle');
      }else if(this.kind==='airborne')this.x+=horizontal*this.speeds.air*dt/1000;
      this.animator.setRate(this.animator.animation?.playbackRate||1);
      const result=this.animator.update(dt);
      if(this.kind==='airborne'){
        const t=Math.max(0,Math.min(1,(this.animator.progress-.12)/.76));
        this.y=this.ground-4*t*(1-t)*100;
      }
      if(result.finished){
        this.y=this.ground;if(horizontal)this.facing=horizontal<0?-1:1;const next=this.buffer||(horizontal?(running?'run':'walk'):'idle');
        this.buffer=null;this.animator.play(this.animator.has(next)?next:'idle',{restart:true,loop:null});
      }
    }
  }
  global.FighterMotion=FighterMotion;
})(window);
