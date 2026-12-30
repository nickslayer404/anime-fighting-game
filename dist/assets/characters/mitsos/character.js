(function(g){
  "use strict";
  const visualScaleAdjustment=1.05;
  const baseline=[g.CHARACTERS.luffy,g.CHARACTERS.enel];
  const mean=get=>baseline.reduce((n,c)=>n+get(c),0)/baseline.length;
  const midpoint=(section,key)=>mean(c=>c[section][key]);
  const movement=Object.fromEntries(['dashDuration','doubleTapWindow','acceleration','deceleration','airAcceleration','airDeceleration','jumpHeight','gravity','jumpBuffer','landingDuration'].map(k=>[k,midpoint('movement',k)]));
  Object.assign(movement,{combatSpeed:{light:.9,heavy:.8,airLight:.9,airHeavy:.8,special:.5,block:.4,ultimate:.7},walkSpeed:230,runSpeed:450,dashSpeed:650,airSpeed:330,pushWidth:94,standingHeight:208,crouchHeight:170,landingDuration:.22,crouchPose:{animation:'crouch',frame:3},authoredCrouch:true,landingPose:{animation:'landing',frame:0},dashAnimation:'run',authoredAir:true});
  const combat=Object.fromEntries(['blockFactor','blockStun','recoveryInvulnerability','inputBuffer','comboWindow','comboScaleStep','comboMinScale','knockbackFriction'].map(k=>[k,midpoint('combat',k)]));
  const A=g.MITSOS_ART;
  const hit=(frame,x,y,w,h)=>({frame,boxes:[{x,y,w,h}]});
  function move(type,animation,damage,active,cancelFrames,chains){
    const from=k=>mean(c=>c.combat.attacks[type][k]);
    const baselineDuration=mean(c=>{const m=c.combat.attacks[type];return c.animations[m.animation].frames.reduce((n,f)=>n+f.duration,0)/m.rate;});
    return {animation,damage,active,cancelFrames,chains,air:type.startsWith('air'),cooldown:0,
      rate:A[animation].frames.reduce((n,f)=>n+f.duration,0)/(baselineDuration/.95),
      ...Object.fromEntries(['lunge','hitStun','knockback','lift','hitStop','shake'].map(k=>[k,from(k)]))};
  }
  Object.assign(combat,{maxHealth:5000,maxChain:3,holdGuard:true,boundedCombo:true,
    hurtboxes:{standing:{x:-43,y:-205,w:86,h:201},crouch:{x:-47,y:-167,w:94,h:163},air:{x:-42,y:-189,w:84,h:185}},
    reactionFrames:{light:[0,1,2],heavy:[0,1,2,3]},
    attacks:{
      light:move('light','punch',80,[hit(3,28,-155,90,43),hit(4,28,-155,96,43)],[5,7],['light','heavy']),
      heavy:move('heavy','kick',140,[hit(3,25,-124,112,54),hit(4,25,-124,100,54)],[5,7],[]),
      airLight:move('airLight','airPunch',72,[hit(3,25,-145,100,47)],[4,5],['light','heavy']),
      airHeavy:move('airHeavy','airKick',125,[hit(3,25,-109,105,60)],[4,5],[])
    }});
  // Match collision geometry to the uniformly scaled approved sprites.
  for(const key of ['pushWidth','standingHeight','crouchHeight'])movement[key]*=visualScaleAdjustment;
  const scaleBox=b=>{for(const key of ['x','y','w','h'])b[key]*=visualScaleAdjustment;};
  for(const b of Object.values(combat.hurtboxes))scaleBox(b);
  for(const m of Object.values(combat.attacks))for(const e of m.active)for(const b of e.boxes)scaleBox(b);
  // Special phases map to their authored pose counts. Release is the open-hand pose, index 5.
  A.special.frames.forEach((f,i)=>f.duration=i<5?200:250);
  const variants={};
  for(const [id,a] of Object.entries(A)){
    const name={punch:'light',kick:'heavy'}[id]||id;
    const cinematic=['activation','return','victory','defeat'].includes(id);
    variants[name]={...a,combat:['light','heavy','airLight','airHeavy','block','hit','special'].includes(name),cinematic,eyeOverlay:!['activation','return'].includes(id)};
  }
  // Existing combat engine's aerial names differ from the animation-lab labels.
  for(const [from,to] of [['airPunch','airLight'],['airKick','airHeavy']]){variants[to]={...variants[from],combat:true};delete variants[from];}
  g.CHARACTERS.mitsos={id:'mitsos',name:'Mitsos the Maniac',role:'Heavy Brawler',selection:{shortName:'Mitsos',fightingStyle:'Heavy brawler · Powerful basic attacks'},assetRoot:'assets/characters/mitsos/',source:'idle.webp',referencePerAnimation:true,scale:2*visualScaleAdjustment,visualScaleAdjustment,shadowScale:1.15,animations:A,movement,combat,
    forms:{'rage-mode':{id:'rage-mode',name:'Rage Mode',source:'idle.webp',combatSource:'punch.webp',cinematicSource:'activation.webp',referencePerAnimation:true,authoredAir:true,animations:variants}},
    ai:{style:'Heavy brawler',preferred:120,punchRange:135,kickRange:175,heavyMin:165,heavyMax:560,heavyBias:1,motionSensitive:true,ultimateRange:210,advanceBias:1,retreatChance:.20,kickChance:.44}
  };
})(window);
