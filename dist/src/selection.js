(function(global){
  "use strict";
  const RANDOM='@random',INTRO_MS=1450;
  // Pure, independently testable selection and match lifecycle.
  class SelectionSession{
    constructor(registry,{rng=Math.random,introMs=INTRO_MS}={}){this.registry=registry;this.rng=rng;this.introMs=introMs;this.open();}
    open(ids=this.registry.defaults(),mode='local',difficulty=this.difficulty||'normal',dummy=this.dummy||'manual'){
      const defaults=this.registry.defaults();
      this.players=[0,1].map(i=>{const id=this.registry.isPlayable(ids[i])?ids[i]:defaults[i];return {choice:id,preview:id,resolved:null,confirmed:false,form:null};});
      this.mode=Object.hasOwn(global.GAME_MODES,mode)?mode:'local';this.difficulty=Object.hasOwn(global.CPU_DIFFICULTIES,difficulty)?difficulty:'normal';this.dummy=Object.hasOwn(global.TRAINING_DUMMIES,dummy)?dummy:'manual';this.phase='selection';this.elapsed=0;this.result=null;
    }
    get options(){return [...this.registry.ids,RANDOM];}
    get ready(){return this.phase==='selection'&&this.players.every(p=>p.confirmed);}
    choose(i,id){
      const p=this.players[i];if(this.phase!=='selection'||!p||p.confirmed||!this.options.includes(id))return false;
      p.choice=id;p.form=null;if(id!==RANDOM)p.preview=id;return true;
    }
    move(i,delta){const p=this.players[i],opts=this.options;if(!p)return false;return this.choose(i,opts[(opts.indexOf(p.choice)+delta+opts.length)%opts.length]);}
    confirm(i){
      const p=this.players[i];if(this.phase!=='selection'||!p||p.confirmed)return false;
      p.resolved=p.choice===RANDOM?this.registry.random(this.rng):p.choice;
      if(p.preview!==p.resolved)p.form=null;p.preview=p.resolved;p.confirmed=true;return true;
    }
    cancel(i){
      const p=this.players[i];if(this.phase!=='selection'||!p||!p.confirmed)return false;
      p.resolved=null;p.confirmed=false;return true;
    }
    setMode(mode){if(this.phase!=='selection'||!Object.hasOwn(global.GAME_MODES,mode))return false;this.mode=mode;return true;}
    setDifficulty(value){if(this.phase!=='selection'||!Object.hasOwn(global.CPU_DIFFICULTIES,value))return false;this.difficulty=value;return true;}
    setDummy(value){if(this.phase!=='selection'||!Object.hasOwn(global.TRAINING_DUMMIES,value))return false;this.dummy=value;return true;}
    start(){
      if(!this.ready)return false;
      this.result={ids:this.players.map(p=>p.resolved),mode:this.mode,difficulty:this.difficulty,dummy:this.dummy};this.phase='arena';this.elapsed=0;for(const p of this.players)p.form=null;return true;
    }
    confirmArena(id){if(this.phase!=='arena'||!id)return false;this.result.arena=id;this.phase='vs';this.elapsed=0;return true;}
    cancelArena(){if(this.phase!=='arena')return false;this.phase='selection';this.result=null;return true;}
    back(){
      if(this.phase!=='vs')return false;
      this.phase='arena';this.elapsed=0;return true;
    }
    advance(ms,skip=false){
      if(this.phase!=='vs')return null;
      this.elapsed+=Math.max(0,Math.min(Number(ms)||0,250));if(!skip&&this.elapsed<this.introMs)return null;
      this.phase='match';return {...this.result,ids:[...this.result.ids]};
    }
    snapshot(){return {phase:this.phase,mode:this.mode,difficulty:this.difficulty,dummy:this.dummy,ready:this.ready,elapsed:this.elapsed,players:this.players.map(p=>({...p})),result:this.result?{ids:[...this.result.ids],mode:this.result.mode,arena:this.result.arena}:null};}
  }
  const short=c=>c.selection?.shortName||c.name;
  // Fit the normal idle sequence at one stable scale; transformations are exclusive to the match or Animation Lab.
  function previewScale(c,width,height){
    const a=new global.Animator(c);let top=0,side=0,bottom=0;
    if(a.play('idle',{form:null,restart:true}))for(let j=0;j<a.animation.frames.length;j++){
      a.seek(j);const b=a.bounds(0,0,1,1,true);top=Math.max(top,-b.y);side=Math.max(side,Math.abs(b.x),Math.abs(b.x+b.w));bottom=Math.max(bottom,b.y+b.h);
    }
    return Math.min(c.scale*1.25,(height-44)/Math.max(1,top+bottom),(width-36)/Math.max(1,2*side));
  }
  class SelectionPreview{
    constructor(canvas,character,player,sharedFactor=null){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.character=character;this.player=player;this.animator=new global.Animator(character);this.scale=sharedFactor===null?previewScale(character,canvas.width,canvas.height):character.scale*sharedFactor;this.form=null;this.animator.play('idle',{restart:true,loop:true});}
    draw(dt=0,reduced=false){
      const c=this.ctx,w=this.canvas.width,h=this.canvas.height,x=Math.round(w/2),y=h-25;
      if(!reduced)this.animator.update(dt);
      c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false;c.save();
      c.fillStyle='#07090fc0';c.beginPath();c.ellipse(x,y+3,Math.max(18,Math.round(this.character.movement.pushWidth*.47*(this.character.shadowScale||1))),8,0,0,Math.PI*2);c.fill();
      // Small player-colored floor accent, not part of the character art.
      c.fillStyle=this.player===0?'#e95457':'#62b4ed';c.fillRect(x-25,y+11,50,2);c.restore();
      this.animator.draw(c,x,y,this.player===0?1:-1,this.scale);
    }
  }
  function thumbnail(canvas,c){
    const a=new global.Animator(c);a.play('idle',{restart:true});const b=a.bounds(0,0,1,1,true),w=canvas.width,h=canvas.height,k=Math.min((w-10)/b.w,(h-10)/b.h);
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,w,h);a.draw(ctx,w/2-(b.x+b.w/2)*k,h-5-(b.y+b.h)*k,1,k);
  }
  class SelectionView{
    constructor(root,registry,{onStart,onArena,onLab,onMovement,onPreferences,preferences,onSound=()=>{}}){
      this.root=root;this.registry=registry;this.session=new SelectionSession(registry);this.onStart=onStart;this.onArena=onArena;this.preferences=preferences;this.sound=onSound;this.$=id=>document.getElementById(id);
      const cv=this.$('select-preview-1');this.previewFactor=Math.min(...registry.available.map(c=>previewScale(c,cv.width,cv.height)/c.scale));
      this.previews=[null,null];this.tiles=[new Map(),new Map()];
      for(const i of [0,1]){
        const n=i+1,list=this.$('select-roster-'+n);
        for(const entry of registry.entries.values()){
          const c=entry.character||entry.config,btn=document.createElement('button');btn.type='button';btn.className='select-tile';btn.dataset.pick=c.id;btn.disabled=!entry.playable;btn.setAttribute('aria-label','P'+n+' · '+c.name);
          if(entry.playable){const cv=document.createElement('canvas');cv.width=90;cv.height=85;cv.setAttribute('aria-hidden','true');thumbnail(cv,c);btn.append(cv);}
          const name=document.createElement('span');name.textContent=short(c);btn.append(name);if(!entry.playable)btn.title=entry.error||'Unavailable';
          btn.addEventListener('click',()=>{this.choose(i,c.id);});list.append(btn);this.tiles[i].set(c.id,btn);
        }
        const random=document.createElement('button');random.type='button';random.className='select-tile random-tile';random.dataset.pick=RANDOM;
        const mark=document.createElement('strong');mark.textContent='?';const label=document.createElement('span');label.textContent='Random';random.append(mark,label);
        random.setAttribute('aria-label','P'+n+' · Random Character');random.addEventListener('click',()=>{this.choose(i,RANDOM);});list.append(random);this.tiles[i].set(RANDOM,random);
        // Keep one clearly unavailable expansion slot; never create a fictional character.
        const future=document.createElement('div');future.className='select-tile future-tile';future.setAttribute('aria-label','Κενή θέση για μελλοντικό χαρακτήρα');const plus=document.createElement('strong');plus.textContent='+';const futureLabel=document.createElement('span');futureLabel.textContent='Soon';future.append(plus,futureLabel);list.append(future);
        this.$('select-confirm-'+n).addEventListener('click',()=>{if(this.session.confirm(i)){this.sound('confirm');this.sync();}});
        this.$('select-cancel-'+n).addEventListener('click',()=>{if(this.session.cancel(i)){this.sound('back');this.sync();}});
      }
      if(global.FighterControls)this.controls=new global.FighterControls(this);
      else {
        for(const id of Object.keys(global.GAME_MODES))this.$('select-'+id).addEventListener('click',()=>{if(this.session.mode!==id&&this.session.setMode(id)){this.sound('navigation');this.sync();}});
        this.$('select-difficulty').addEventListener('change',e=>{if(this.session.difficulty!==e.target.value&&this.session.setDifficulty(e.target.value)){this.sound('confirm');this.sync();}});
        this.$('select-dummy').addEventListener('change',e=>{if(this.session.dummy!==e.target.value&&this.session.setDummy(e.target.value)){this.sound('confirm');this.sync();}});
        this.$('select-start').addEventListener('click',()=>this.start());
      }
      this.$('vs-skip').addEventListener('click',()=>this.skip());
      this.$('vs-back').addEventListener('click',()=>{if(this.session.back()){this.sound('back');this.onArena();}});
      if(!this.controls) {
        this.$('select-lab').addEventListener('click',()=>{this.sound('confirm');onLab(this.session.players[0].preview);});
        this.$('select-movement').addEventListener('click',()=>{this.sound('confirm');onMovement();});
        for(const [id,key] of [['select-reduced-motion','reducedMotion'],['select-reduced-flash','reducedFlash']])this.$(id).addEventListener('change',e=>{onPreferences(key,e.target.checked);this.sound('confirm');this.sync();});
      }
      this.sync();
    }
    open(ids,mode,difficulty,dummy){this.session.open(ids,mode,difficulty,dummy);this.controls?.reset();this.root.hidden=false;this.sync();}
    choose(i,id){const old=this.session.players[i].choice;if(this.session.choose(i,id)){if(old!==id)this.sound('navigation');this.sync();}}
    start(notify=true){if(this.session.start()){if(notify)this.sound('confirm');this.onArena();}}
    skip(){if(this.session.phase==='vs'){this.sound('confirm');this.tick(0,true);}}
    beginVS(id,name){if(this.session.confirmArena(id)){this.root.hidden=false;this.sync();this.$('vs-stage-name').textContent=name;this.$('vs-skip').focus({preventScroll:true});}}
    tick(dt,skip=false){
      const result=this.session.advance(dt,skip);
      if(result){this.onStart(result);return;}
      if(this.session.phase==='match')return;
      for(const p of this.previews)p?.draw(dt,this.preferences().reducedMotion);
    }
    sync(){
      const s=this.session,vs=s.phase==='vs',prefs=this.preferences();
      this.root.classList.toggle('vs-active',vs);this.root.classList.toggle('reduce-motion',prefs.reducedMotion);this.root.classList.toggle('reduce-flash',prefs.reducedFlash);
      const types=global.controllerTypes(s.mode,s.dummy);
      this.$('vs-stage-name').hidden=!vs;this.$('versus-actions').hidden=!vs;
      if(this.controls)this.controls.sync(vs);
      else {
        this.$('selection-title').textContent=vs?'VERSUS':'SELECT YOUR FIGHTERS';
        this.$('selection-subtitle').textContent=vs?global.GAME_MODES[s.mode]+(global.controllerTypes(s.mode,s.dummy).includes('cpu')?' · '+s.difficulty.toUpperCase():''):'Διάλεξε χαρακτήρα για κάθε παίκτη.';
        this.$('vs-stage-name').hidden=!vs;this.$('selection-tools').hidden=vs;this.$('selection-bottom').hidden=vs;this.$('versus-actions').hidden=!vs;
        for(const id of Object.keys(global.GAME_MODES))this.$('select-'+id).setAttribute('aria-pressed',String(s.mode===id));
        const types=global.controllerTypes(s.mode,s.dummy);this.$('select-difficulty-control').hidden=!types.includes('cpu');this.$('select-difficulty').value=s.difficulty;this.$('select-dummy-control').hidden=s.mode!=='training';this.$('select-dummy').value=s.dummy;
        this.$('select-reduced-motion').checked=prefs.reducedMotion;this.$('select-reduced-flash').checked=prefs.reducedFlash;
        this.$('select-start').disabled=!s.ready;this.$('select-ready').textContent=vs?'':s.ready?'Και οι δύο παίκτες είναι έτοιμοι.':s.players.filter(p=>p.confirmed).length+' / 2 παίκτες έτοιμοι';
      }
      for(const [i,p] of s.players.entries()){
        const n=i+1,c=this.registry.get(p.preview),data=c.selection||{};
        this.$('select-name-'+n).textContent=p.choice===RANDOM&&!p.confirmed?'Random Character':c.name;
        if(this.controls)this.$('select-type-'+n).textContent=c.role||'';
        this.$('select-style-'+n).textContent=p.choice===RANDOM&&!p.confirmed?'Preview: '+c.name:(data.fightingStyle||c.role);
        this.$('select-special-'+n).textContent=c.abilities?.special?.name||'—';
        this.$('select-ultimate-'+n).textContent=c.abilities?.ultimate?.name||'—';
        if(!this.controls)this.$('select-controller-'+n).textContent=types[i]==='cpu'?'CPU '+n+' · '+s.difficulty.toUpperCase():types[i]==='human'?'PLAYER '+n:'DUMMY · '+types[i].toUpperCase();
        this.$('select-status-'+n).textContent=vs?'READY':p.confirmed?(this.controls?'✓ READY':'LOCKED IN'):'SELECTING';
        this.$('select-panel-'+n).classList.toggle('locked',p.confirmed);
        this.$('select-controls-'+n).hidden=vs;this.$('select-roster-'+n).hidden=vs;
        this.$('select-confirm-'+n).disabled=p.confirmed;this.$('select-cancel-'+n).disabled=!p.confirmed;
        for(const [id,btn] of this.tiles[i]){btn.classList.toggle('picked',p.choice===id);btn.setAttribute('aria-pressed',String(p.choice===id));btn.disabled=p.confirmed||(id!==RANDOM&&!this.registry.isPlayable(id));}
        if(this.previews[i]?.character!==c)this.previews[i]=new SelectionPreview(this.$('select-preview-'+n),c,i,this.previewFactor);
        this.previews[i].draw(0,true);
        this.$('select-preview-'+n).setAttribute('aria-label',c.name+' · Normal');
      }
      if(this.controls&&s.ready)this.start(false);
    }
    key(e){
      if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select'))return false;
      const key=/^Key[A-Z]$/.test(e.code||'')?e.code.slice(3).toLowerCase():e.key.toLowerCase(),s=this.session;
      if(s.phase==='vs'){
        if(key==='escape'){e.preventDefault();if(!e.repeat&&s.back()){this.sound('back');this.onArena();}return true;}
        if(key==='enter'){e.preventDefault();if(!e.repeat)this.skip();return true;}
        return false;
      }
      const actions={a:()=>s.move(0,-1),d:()=>s.move(0,1),f:()=>s.confirm(0),g:()=>s.cancel(0),arrowleft:()=>s.move(1,-1),arrowright:()=>s.move(1,1),j:()=>s.confirm(1),k:()=>s.cancel(1)};
      if(key==='enter'&&s.ready){e.preventDefault();if(!e.repeat)this.start();return true;}
      if(key==='escape'){e.preventDefault();if(!e.repeat){const first=s.cancel(0),second=s.cancel(1);if(first||second)this.sound('back');this.sync();}return true;}
      if(actions[key]){e.preventDefault();if(!e.repeat&&actions[key]()){this.sound(['f','j'].includes(key)?'confirm':['g','k'].includes(key)?'back':'navigation');this.sync();}return true;}return false;
    }
  }
  global.SelectionSession=SelectionSession;global.SelectionPreview=SelectionPreview;global.SelectionView=SelectionView;global.SelectionRandom=RANDOM;
})(window);
