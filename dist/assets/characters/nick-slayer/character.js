(function(g){
  "use strict";
  // Balance approved by the owner. Non-specified engine parameters use the
  // existing Luffy/Enel midpoint, with art-derived collision geometry.
  const baseline=[g.CHARACTERS.luffy,g.CHARACTERS.enel];
  const mean=(get)=>baseline.reduce((n,c)=>n+get(c),0)/baseline.length;
  const midpoint=(section,key)=>mean(c=>c[section][key]);
  const movement=Object.fromEntries(['dashDuration','doubleTapWindow','acceleration','deceleration','airAcceleration','airDeceleration','jumpHeight','gravity','jumpBuffer','landingDuration'].map(k=>[k,midpoint('movement',k)]));
  Object.assign(movement,{combatSpeed:{light:.9,heavy:.8,airLight:.9,airHeavy:.8,special:.5,block:.4,ultimate:.7},walkSpeed:257,runSpeed:504,dashSpeed:740,airSpeed:365,pushWidth:91,standingHeight:208,crouchHeight:166,landingDuration:.22,crouchPose:{animation:'crouch',frame:3},authoredCrouch:true,landingPose:{animation:'landing',frame:0},dashAnimation:'run',authoredAir:true});
  const combat=Object.fromEntries(['blockFactor','blockStun','recoveryInvulnerability','inputBuffer','comboWindow','comboScaleStep','comboMinScale','knockbackFriction'].map(k=>[k,midpoint('combat',k)]));
  const A=g.NICK_SLAYER_ART;
  // Align contact windows to the visible extended fist/foot, not preparation.
  const hit=(frame,x,y,w,h)=>({frame,boxes:[{x,y,w,h}]});
  function move(type,animation,damage,active,cancelFrames,chains){
    const from=k=>mean(c=>c.combat.attacks[type][k]);
    const baselineDuration=mean(c=>{const m=c.combat.attacks[type];return c.animations[m.animation].frames.reduce((n,f)=>n+f.duration,0)/m.rate;});
    return {animation,damage,active,cancelFrames,chains,air:type.startsWith('air'),cooldown:0,
      rate:A[animation].frames.reduce((n,f)=>n+f.duration,0)/(baselineDuration/1.1),
      ...Object.fromEntries(['lunge','hitStun','knockback','lift','hitStop','shake'].map(k=>[k,from(k)]))};
  }
  Object.assign(combat,{maxHealth:5000,maxChain:3,holdGuard:true,boundedCombo:true,
    hurtboxes:{standing:{x:-40,y:-205,w:80,h:201},crouch:{x:-45,y:-163,w:90,h:159},air:{x:-39,y:-190,w:78,h:186}},
    reactionFrames:{light:[0,1,2],heavy:[0,1,2,3]},
    attacks:{
      light:move('light','punch',66,[hit(4,26,-153,94,37),hit(5,24,-150,66,40)],[5,7],['light','heavy']),
      heavy:move('heavy','kick',130,[hit(3,25,-132,94,52),hit(4,24,-132,107,48)],[5,7],[]),
      airLight:move('airLight','airPunch',59,[hit(2,26,-170,86,45),hit(3,26,-167,95,45)],[4,5],['light','heavy']),
      airHeavy:move('airHeavy','airKick',115,[hit(2,25,-127,98,57),hit(3,24,-123,104,57)],[4,5],[])
    }});
  g.CHARACTERS['nick-slayer']={id:'nick-slayer',name:'Nick Slayer',role:'Balanced Combo Fighter',selection:{shortName:'Nick Slayer',fightingStyle:'Fast kicks · Balanced combos'},assetRoot:'assets/characters/nick-slayer/',source:'reference.webp',referencePerAnimation:true,scale:2,shadowScale:1.15,animations:A,movement,combat,
    ai:{style:'Balanced combo fighter',preferred:135,punchRange:140,kickRange:180,heavyMin:165,heavyMax:580,heavyBias:1,motionSensitive:true,ultimateRange:210,advanceBias:1,retreatChance:.20,kickChance:.44}
  };
})(window);
