(function(global){
  "use strict";
  global.CHARACTERS.enel.abilities={
    energy:{max:100,initial:25,regen:6.5,hitReward:7,takenReward:4,blockReward:3,blockedAttackReward:2},
    special:{
      name:'El Thor',cost:25,cooldown:1.85,effect:'lightning',
      // A locked, telegraphed column in front of Enel: not a homing attack.
      targeting:{minRange:82,maxRange:420,width:108},
      move:{animation:'special',rate:1.8,damage:165,hitStun:.52,knockback:300,lift:110,hitStop:.085,shake:8,lunge:0,cooldown:.2,chains:[],cancelFrames:[0,0],
        active:[{frame:3,boxes:[{x:-54,y:-520,w:108,h:520}]},{frame:4,boxes:[{x:-54,y:-520,w:108,h:520}]}]}
    },
    ultimate:{
      form:'amaru',
      name:'200 Million Volt Amaru',cost:100,cooldown:13,activation:.62,duration:8,effect:'electric',
      pose:{animation:'special',frames:[1,2,3,4]},
      modifiers:{speed:1.16,acceleration:1.15,attackRate:1.12,damage:1.25,defense:.88}
    }
  };
})(window);
