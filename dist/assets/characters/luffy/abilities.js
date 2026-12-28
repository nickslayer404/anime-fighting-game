(function(global){
  "use strict";
  // All indices refer to the unchanged, approved sprite sheet timeline.
  global.CHARACTERS.luffy.abilities={
    energy:{max:100,initial:25,regen:7,hitReward:7,takenReward:4,blockReward:3,blockedAttackReward:2},
    special:{
      name:'Gum-Gum Pistol',cost:25,cooldown:1.55,effect:'elastic',
      move:{animation:'special',rate:2.1,damage:155,hitStun:.48,knockback:325,lift:75,hitStop:.08,shake:7,lunge:0,cooldown:.18,chains:[],cancelFrames:[0,0],
        active:[
          {frame:2,boxes:[{x:32,y:-135,w:82,h:38}]},
          {frame:3,boxes:[{x:32,y:-135,w:162,h:38}]},
          {frame:4,boxes:[{x:32,y:-137,w:302,h:39}]},
          {frame:5,boxes:[{x:32,y:-143,w:359,h:42}]}
        ]}
    },
    ultimate:{
      form:'gear-second',
      name:'Gear Second',cost:100,cooldown:12,activation:.52,duration:8,effect:'steam',
      pose:{animation:'block',frames:[0,1,2,3]},
      modifiers:{speed:1.25,acceleration:1.2,attackRate:1.22,damage:1.15,defense:.93}
    }
  };
})(window);
