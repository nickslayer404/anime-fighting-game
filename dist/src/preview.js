(function(){
  "use strict";
  const $ = id=>document.getElementById(id);
  const canvas=$('canvas'), ctx=canvas.getContext('2d',{alpha:false});
  const W=canvas.width,H=canvas.height,GROUND=416;
  const backdrop=document.createElement('canvas');backdrop.width=W;backdrop.height=H;
  const keys=new Set();
  const movementKeys=new Set(['a','d','arrowleft','arrowright','shift']);
  const duelKeys={a:[0,'left'],d:[0,'right'],w:[0,'jump'],s:[0,'crouch'],arrowleft:[1,'left'],arrowright:[1,'right'],arrowup:[1,'jump'],arrowdown:[1,'crouch']};
  const combatKeys={e:[0,'powerStrike'],o:[1,'powerStrike'],f:[0,'punch'],g:[0,'kick'],h:[0,'block'],j:[1,'punch'],k:[1,'kick'],l:[1,'block'],r:[0,'heavy'],t:[0,'ultimate'],u:[1,'heavy'],i:[1,'ultimate']};
  const actionKeys={i:'idle',' ':'jump',j:'punch',k:'kick',b:'block',l:'special',h:'hit',v:'victory'};
  const loaded=new Map();
  const audio=new window.GameAudio();
  const combatHUD=new window.CombatHUD(document,event=>audio.effect(event));
  const uiSound=kind=>audio.ui(kind);
  let lastAudioState=null;
  const mix={music:'Music',sfx:'SFX & Announcer'};
  const previous={music:.4,sfx:.65};
  function remember(k,v){
    if(!v)return;
    previous[k]=v;
    try{localStorage.setItem('ga.last.'+k,String(v));}catch{}
  }
  for(const k of Object.keys(mix)){
    try{const saved=Number(localStorage.getItem('ga.last.'+k));if(saved>0&&saved<=1)previous[k]=saved;}catch{}
    if(audio.settings.muted){remember(k,audio.settings[k]);audio.set(k,0);}
  }
  if(audio.settings.muted)audio.set('muted',false);
  function syncAudio(){
    const a=audio.snapshot(),percent=Math.round(a.master*100),silent=!percent||(!a.music&&!a.sfx);
    $('master-volume').value=String(percent);
    $('master-value').textContent=percent+'%';
    $('global-mute-icon').textContent=silent?'🔇':'🔊';
    const label='Music '+Math.round(a.music*100)+'%, SFX & Announcer '+Math.round(a.sfx*100)+'%';
    $('global-mute').setAttribute('aria-label',label);$('global-mute').title=label;
    $('global-mute').classList.toggle('is-muted',silent);
    for(const k of Object.keys(mix)){
      const n=Math.round(a[k]*100),b=$('quick-'+k+'-mute');
      for(const prefix of ['','quick-']){
        $(prefix+k+'-volume').value=String(n);
        if(prefix)$(prefix+k+"-volume").style.setProperty?.("--level",n+"%");
        $(prefix+k+'-value').textContent=n+'%';
      }
      b.textContent=n?'🔊':'🔇';
      b.title=(n?'Mute ':'Unmute ')+mix[k];
      b.setAttribute('aria-pressed',String(!n));
    }
    $('audio-track').textContent=a.musicScene==='menu'||(a.menu.wanted&&!a.playing)?a.menu.track:a.track;
    const readyStatus=a.menu.wanted&&!a.playing?a.menu.status:a.status;const status=a.context==='locked'?'Κάνε κλικ ή πάτησε πλήκτρο για ενεργοποίηση ήχου.':readyStatus==='unavailable'?'Το soundtrack δεν είναι διαθέσιμο.':readyStatus==='loading'?'Φόρτωση μουσικής…':(a.fading||a.menu.fading)?'Fade out':(a.playing||a.menu.playing)?'Playback · Loop':'Έτοιμο';if($('audio-status').textContent!==status)$('audio-status').textContent=status;
  }
  let volumePanelOpen=false,swallowVolumeClick=false;
  function setVolumePanel(open,{restoreFocus=false}={}){
    volumePanelOpen=!!open;$('master-volume-panel').hidden=!volumePanelOpen;
    $('global-mute').setAttribute('aria-expanded',String(volumePanelOpen));
    if(volumePanelOpen){$('master-volume-panel').classList.toggle('reduce-motion',reducedMotion);syncAudio();}
    else if(restoreFocus)$('global-mute').focus({preventScroll:true});
  }
  function inVolumeControl(target){return !!target?.closest?.('#global-mute,#master-volume-panel');}
  // A dismissal click must not leak into a fighter, menu choice or rematch.
  document.addEventListener?.('pointerdown',e=>{
    swallowVolumeClick=false;
    if(!volumePanelOpen||inVolumeControl(e.target))return;
    swallowVolumeClick=true;setVolumePanel(false,{restoreFocus:true});e.preventDefault();e.stopImmediatePropagation();
  },true);
  document.addEventListener?.('click',e=>{
    if(!swallowVolumeClick||e.detail===0)return;
    swallowVolumeClick=false;e.preventDefault();e.stopImmediatePropagation();
  },true);
  document.addEventListener?.('pointercancel',()=>{swallowVolumeClick=false;},true);
  function startAudioRound(){lastAudioState=null;audio.startRound();}
  function stopAudioRound(){audio.returnToMenu();lastAudioState=null;}
  const environment=true;
  let menu,labFromMenu=false,registry,selection,arenaRegistry,arenaPicker,arenaActive=false,pendingStage=null,currentStage=null,stageRenderer=null,cameraZoom=1,selectionActive=true,matchChars=[],trainingEnergyPreference=false,hasStartedMatch=false,matchMode='local',matchDifficulty='normal',trainingDummy='manual',firstLevel='normal';
  const shortName=c=>c?.selection?.shortName||c?.name||"—";
  let character,animator,motion,arena,physicsView,combat,combatView,combatDebug=false,shakeStrength=1,reducedMotion=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,reducedFlash=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,cinematic=true,mode='training',paused=false,zoom=1,labRate=1,labLoop=true,labForm=null,debug=false,physicsDebug=false,lastTime=0,toastTimer,lastStatus='';
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const labAnimations=()=>labForm&&mode==='testing'?character.forms[labForm].animations:character.animations;
  function background(ctx){
    const sky=ctx.createLinearGradient(0,0,0,GROUND);
    sky.addColorStop(0,'#1c2030'); sky.addColorStop(.7,'#292d3d'); sky.addColorStop(1,'#363746');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    // Original, abstract training environment only; character art is never redrawn.
    ctx.save();ctx.globalAlpha=.7;
    ctx.fillStyle='#212534';ctx.fillRect(0,97,W,280);
    for(let i=0;i<6;i++){
      const left=i*164-10;
      ctx.fillStyle='#1b1e2b';ctx.fillRect(left,104,155,255);
      ctx.strokeStyle='#353a49';ctx.strokeRect(left,104,155,255);
      ctx.fillStyle='#262a3a';ctx.fillRect(left+12,116,131,227);
      ctx.fillStyle='#2e3444';ctx.fillRect(left+15,118,125,3);
      ctx.fillStyle='#383d4b';ctx.fillRect(left+75,121,2,219);
    }
    ctx.restore();
    // Metal light rails; an open center leaves all sprite silhouettes readable.
    ctx.fillStyle='#171a25';ctx.fillRect(0,92,W,11);
    ctx.fillStyle='#373c4a';ctx.fillRect(0,92,W,2);
    ctx.fillStyle='#454b58';ctx.fillRect(0,356,W,9);
    ctx.fillStyle='#181b26';ctx.fillRect(0,366,W,7);
    for(let i=0;i<7;i++){
      ctx.fillStyle='#242937';ctx.fillRect(i*160-4,103,8,251);
      ctx.fillStyle='#3b3f4e';ctx.fillRect(i*160-4,103,2,251);
    }
    const floor=ctx.createLinearGradient(0,371,0,H);
    floor.addColorStop(0,'#373b48');floor.addColorStop(1,'#151921');
    ctx.fillStyle=floor;ctx.fillRect(0,373,W,H-373);
    ctx.strokeStyle='#4b4c58';ctx.lineWidth=1;
    for(const gy of [384,401,416,436,464,495]){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(W,gy);ctx.stroke();}
    for(let i=-11;i<12;i++){
      ctx.strokeStyle='#454854';ctx.beginPath();ctx.moveTo(W/2+i*50,373);ctx.lineTo(W/2+i*103,H);ctx.stroke();
    }
    ctx.strokeStyle='#a68b59';ctx.globalAlpha=.6;ctx.strokeRect(54,409,W-108,41);ctx.globalAlpha=1;
    // Centerline / position markers.
    ctx.fillStyle='#b19051';
    for(let i=0;i<W;i+=48){ctx.fillRect(i,416,12,2);}
    ctx.strokeStyle='#9e895f';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(W/2-13,438);ctx.lineTo(W/2+13,438);ctx.moveTo(W/2,428);ctx.lineTo(W/2,448);ctx.stroke();
    ctx.fillStyle='#10121b';ctx.fillRect(0,H-10,W,10);
  }
  // The room does not move. Render its gradients and grid once, not every frame.
  background(backdrop.getContext('2d'));
  function toast(message){
    clearTimeout(toastTimer);
    $('toast').textContent=message;$('toast').hidden=false;
    toastTimer=setTimeout(()=>$('toast').hidden=true,2600);
  }
  function duelStatus(){
    if(!arena)return;
    const state=arena.snapshot(),[a,b]=state.players;
    const f=n=>Math.round(n),label=p=>p.state.charAt(0).toUpperCase()+p.state.slice(1);
    const signature=['duel',paused,physicsDebug,a.state,a.relative,a.frame,a.facing,b.state,b.relative,b.frame,b.facing,...(physicsDebug?[f(a.x),f(a.y),f(a.vx),f(a.vy),f(b.x),f(b.y),f(b.vx),f(b.vy)]:[])].join(':');
    if(signature===lastStatus)return;lastStatus=signature;
    $('active-name').textContent=label(a);
    $('direction-status').textContent=label(b);
    $('frame-status').textContent=(a.facing===1?'→ ':'← ')+a.relative+' · '+a.animation+' #'+(a.frame+1);
    $('right-frame-status').textContent=(b.facing===1?'→ ':'← ')+b.relative+' · '+b.animation+' #'+(b.frame+1);
    $('p1-state').textContent=label(a);$('p2-state').textContent=label(b);
    for(const [id,p] of [['p1-debug',a],['p2-debug',b]]){
      const el=$(id);el.hidden=!physicsDebug;
      if(physicsDebug)el.textContent='x: '+f(p.x)+'  y: '+f(p.y)+'\nvx: '+f(p.vx)+'  vy: '+f(p.vy)+'\nbox: '+f(p.box.right-p.box.left)+' × '+f(p.box.bottom-p.box.top)+'\n'+p.animation+' · frame '+(p.frame+1)+' · '+(p.grounded?'ground':'air');
    }
    $('physics-status').textContent=state.overlap?'Σφάλμα: επικάλυψη!':'Collision boxes ενεργά · χωρίς επικάλυψη';
    $('pause-text').textContent=paused?'Αναπαραγωγή':'Παύση';$('pause-icon').textContent=paused?'▶':'Ⅱ';$('pause').setAttribute('aria-pressed',String(paused));
  }
  const abilityFeedback={energy:'Ανεπαρκής ενέργεια',busy:'Περίμενε να ολοκληρωθεί η κίνηση',cooldown:'Ability cooldown',transformed:'Ήδη ενεργή μεταμόρφωση',interrupted:'Η ενεργοποίηση διακόπηκε'};
  const tenths=v=>(Math.ceil(v*10)/10).toFixed(1);
  function abilityStatus(p,n,training,phase){
    const a=p.ability;if(!a)return;
    for(const slot of ['special','ultimate']){
      const info=a[slot],ready=info.ready&&phase==='fight',badge=$('ready-'+slot+'-'+n);
      badge.classList.toggle('ready',ready);badge.textContent=(window.controllerTypes(matchMode,trainingDummy)[n-1]==='human'?(slot==='special'?(n===1?'R':'U'):(n===1?'T':'I')):'')+' '+(slot==='special'?'SPECIAL':'ULTIMATE')+(ready?' READY':'');
      const detail=slot==='special'?(!a.heavyPhase&&a.special.remaining>0?'Cooldown · '+tenths(a.special.remaining)+'s':a.heavyPhase?a.heavyPhase.toUpperCase()+' · '+tenths(a.heavyRemaining)+'s':ready?'READY · No gauge cost':'Αναμονή'):(a.transform?'Ενεργή':ready?'ULTIMATE READY':a.energy<100?'Φόρτιση':'Αναμονή');
      $(''+slot+'-info-'+n).textContent=detail;
      const btn=$('preview-'+slot+'-'+n);btn.hidden=!training;btn.disabled=!ready||paused;
    }
    $('transform-'+n).hidden=true;
    if(a.transform){$('transform-text-'+n).textContent=a.transform.name+' · '+tenths(a.transform.remaining)+'s';$('transform-fill-'+n).style.width=(a.transform.remaining/a.transform.duration*100)+'%';}
    $('ability-state-'+n).textContent=a.feedback?abilityFeedback[a.feedback]:a.state==='activating'?'Ενεργοποίηση · '+tenths(a.cast)+'s':a.state==='returning'?'Επαναφορά · '+tenths(a.returning.remaining)+'s':a.state==='special'?(a.transform?a.transform.name+' · ':'')+a.special.name:a.transform?a.transform.name+' · '+tenths(a.transform.remaining)+'s':'Normal';
  }
  function controlLabel(i){
    const type=window.controllerTypes(matchMode,trainingDummy)[i];
    return type==='human'?'P'+(i+1):type==='cpu'?'CPU · '+(matchMode==='spectate'&&i===0?firstLevel:matchDifficulty).toUpperCase():'DUMMY · '+type.toUpperCase();
  }
  let lastControllerKey='';
  function syncControllerUI(){
    const types=window.controllerTypes(matchMode,trainingDummy);
    for(const [i,type] of types.entries()){
      const n=i+1,label=controlLabel(i);
      $('hud-controller-'+n).hidden=type==='human';$('hud-controller-'+n).textContent=type==='cpu'?'CPU':'DUMMY';$('hud-controller-'+n).setAttribute('title',label);
      $('combat-controller-'+n).textContent=label;
    }
    $('combat-mode-label').textContent=window.GAME_MODES[matchMode]||'Combat';
    $('dummy-controls').hidden=matchMode!=='training';$('training-dummy').value=trainingDummy;
    $('unlimited-health').disabled=matchMode==='cpu'||matchMode==='spectate';
  }
  // The visual timeline follows the same simulation clock as the two-second KO.
  // Animations pause with the match and reset on rematch; no extra timers.
  function syncRoundPresentation(){
    const phase=mode==='combat'?combat?.matchState:null;
    const ko=phase==='KO',results=phase==='RESULTS',ended=ko||results;
    for(const [id,hidden] of [['ko-graphic',!ko],['match-result',!results],['victory-banner',!results],['ko-overlay',!results]]){const el=$(id);if(el.hidden!==hidden)el.hidden=hidden;}
    if(!ended)return;
    const draw=combat.winner===null;
    const delay='-'+Math.min(2,combat.koTime)+'s';
    // Each CSS animation is paused and sampled at the simulation time.
    for(const id of ['ko-emblem','ko-impact','victory-banner']){const el=$(id);if(el.style.animationDelay!==delay)el.style.animationDelay=delay;}
    $('ko-prefix').hidden=!draw;
    $('match-result').setAttribute('data-outcome',draw?'draw':'winner');
    const title=draw?'DOUBLE K.O.':'VICTORY';
    const detail=draw?'Ισοπαλία':'P'+(combat.winner+1)+' · '+matchChars[combat.winner].name+' — Νικητής';
    $('ko-title').setAttribute('data-outcome',draw?'draw':'winner');
    if($('ko-title').textContent!==title)$('ko-title').textContent=title;
    if($('ko-detail').textContent!==detail)$('ko-detail').textContent=detail;
  }
  function combatStatus(){
    if(!combat)return;
    syncRoundPresentation();
    // The HUD needs neither collision geometry nor the full diagnostics snapshot.
    const s=combat,players=s.fighters.map(f=>({
      combatState:f.stateName,invulnerable:f.invulnerable>1e-8,ability:f.ability?.snapshot(s.time)
    }));
    const signature=['combat',matchMode,matchDifficulty,trainingDummy,paused,s.phase,s.announcement,Math.floor(s.time),s.winner,s.round,s.training,s.unlimitedEnergy,combatDebug,...players.flatMap(p=>[p.combatState,p.invulnerable,...(p.ability?[Math.floor(p.ability.energy+1e-8),p.ability.state,p.ability.special.ready,p.ability.ultimate.ready,tenths(p.ability.special.remaining),p.ability.heavyPhase,tenths(p.ability.heavyRemaining),tenths(p.ability.cast),tenths(p.ability.returning?.remaining??0),tenths(p.ability.transform?.remaining??0),p.ability.feedback]:[])])].join(':');
    if(signature===lastStatus)return;lastStatus=signature;
    const controllerKey=[matchMode,matchDifficulty,trainingDummy].join(':');
    if(controllerKey!==lastControllerKey){syncControllerUI();lastControllerKey=controllerKey;}
    for(const [i,p] of players.entries()){
      const n=i+1;
      abilityStatus(p,n,s.training,s.phase);
      $('combat-state-'+n).textContent=({powerStrike:'Power Strike',uppercut:'Uppercut',sweep:'Sweep',light:'Punch',heavy:'Kick',airLight:'Air Punch',airHeavy:'Air Kick',special:'Special Attack'}[p.combatState]||p.combatState)+(p.invulnerable?' · i-frame':'');
    }
    $('unlimited-energy').checked=s.unlimitedEnergy;$('unlimited-energy').disabled=!s.training;$('training-hint').hidden=!s.training;$('open-form-lab').hidden=!s.training;
    $('round-number').textContent=String(s.round);$('training-label').hidden=!s.training;
    const label=$('match-announcement');label.hidden=!s.announcement;if(label.textContent!==s.announcement)label.textContent=s.announcement;if(label.getAttribute?.('data-state')!==s.matchState)label.setAttribute('data-state',s.matchState);
    const secs=Math.floor(s.time+1e-8);$('round-time').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');
    $('combat-legend').hidden=!combatDebug;
    $('pause-text').textContent=paused?'Αναπαραγωγή':'Παύση';$('pause-icon').textContent=paused?'▶':'Ⅱ';$('pause').setAttribute('aria-pressed',String(paused));
  }
  function status(){
    if(mode==='combat'){combatStatus();return;}
    if(mode==='movement'){duelStatus();return;}
    if(!animator||!animator.frame)return;
    const a=animator.animation,f=animator.frame;
    const signature=[character.id,animator.form,animator.current,animator.index,motion.facing,mode,paused,animator.finished,labRate,labLoop,debug].join(':');
    if(signature===lastStatus)return;
    lastStatus=signature;
    $('active-name').textContent=animator.form?character.forms[animator.form].name+' · '+a.label:a.label;
    $('frame-status').textContent= a.frames.length===1?'1 frame · στατική πόζα':(animator.index+1)+' / '+a.frames.length+' frames';
    $('direction-status').textContent=motion.facing===1?'ΔΕΞΙΑ →':'← ΑΡΙΣΤΕΡΑ';
    for(const [id,direction] of [['left',-1],['right',1]]){$(id).classList.toggle('selected',motion.facing===direction);$(id).setAttribute('aria-pressed',String(motion.facing===direction));}
    document.querySelectorAll('.anim-btn').forEach(button=>{
      const active=button.dataset.animation===animator.current;
      button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
    });
    $('panel-detail').textContent=(a.note?a.note+' · ':'')+a.frames.length+(a.authoredTarget&&a.authoredTarget!==a.frames.length?'/'+a.authoredTarget+' παραδόθηκαν':'')+' frames · '+(mode==='testing'?(labLoop?'Loop':'Μία αναπαραγωγή'):(a.loop?'Επαναλαμβανόμενο animation':'Εφάπαξ animation'));
    $('frame-slider').max=String(a.frames.length);$('frame-slider').value=String(animator.index+1);
    $('frame-position').textContent=(animator.index+1)+' / '+a.frames.length;
    $('frame-info').textContent='Πηγή #'+(f.sourceIndex+1)+' · rect '+(f.sourceRect||f.rect).join(', ')+' · pivot '+f.pivot.join(', ')+' · '+Math.round(f.duration/labRate)+' ms';
    $('frame-prev').disabled=!labLoop&&animator.index===0;$('frame-next').disabled=!labLoop&&animator.index===a.frames.length-1;
    $('playback-state').textContent=paused?(animator.finished?'END':'PAUSED'):'PLAYING';
    $('pause-text').textContent=paused?'Αναπαραγωγή':'Παύση';$('pause-icon').textContent=paused?'▶':'Ⅱ';$('pause').setAttribute('aria-pressed',String(paused));
    $('bounds-legend').hidden=!debug;
  }
  function face(value){if(mode!=='movement'&&mode!=='combat'&&motion){motion.facing=value;status();}}
  function start(id, fromButton=false){
    if(!animator||mode==='movement'||mode==='combat')return;
    const form=mode==='testing'?labForm:null;
    if(form&&id==='punch')id='light';if(form&&id==='kick')id='heavy';
    if(!animator.has(id,form)){toast('Λείπουν τα sprite frames για '+(labAnimations()[id]?.label||id)+'.');return;}
    paused=false;
    if(mode==='testing'){
      motion.x=W/2;motion.y=GROUND;motion.manual=null;motion.buffer=null;
      animator.play(id,{form,restart:true,loop:labLoop});animator.setRate(labRate);updateReference();
    }else motion.request(id,{force:fromButton,manual:fromButton});
    status();
  }
  let battleMenu;
  function syncMode(){
    battleMenu?.sync(!selectionActive&&mode==='combat'&&hasStartedMatch);
    const lab=mode==='testing',duel=mode==='movement',fight=mode==='combat',multi=duel||fight;
    for(const [id,name] of [['mode-combat','combat'],['mode-movement','movement'],['mode-training','training'],['mode-testing','testing']]){
      $(id).classList.toggle('selected',mode===name);$(id).setAttribute('aria-pressed',String(mode===name));
    }
    $('lab-controls').hidden=!lab;$('lab-form-control').hidden=!lab;$('movement-card').hidden=!duel;$('combat-card').hidden=!fight;$('anim-card').hidden=multi;
    $('combat-hud').hidden=!fight;$('combat-options').hidden=!fight;$('single-hud').hidden=fight;$('single-hud-right').hidden=fight;syncRoundPresentation();$('match-announcement').hidden=!fight||!combat?.announcement;
    $('roster-section').hidden=multi;$('reference').hidden=multi;$('single-bottom').hidden=multi;
    for(const id of ['single-direction','single-divider','sprite-boundary-control','zoom-control'])$(id).hidden=multi;
    $('physics-boundary-control').hidden=!duel;$('right-frame-status').hidden=!duel;
    $('stage-card').classList.toggle('has-stage',multi&&!!currentStage);$('battle-stage-name').textContent=multi&&currentStage?currentStage.config.name:'';$('change-arena').hidden=!hasStartedMatch||!currentStage;$('camera-zoom').value=String(cameraZoom);$('camera-value').textContent=Math.round(cameraZoom*100)+'%';$('stage-card').classList.toggle('duel-active',multi);$('stage-card').classList.toggle('combat-active',fight);$('stage-card').classList.toggle('reduce-motion',reducedMotion);$('stage-card').classList.toggle('reduce-flash',reducedFlash);
    $('intro-label').textContent=fight?'ARCADE COMBAT · v0.10.1':duel?'MOVEMENT & PHYSICS':'CHARACTER PREVIEW';
    $('character-name').textContent=multi?matchChars.map(shortName).join(' vs '):character.name;
    $('character-role').textContent=fight?(window.GAME_MODES[matchMode]+(window.controllerTypes(matchMode,trainingDummy).includes('cpu')?' · '+(matchMode==='spectate'?firstLevel.toUpperCase()+' / ':'')+matchDifficulty.toUpperCase():'')):duel?'Local two-player · Movement & Physics':character.role;
    $('hud-left-label').textContent=duel?'PLAYER 1 · '+shortName(matchChars[0]).toUpperCase():'CURRENT ANIMATION';
    $('hud-right-label').textContent=duel?'PLAYER 2 · '+shortName(matchChars[1]).toUpperCase():'ΚΑΤΕΥΘΥΝΣΗ';
    $('stage-title').textContent=fight?'COMBAT ARENA':duel?'MOVEMENT ARENA':lab?'ANIMATION LAB':'TRAINING ROOM';
    $('mode-description').textContent=fight?(matchMode==='spectate'?'Παρακολούθησε δύο CPU fighters.':matchMode==='cpu'?'P1: πληκτρολόγιο · P2: CPU.':matchMode==='training'?'Training · Ρύθμισε τη συμπεριφορά του dummy.':'Δύο παίκτες · Specials, ultimates και training.'):duel?'Δύο παίκτες στο ίδιο πληκτρολόγιο · χωρίς μάχη.':lab?'Δες κάθε frame στο ίδιο σημείο, ρύθμισε ταχύτητα και επανάληψη.':'Δοκίμασε την κίνηση και τις επιθέσεις με το πληκτρολόγιο.';
    canvas.setAttribute('aria-label',multi?(fight?'Combat arena: ':'Movement test: ')+matchChars.map(c=>c.name).join(' vs ')+', δύο παίκτες':'Προεπισκόπηση του χαρακτήρα '+character.name);
    for(const [i,c] of matchChars.entries()){
      const n=i+1,name=shortName(c);
      for(const prefix of ['health-name','combat-name','movement-name'])$(prefix+'-'+n).textContent=name;
      $('hp-'+n).setAttribute('aria-label','Player '+n+' · '+c.name+' HP');
      $('energy-'+n).setAttribute('aria-label','Player '+n+' · '+c.name+' Ultimate Gauge');
      $('special-name-'+n).textContent=c.abilities?.special?.name||'Special Attack';
      $('ultimate-name-'+n).textContent=c.abilities?.ultimate?.name||'Ultimate';
    }
    $('speed').value=String(labRate);$('speed-value').textContent=labRate.toFixed(2)+'×';$('loop-toggle').checked=labLoop;
    $('boundary-toggle').checked=debug;$('physics-debug').checked=physicsDebug;
    $('combat-debug').checked=combatDebug;$('unlimited-health').checked=!!combat?.training;$('shake-level').value=String(shakeStrength);$('shake-value').textContent=Math.round(shakeStrength*100)+'%';$('unlimited-energy').checked=!!combat?.unlimitedEnergy;$('unlimited-energy').disabled=!combat?.training;$('reduced-motion').checked=reducedMotion;$('reduced-flash').checked=reducedFlash;$('cinematic-toggle').checked=cinematic;
  }
  function setMode(next){
    if(!animator||mode===next)return;
    if(next!=='combat')stopAudioRound();
    if(next==='movement'&&!arena){toast('Χρειάζονται δύο έγκυρα movement manifests.');return;}
    if(next==='combat'&&!combat){toast('Χρειάζονται έγκυρα combat manifests.');return;}
    const selected=animator.current;const wasForm=labForm;
    keys.clear();arena?.clearInputs();combat?.clearInputs();mode=next;paused=false;
    if(mode!=='testing'){labForm=null;if(wasForm){animator.play('idle',{restart:true,loop:null});buildList();updateLabFormOptions();updateReference();const counts=Object.values(character.animations);$('asset-detail').textContent=counts.reduce((sum,a)=>sum+a.frames.length,0)+' πραγματικά frames · '+counts.filter(a=>a.frames.length).length+' διαθέσιμα animations.';}}
    if(mode==='combat'){combat.restart({fresh:true});combatView.reset();combatHUD.reset();if(!selectionActive&&hasStartedMatch)startAudioRound();}
    else if(mode==='movement'){arena.reset();stageRenderer?.reset();}
    else if(mode==='testing'){motion.x=W/2;motion.y=GROUND;motion.manual=null;motion.buffer=null;animator.play(animator.has(selected,labForm)?selected:'idle',{form:labForm,restart:true,loop:labLoop});animator.setRate(labRate);}
    else motion.reset();
    lastStatus='';syncMode();status();
  }
  function preferences(){return {environment,cameraZoom,shakeStrength,reducedMotion,reducedFlash,cinematic};}
  function setPreference(name,value){

    if(name==='cinematic')cinematic=!!value;
    if(name==='cameraZoom')cameraZoom=clamp(Number(value),.90,1.18);
    if(name==='shakeStrength')shakeStrength=clamp(Number(value),0,1.5);
    if(name==='reducedMotion')reducedMotion=!!value;
    if(name==='reducedFlash')reducedFlash=!!value;
    $('reduced-motion').checked=reducedMotion;$('reduced-flash').checked=reducedFlash;
    $('stage-card').classList.toggle('reduce-motion',reducedMotion);$('stage-card').classList.toggle('reduce-flash',reducedFlash);
    menu?.sync();
    try{window.localStorage?.setItem('grand-awakening.graphics',JSON.stringify(preferences()));}catch{}
  }
  const workspaceTrail=[];
  function goBack(){
    if(!menu||menu.active)return;
    if(arenaActive)return arenaPicker.cancel();
    if(selectionActive&&selection.session.phase==='vs')return $('vs-back').click();
    if(selectionActive&&selection.session.mode==='spectate')return $('select-spectate').click();
    uiSound('back');
    if(selectionActive){
      const local=selection.session.mode==='local';
      showMainMenu();
      if(local)menu.openPanel('versus');
    }else if(workspaceTrail.length){
      setMode(workspaceTrail.pop());canvas.focus({preventScroll:true});
    }else if(labFromMenu){
      showMainMenu();menu.openPanel('credits');
    }else if(mode==='combat'&&hasStartedMatch){
      changeArena();
    }else showSelection();
  }
  function visitMode(next){
    const previous=mode;
    setMode(next);
    if(previous!==mode)workspaceTrail.push(previous);
  }
  function showMainMenu(){
    battleMenu?.sync(false);
    workspaceTrail.length=0;
    stopAudioRound();keys.clear();arena?.clearInputs();combat?.clearInputs();paused=false;selectionActive=true;arenaActive=false;pendingStage=null;lastTime=0;
    $('character-select').hidden=true;$('arena-select').hidden=true;$('game-workspace').hidden=true;menu?.show();
  }
  function showWorkspace(next){
    workspaceTrail.length=0;
    menu?.hide();
    selectionActive=false;arenaActive=false;$('arena-select').hidden=true;$('character-select').hidden=true;$('game-workspace').hidden=false;
    keys.clear();arena?.clearInputs();combat?.clearInputs();lastTime=0;
    setMode(next);lastStatus='';syncMode();status();canvas.focus({preventScroll:true});
  }
  function showSelection(){
    battleMenu?.sync(false);
    if(!selection)return;
    menu?.hide();labFromMenu=false;
    stopAudioRound();
    keys.clear();arena?.clearInputs();combat?.clearInputs();paused=false;selectionActive=true;arenaActive=false;pendingStage=null;$('arena-select').hidden=true;lastTime=0;
    $('game-workspace').hidden=true;
    selection.open(matchChars.map(c=>c.id),matchMode,matchDifficulty,trainingDummy);
    $('select-confirm-1').focus({preventScroll:true});
  }
  function showArena(){
    battleMenu?.sync(false);
    if(!arenaPicker)return;
    stopAudioRound();
    keys.clear();arena?.clearInputs();combat?.clearInputs();selectionActive=true;arenaActive=true;lastTime=0;
    $('game-workspace').hidden=true;$('character-select').hidden=true;
    $('arena-matchup').textContent=selection.session.result.ids.map(id=>shortName(registry.get(id))).join(' vs ')+' · '+(window.GAME_MODES[selection.session.mode]+(window.controllerTypes(selection.session.mode,selection.session.dummy).includes('cpu')?' · '+(selection.session.mode==='spectate'&&selection.controls?selection.controls.firstLevel.toUpperCase()+' / ':'')+selection.session.difficulty.toUpperCase():''));
    arenaPicker.open(pendingStage?.config.id||currentStage?.config.id);
  }
  function changeArena(){
    if(!hasStartedMatch)return;
    selection.open(matchChars.map(c=>c.id),matchMode,matchDifficulty,trainingDummy);
    selection.session.confirm(0);selection.session.confirm(1);selection.start(false);
  }
  function confirmArena(asset){audio.prepareRound();pendingStage=asset;arenaActive=false;$('arena-select').hidden=true;selection.beginVS(asset.config.id,asset.config.name);}
  function cancelArena(){arenaActive=false;pendingStage=null;selection.session.cancelArena();if(selection.controls){selection.session.cancel(0);selection.session.cancel(1);}$('character-select').hidden=false;selection.sync();$('select-confirm-1').focus({preventScroll:true});}
  function configureMatch(ids,gameMode='local',asset=null,difficulty='normal',dummy='manual'){
    combatDebug=false;$('combat-debug').checked=false;
    const pair=ids.map(id=>registry.get(id));
    if(pair.length!==2||pair.some(c=>!c||!registry.isPlayable(c.id)))throw new Error('Invalid matchup');
    // Immutable authored assets are reused. Every round has two new runtime fighters.
    const c=asset?.config;const nextArena=new PhysicsArena(pair,c?{...c.world,spawnPositions:c.spawns.movement}:{}),nextCombat=new CombatArena(pair,c?{world:c.world,spawnPositions:c.spawns.combat}:{});
    nextCombat.onUltimateAccepted=event=>{try{audio.ultimateAccepted(event);}catch{}};
    if(gameMode==='training'){
      nextCombat.setTraining(true);nextCombat.setUnlimitedEnergy(trainingEnergyPreference);
    }
    arena?.clearInputs();combat?.clearInputs();
    matchChars=pair;arena=nextArena;combat=nextCombat;matchMode=gameMode;matchDifficulty=difficulty;trainingDummy=dummy;
    combat.setInputDriver(new window.MatchInputDriver(combat,{mode:matchMode,difficulty:matchDifficulty,firstLevel:gameMode==='spectate'?firstLevel:matchDifficulty,dummy:trainingDummy,seed:(Math.random()*0x100000000)>>>0}));
    physicsView=new PhysicsView(ctx,W,H);combatView=new CombatView(ctx,W,H);currentStage=asset;stageRenderer=asset?new window.StageRenderer(asset,W,H):null;combatView.stage=stageRenderer;
    lastStatus='';
  }
  function startMatch({ids,mode:gameMode,arena:stageId,difficulty,dummy}){
    try{if(!pendingStage||pendingStage.config.id!==stageId)throw Error('Arena not preloaded');firstLevel=selection.controls?.firstLevel||difficulty;configureMatch(ids,gameMode,pendingStage,difficulty,dummy);pendingStage=null;hasStartedMatch=true;paused=false;showWorkspace('combat');if(!audio.active)startAudioRound();}
    catch(error){showSelection();$('select-ready').hidden=false;$('select-ready').textContent='Αδυναμία έναρξης: '+error.message;}
  }
  function reset(){
    if(!motion)return;
    keys.clear();paused=false;zoom=1;$('zoom').value=String(zoom);$('zoom-value').textContent='100%';
    if(mode==='combat'){combat?.restart();combatView?.reset();combatHUD.reset();if(!selectionActive)startAudioRound();}
    else if(mode==='movement'){arena?.reset();stageRenderer?.reset();}
    else if(mode==='testing'){motion.x=W/2;motion.y=GROUND;motion.facing=1;motion.buffer=null;animator.seek(0);animator.setLoop(labLoop);animator.setRate(labRate);}
    else motion.reset();
    lastStatus='';status();
  }
  function seekFrame(index){
    if(!animator||mode!=='testing')return;
    paused=true;animator.seek(index);status();
  }
  function stepFrame(delta){
    if(!animator||mode!=='testing')return;
    paused=true;animator.step(delta);status();
  }
  function update(dt){
    if(mode==='combat'){if(!paused)combat?.advance(dt);if(combat)audio.syncCall(combat,paused||document.hidden);const phase=combat?.matchState;if(phase==='FIGHTING'&&lastAudioState!=='FIGHTING')audio.fight();if((phase==='KO'||phase==='RESULTS')&&lastAudioState!=='KO'&&lastAudioState!=='RESULTS')audio.knockout();if(phase==='RESULTS'&&lastAudioState!=='RESULTS')audio.results();lastAudioState=phase;status();return;}
    if(mode==='movement'){if(!paused)arena?.advance(dt);status();return;}
    if(!animator)return;
    if(!paused){
      if(mode==='testing'){animator.setRate(labRate);if(animator.update(dt).finished)paused=true;}
      else{
        const left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright');
        motion.update(dt,{horizontal:Number(right)-Number(left),running:keys.has('shift')});
      }
    }
    const idle=character.animations.idle.frames[0];
    const margin=Math.max(58,idle.bitmap.width*zoom*character.scale*(character.animations.idle.scale||1)*.5+14);
    motion.x=clamp(motion.x,margin,W-margin);
    status();
  }
  function drawBounds(){
    const {x,y,facing}=motion,scale=zoom*character.scale;
    const crop=animator.bounds(x,y,facing,scale),visible=animator.bounds(x,y,facing,scale,true);
    if(!crop)return;
    ctx.save();ctx.lineWidth=1.5;ctx.setLineDash([6,4]);ctx.strokeStyle='#eebb55';ctx.strokeRect(crop.x,crop.y,crop.w,crop.h);
    ctx.setLineDash([3,3]);ctx.strokeStyle='#62d1e6';ctx.strokeRect(visible.x,visible.y,visible.w,visible.h);
    ctx.setLineDash([]);ctx.strokeStyle='#ff777e';ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(crop.pivotX-10,crop.pivotY);ctx.lineTo(crop.pivotX+10,crop.pivotY);ctx.moveTo(crop.pivotX,crop.pivotY-10);ctx.lineTo(crop.pivotX,crop.pivotY+10);ctx.stroke();
    ctx.restore();
  }
  function render(dt){
    if(mode==='combat'&&combat&&combatView){combatView.draw(combat,backdrop,dt,{debug:combatDebug,shakeStrength,paused,reducedMotion,reducedFlash,cinematic,environment,cameraZoom,onEvent:event=>{combatHUD.event(event,combat);audio.effect(event);}});combatHUD.update(combat,dt/1000,{paused,reducedMotion,reducedFlash});return;}
    if(mode==='movement'&&arena&&physicsView){if(stageRenderer){const p=stageRenderer.draw(ctx,arena,dt,{enabled:environment,reducedMotion,reducedFlash,paused,maxZoom:cameraZoom});physicsView.draw(arena,physicsDebug,p);}else{ctx.drawImage(backdrop,0,0);physicsView.draw(arena,physicsDebug);}return;}
    ctx.drawImage(backdrop,0,0);
    if(!animator)return;
    const {x,y,facing}=motion;
    ctx.save();ctx.globalAlpha=.45*(1-(GROUND-y)/160);
    ctx.fillStyle='#0a0c12';ctx.beginPath();ctx.ellipse(Math.round(x),GROUND+5,character.animations.idle.frames[0].bitmap.width*character.scale*(character.animations.idle.scale||1)*zoom*.57,6*zoom,0,0,2*Math.PI);ctx.fill();ctx.restore();
    animator.draw(ctx,x,y,facing,zoom*character.scale);
    if(debug)drawBounds();
  }
  function tick(time){
    if(battleMenu?.page){if($("audio-dialog").open)syncAudio();lastTime=time;requestAnimationFrame(tick);return;}
    if($('audio-dialog').open)syncAudio();
    const dt=lastTime?Math.min(mode==='movement'||mode==='combat'?250:100,time-lastTime):0;lastTime=time;if(selectionActive){if(!menu?.active&&!arenaActive)selection?.tick(dt);requestAnimationFrame(tick);return;}update(dt);render(dt);requestAnimationFrame(tick);
  }
  function buildList(){
    const entries=Object.entries(labAnimations());$('animation-list').replaceChildren();
    for(const [id,a] of entries){
      const available=animator.has(id,labForm);const button=document.createElement('button');button.type='button';button.className='anim-btn'+(available?'':' missing');button.disabled=!available;
      button.dataset.animation=id;button.setAttribute('aria-label',a.label+(a.frames.length?'':' — λείπουν sprites'));
      button.title=a.frames.length?'Δοκιμή '+a.label:'Δεν υπάρχει sprite για '+a.label;
      const strong=document.createElement('strong');strong.textContent=a.label;
      const small=document.createElement('small');small.append(document.createElement('i'),a.frames.length?(a.frames.length+(a.frames.length!==(a.authoredTarget??a.expectedCount)?'/'+(a.authoredTarget??a.expectedCount):'')+' frames'):'Χωρίς sprite');
      const em=document.createElement('em');em.textContent=a.key||'';button.append(strong,small,em);
      button.addEventListener('click',e=>{start(id,true);if(e.detail>0)canvas.focus({preventScroll:true});});$('animation-list').append(button);
    }
    const available=entries.filter(([id])=>animator.has(id,labForm)).length;$('asset-count').textContent=available+' / '+entries.length;$('progress').style.width=(available/entries.length*100)+'%';
  }
  function updateReference(){
    const form=labForm&&mode==='testing'?character.forms[labForm]:null;
    const source=form?.referencePerAnimation?animator.frame?.src||form.source:form?(animator.animation?.cinematic?form.cinematicSource:animator.animation?.combat?form.combatSource:form.source):character.referencePerAnimation?animator.frame?.src||character.source:character.source;
    $('reference-title').textContent=character.name+(form?' · '+form.name:'')+' — Sprite sheet';
    $('reference-image').src=character.assetRoot+source;
    $('reference-image').alt='Το εγκεκριμένο sprite sheet του '+character.name;
  }
  function updateLabFormOptions(){
    const select=$('lab-form');select.replaceChildren();
    for(const [id,name] of [['','Normal'],...Object.entries(character.forms||{}).map(([id,f])=>[id,f.name])]){
      const option=document.createElement('option');option.value=id;option.textContent=name;select.append(option);
    }
    select.value=labForm||'';
  }
  function setLabForm(id,initial='idle'){
    if(mode!=='testing'||!character)return;
    const form=id&&character.forms?.[id]?id:null;
    labForm=form;updateLabFormOptions();buildList();
    const selected=animator.has(initial,form)?initial:'idle';
    start(selected,true);lastStatus='';status();
    const counts=Object.values(labAnimations()),issues=character.issues||[];
    $('asset-detail').textContent=counts.reduce((sum,a)=>sum+a.frames.length,0)+' πραγματικά frames · '+counts.filter(a=>a.frames.length).length+' διαθέσιμα animations. '+(issues.length?issues.length+' αναφορές ελέγχου.':'Χωρίς κενά ή μη έγκυρα crops.');
  }
  function selectCharacter(id){
    const next=loaded.get(id);if(!next)return;
    if(!next.animations.idle?.frames.length){toast('Δεν υπάρχει έγκυρο Idle για '+next.name);return;}
    const keepForm=!!labForm&&mode==='testing';labForm=null;character=next;animator=new Animator(character);motion=new FighterMotion(animator,{ground:GROUND,center:W/2});
    lastStatus='';$('character-name').textContent=character.name;$('character-role').textContent=character.role;
    canvas.setAttribute('aria-label','Προεπισκόπηση του χαρακτήρα '+character.name+' σε training room');
    $('reference-title').textContent=character.name+' — Sprite sheet';$('reference-image').src=character.assetRoot+character.source;
    $('reference-image').alt='Το sprite sheet του '+character.name+' που δόθηκε από τον χρήστη';
    const counts=Object.values(character.animations);const issues=character.issues||[];
    $('asset-detail').textContent=counts.reduce((sum,a)=>sum+a.frames.length,0)+' πραγματικά frames · '+counts.filter(a=>a.frames.length).length+' διαθέσιμα animations. '+(issues.length?issues.length+' αναφορές ελέγχου.':'Χωρίς κενά ή μη έγκυρα crops.');
    const list=$('asset-issues');list.replaceChildren();list.hidden=!issues.length;
    for(const issue of issues){const li=document.createElement('li');li.textContent=issue.animation+(issue.frame?' #'+issue.frame:'')+': '+issue.message;list.append(li);}
    document.querySelectorAll('.roster-btn').forEach(button=>{const active=button.dataset.character===id;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));});
    buildList();reset();updateLabFormOptions();if(mode==='testing'){animator.setLoop(labLoop);if(keepForm)setLabForm(character.abilities?.ultimate.form);}syncMode();status();
  }
  function buildRoster(){
    const roster=$('roster');roster.replaceChildren();$('roster-count').textContent=loaded.size+' χαρακτήρες';
    for(const c of loaded.values()){
      const button=document.createElement('button');button.type='button';button.className='roster-btn';button.dataset.character=c.id;
      const f=c.animations.idle?.frames[0];
      if(f){
        const thumbnail=document.createElement('canvas');thumbnail.width=66;thumbnail.height=70;thumbnail.setAttribute('aria-hidden','true');
        const context=thumbnail.getContext('2d'),scale=Math.min(58/f.bitmap.width,64/f.bitmap.height);
        context.imageSmoothingEnabled=false;context.drawImage(f.bitmap,(66-f.bitmap.width*scale)/2,68-f.bitmap.height*scale,f.bitmap.width*scale,f.bitmap.height*scale);button.append(thumbnail);
      }else button.disabled=true;
      const info=document.createElement('span'),name=document.createElement('strong'),detail=document.createElement('small');
      name.textContent=c.name;detail.textContent=f?Object.values(c.animations).reduce((sum,a)=>sum+a.frames.length,0)+' frames':'Λείπει Idle';
      info.append(name,detail);button.append(info);
      button.addEventListener('click',e=>{selectCharacter(c.id);if(e.detail>0)canvas.focus({preventScroll:true});});roster.append(button);
    }
  }
  // Tab changes the focused menu option; automatic scene focus must be silent.
  let tabIntent=0;
  window.addEventListener('pointerdown',()=>{tabIntent=0;audio.unlock();});
  document.addEventListener?.('focusin',e=>{
    if(tabIntent&&Date.now()-tabIntent<350&&e.target!==e.relatedTarget&&e.target.closest?.('#main-menu,#character-select,#arena-select,#audio-dialog,#ko-overlay')){
      tabIntent=0;uiSound('navigation');
    }
  });
  window.addEventListener('keydown',e=>{
    // Skip audio reconciliation on gameplay keys when the context is already live.
    if(mode!=='combat'||selectionActive||audio.ctx?.state!=='running')audio.unlock();
    if(volumePanelOpen&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation?.();setVolumePanel(false,{restoreFocus:true});return;}
    // Native range/button keys retain their normal accessibility behaviour;
    // never route a slider adjustment or a panel button press to the match.
    if(e.target.closest?.('#master-volume-panel')){if(e.repeat&&e.target.matches('button')&&['Enter',' '].includes(e.key))e.preventDefault();return;}
    if(e.target.id==='global-mute'&&['Enter',' '].includes(e.key)){if(e.repeat)e.preventDefault();return;}
    const uiActive=menu?.active||selectionActive||$('audio-dialog').open||combat?.matchState==='RESULTS';
    if(e.key==='Tab'&&uiActive&&!e.repeat)tabIntent=Date.now();
    else tabIntent=0;
    if(uiActive&&e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();return;}
    if($('audio-dialog').open||$('concept-dialog').open)return;
    if(menu?.active){menu.key(e);return;}
    if(selectionActive){if(!arenaActive&&selection?.controls?.handleKey(e))return;if(!arenaActive&&e.key==='Escape'&&selection?.session.phase==='selection'&&!selection.session.players.some(p=>p.confirmed)&&!e.repeat){e.preventDefault();uiSound('back');showMainMenu();return;}if(arenaActive)arenaPicker?.key(e);else selection?.key(e);return;}
    if(e.key==='Escape'&&!e.repeat&&!e.target.matches('input,textarea,select')){e.preventDefault();uiSound('back');if(labFromMenu)showMainMenu();else showSelection();return;}
    if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,textarea,select')||$('concept-dialog').open)return;
    const key=mode==='combat'&&/^Key[A-Z]$/.test(e.code||'')?e.code.slice(3).toLowerCase():e.key.toLowerCase();
    if(mode==='combat'){
      if(combat?.matchState==='RESULTS'&&['ArrowLeft','ArrowRight'].includes(e.key)&&e.target.closest?.('#ko-overlay')){
        e.preventDefault();if(e.repeat)return;
        const buttons=['round-restart','ko-select','ko-arena','ko-main'];const i=buttons.indexOf(e.target.id);
        if(i!==-1){$(buttons[(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length]).focus({preventScroll:true});uiSound('navigation');}
        return;
      }
      const action=combatKeys[key]||duelKeys[key];
      if(action){e.preventDefault();if(!paused&&!e.repeat)combat?.input(...action,true);}
      else if(key==='enter'&&combat?.matchState==='RESULTS'&&!e.target.matches('button')){e.preventDefault();if(!e.repeat){uiSound('confirm');reset();}}
      return;
    }
    if(mode==='movement'){if(duelKeys[key]){e.preventDefault();if(!paused&&!e.repeat)arena?.input(...duelKeys[key],true);}return;}
    if(!movementKeys.has(key)&&!(key in actionKeys))return;
    if(key===' '&&e.target.matches('button'))return;
    e.preventDefault();
    if(movementKeys.has(key)){
      keys.add(key);
      if(!motion)return;
      if(mode==='testing'){
        const left=keys.has('a')||keys.has('arrowleft'),right=keys.has('d')||keys.has('arrowright');
        if(left||right){face(right?1:-1);const id=keys.has('shift')?'run':'walk';if(animator.current!==id||!e.repeat)start(id);}
      }else {motion.manual=null;paused=false;status();}
    }else if(!e.repeat)start(actionKeys[key]);
  });
  window.addEventListener('keyup',e=>{if(selectionActive)return;const key=mode==='combat'&&/^Key[A-Z]$/.test(e.code||'')?e.code.slice(3).toLowerCase():e.key.toLowerCase();keys.delete(key);if(duelKeys[key]){arena?.input(...duelKeys[key],false);combat?.input(...duelKeys[key],false);}if(combatKeys[key])combat?.input(...combatKeys[key],false);});window.addEventListener('blur',()=>{keys.clear();arena?.clearInputs();combat?.clearInputs();});
  document.addEventListener?.('visibilitychange',()=>{if(document.hidden){audio.stopCall();keys.clear();arena?.clearInputs();combat?.clearInputs();lastTime=0;}});
  function openAudio(){setVolumePanel(false);audio.unlock();uiSound('confirm');syncAudio();$('audio-dialog').showModal();}
  $('audio-settings').addEventListener('click',openAudio);
  $('global-mute').addEventListener('click',()=>{audio.unlock();setVolumePanel(!volumePanelOpen);});
  for(const k of Object.keys(mix)){
    for(const prefix of ['','quick-'])$(prefix+k+'-volume').addEventListener('input',e=>{
      const value=Number(e.target.value)/100;
      if(!value)remember(k,audio.settings[k]);
      audio.set(k,value);syncAudio();
    });
    $('quick-'+k+'-mute').addEventListener('click',()=>{
      const v=audio.settings[k];remember(k,v);audio.set(k,v?0:previous[k]);syncAudio();
    });
  }
  $('master-volume').addEventListener('input',e=>{audio.set('master',Number(e.target.value)/100);syncAudio();});
  $('page-back')?.addEventListener('click',goBack);
  $('main-menu-home').addEventListener('click',()=>{uiSound('back');showMainMenu();});
  function closeAudio(){if(!$('audio-dialog').open)return;uiSound('back');$('audio-dialog').close();}
  $('audio-close').addEventListener('click',closeAudio);
  $('audio-dialog').addEventListener('cancel',e=>{e.preventDefault();closeAudio();});
  for(const id of ['master-volume','music-volume','sfx-volume'])$(id).addEventListener('change',()=>uiSound('confirm'));
  window.addEventListener('pagehide',e=>{if(!e.persisted)audio.stop();});
  $('left').addEventListener('click',e=>{face(-1);if(e.detail>0)canvas.focus({preventScroll:true});});
  $('right').addEventListener('click',e=>{face(1);if(e.detail>0)canvas.focus({preventScroll:true});});
  $('pause').addEventListener('click',()=>{if(!animator)return;if(paused&&mode==='testing'&&animator.finished)animator.seek(0);paused=!paused;if(paused){arena?.clearInputs();combat?.clearInputs();}status();});
  $('reset').addEventListener('click',e=>{reset();if(e.detail>0)canvas.focus({preventScroll:true});});
  $('zoom').addEventListener('input',e=>{zoom=Number(e.target.value);$('zoom-value').textContent=Math.round(zoom*100)+'%';});
  for(const [id,name] of [['mode-combat','combat'],['mode-movement','movement'],['mode-training','training'],['mode-testing','testing']])$(id).addEventListener('click',e=>{if(name==='combat'&&!hasStartedMatch){showSelection();return;}visitMode(name);if(e.detail>0)canvas.focus({preventScroll:true});});
  $('lab-form').addEventListener('change',e=>setLabForm(e.target.value));
  $('open-form-lab').addEventListener('click',()=>{if(!combat?.training)return;visitMode('testing');selectCharacter(matchChars[0].id);setLabForm(character.abilities?.ultimate.form,'light');});
  for(const id of ['return-selection','ko-select'])$(id).addEventListener('click',()=>{uiSound('back');showSelection();});
  for(const id of ['change-arena','ko-arena'])$(id).addEventListener('click',()=>{uiSound('back');changeArena();});
  $('ko-main').addEventListener('click',()=>{uiSound('back');showMainMenu();});
  $('round-restart').addEventListener('click',()=>{uiSound('confirm');reset();canvas.focus({preventScroll:true});});
  $('combat-debug').addEventListener('change',e=>{combatDebug=e.target.checked;lastStatus='';status();canvas.focus({preventScroll:true});});
  $('unlimited-health').addEventListener('change',e=>{
    if(!combat||matchMode==='cpu'||matchMode==='spectate')return;
    if(e.target.checked&&matchMode==='local'){matchMode='training';combat.setInputDriver(new window.MatchInputDriver(combat,{mode:matchMode,difficulty:matchDifficulty,dummy:trainingDummy,seed:combat.inputDriver?.seed}));}
    combat.setTraining(e.target.checked);startAudioRound();
    combatView?.reset();combatHUD.reset();paused=false;lastStatus='';syncMode();status();canvas.focus({preventScroll:true});
  });
  $('training-dummy').addEventListener('change',e=>{if(matchMode!=='training'||!combat?.inputDriver)return;trainingDummy=e.target.value;combat.inputDriver.setDummy(trainingDummy);lastStatus='';syncMode();status();canvas.focus({preventScroll:true});});
  $('unlimited-energy').addEventListener('change',e=>{
    trainingEnergyPreference=!!e.target.checked;
    combat?.setUnlimitedEnergy(trainingEnergyPreference);
    lastStatus='';status();
    // Refresh on the same event, even when paused, without advancing HUD clocks.
    if(combat&&mode==='combat')combatHUD.update(combat,0,{paused,reducedMotion,reducedFlash});
    canvas.focus({preventScroll:true});
  });
  for(const slot of ['special','ultimate'])for(const i of [0,1])$('preview-'+slot+'-'+(i+1)).addEventListener('click',()=>{if(!combat?.training||paused)return;const action=slot==='special'?'heavy':slot;combat.input(i,action,true,'preview');combat.input(i,action,false,'preview');canvas.focus({preventScroll:true});});
  $('reduced-motion').addEventListener('change',e=>{setPreference('reducedMotion',e.target.checked);canvas.focus({preventScroll:true});});
  $('reduced-flash').addEventListener('change',e=>{setPreference('reducedFlash',e.target.checked);canvas.focus({preventScroll:true});});
  $('cinematic-toggle').addEventListener('change',e=>{setPreference('cinematic',e.target.checked);canvas.focus({preventScroll:true});});
  $('camera-zoom').addEventListener('input',e=>{setPreference('cameraZoom',Number(e.target.value));$('camera-value').textContent=Math.round(cameraZoom*100)+'%';});
  $('shake-level').addEventListener('input',e=>{setPreference('shakeStrength',Number(e.target.value));$('shake-value').textContent=Math.round(shakeStrength*100)+'%';});
  $('physics-debug').addEventListener('change',e=>{physicsDebug=e.target.checked;lastStatus='';status();canvas.focus({preventScroll:true});});
  $('speed').addEventListener('input',e=>{labRate=Number(e.target.value);$('speed-value').textContent=labRate.toFixed(2)+'×';status();});
  $('loop-toggle').addEventListener('change',e=>{labLoop=e.target.checked;if(mode==='testing')animator?.setLoop(labLoop);status();});
  $('frame-prev').addEventListener('click',()=>stepFrame(-1));$('frame-next').addEventListener('click',()=>stepFrame(1));
  $('frame-slider').addEventListener('input',e=>seekFrame(Number(e.target.value)-1));
  $('boundary-toggle').addEventListener('change',e=>{debug=e.target.checked;status();});
  $('reference').addEventListener('click',()=>{$('concept-dialog').showModal();});$('close-dialog').addEventListener('click',()=>$('concept-dialog').close());
  $('concept-dialog').addEventListener('click',e=>{if(e.target===$('concept-dialog'))$('concept-dialog').close();});
  // Pay the first Canvas font lookup during loading, off the attack frame.
  function warmCombatText(){
    const sample=document.createElement('canvas').getContext('2d');
    for(const [font,text] of [['bold 10px monospace','SPECIAL'],
      ['bold 21px system-ui, sans-serif','Special'],
      ['italic 900 20px system-ui, sans-serif','−0123456789']]){
      sample.font=font;
      sample.fillText(text,2,24);
    }
  }
  async function init(){
    try{
      const loader=new CharacterAssets();
      warmCombatText();
      registry=new window.CharacterRegistry(Object.values(window.CHARACTERS||{}));
      // Validate every registered fighter against the existing engine before allowing a pick.
      await registry.load(loader,c=>{new CombatArena([c,c]);});
      // A broken optional VFX asset must not prevent a match from starting.
      if(window.HeavyChargeView)await window.HeavyChargeView.load(loader).catch(error=>console.warn(error));
      if(window.NickVFX)await window.NickVFX.load(loader).catch(error=>console.warn(error));
      if(window.MitsosVFX)await window.MitsosVFX.load(loader);
      const assets=registry.loaded;
      for(const entry of assets)loaded.set(entry.id,entry);
      buildRoster();const first=assets[0];if(!first)throw new Error('Δεν υπάρχει έγκυρο Idle.');
      selectCharacter(first.id);configureMatch(registry.defaults());setMode('combat');
      selection=new window.SelectionView($('character-select'),registry,{
        onStart:startMatch,onArena:showArena,onLab:id=>{showWorkspace('testing');selectCharacter(id);},onMovement:()=>showWorkspace('movement'),
        preferences:()=>({reducedMotion,reducedFlash}),onPreferences:setPreference,onSound:uiSound
      });
      arenaRegistry=new window.ArenaRegistry(window.ARENAS);arenaPicker=new window.ArenaSelection($('arena-select'),arenaRegistry,{onConfirm:confirmArena,onCancel:cancelArena,preferences:()=>({reducedMotion}),onSound:uiSound});
      try{const saved=JSON.parse(window.localStorage?.getItem('grand-awakening.graphics')||'{}');for(const [name,value] of Object.entries(saved)){if(Object.hasOwn(preferences(),name)&&(typeof value==='boolean'||Number.isFinite(value)))setPreference(name,value);}}catch{}
      menu=new window.MainMenu({onMode:next=>{if(next==='training'&&selection.controls)trainingDummy='idle';matchMode=next;showSelection();},onLab:next=>{labFromMenu=true;showWorkspace(next);},onAudio:openAudio,preferences,onPreference:setPreference,onSound:uiSound});
      if(window.BattleMenu)battleMenu=new window.BattleMenu({
      sound:uiSound,toast,stage:()=>currentStage,prefs:preferences,set:setPreference,audio:openAudio,
      chars:selecting=>selecting?selection.session.players.map(p=>registry.get(p.preview)):matchChars,
      training:()=>matchMode==='training',
      tools:enabled=>{if(!enabled){combatDebug=false;$('combat-debug').checked=false;lastStatus='';status();}},
      restart:reset,characters:showSelection,arenas:changeArena,
      online:false,side:()=>0,home:showMainMenu,
      freeze:value=>{
        keys.clear();combat.clearInputs();paused=value;lastTime=0;
        audio.syncCall(combat,paused||document.hidden);lastStatus='';status();
        if(value)setVolumePanel(false);
      }
    });
      showMainMenu();
      if(window.location?.hash==='#versus'){
        menu.openPanel('versus');
        window.history.replaceState(null,'',window.location.pathname+window.location.search);
      }
      setVolumePanel(false);syncAudio();
      $('load-status').textContent=registry.available.length+' χαρακτήρες · έτοιμο';
      window.previewDiagnostics=()=>({audio:audio.snapshot(),hud:combatHUD.snapshot(),character:character.id,form:animator.form,animation:animator.current,frame:animator.index,facing:motion.facing,x:motion.x,y:motion.y,paused,zoom,mode:menu?.active?'menu':selectionActive?(arenaActive?'arena':selection.session.phase):mode,menuPanel:menu?.panel??null,stage:currentStage?.config.id??null,arenaSelection:arenaPicker.snapshot(),camera:stageRenderer?.camera.projection??null,environment,cameraZoom,selection:selection.session.snapshot(),match:matchChars.map(c=>c.id),selectionPreviewFrames:selection.previews.map(p=>p?.animator.index??null),selectionPreviewScales:selection.previews.map(p=>p?.scale??null),loop:animator.loop,rate:mode==='testing'?labRate:animator.rate,debug,finished:animator.finished,issues:character.issues.length,physicsDebug,duel:arena?.snapshot(),combat:combat?.snapshot(),controllers:combat?.inputDriver?.snapshot(),matchMode,matchDifficulty,trainingDummy,combatDebug,shakeStrength,reducedMotion,reducedFlash,cinematic,bounds:animator.bounds(motion.x,motion.y,motion.facing,zoom*character.scale),counts:Object.fromEntries(Object.entries(labAnimations()).map(([id,a])=>[id,a.frames.length]))});
    }catch(error){$('load-status').textContent='Σφάλμα φόρτωσης';toast(error.message);console.error(error);}
    requestAnimationFrame(tick);
  }
  init();
})();
