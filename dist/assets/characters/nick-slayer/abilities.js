(function(g){
  "use strict";
  const c=g.CHARACTERS['nick-slayer'];
  c.abilities={
    energy:{max:100,initial:0,rewards:{light:5,heavy:7,airLight:5,airHeavy:7,special:10}},
    special:{
      name:'Monster Toss',effect:'monster',
      projectile:{speed:550,range:650,spawnFrame:8,offsetX:96,offsetY:-150,width:30,height:30},
      move:{animation:'special',rate:1,damage:200,hitStun:.50,knockback:312.5,lift:92.5,hitStop:.0825,shake:7.5,lunge:0,cooldown:0,phases:{preparation:1.25,active:.25,recovery:.50},chains:[],cancelFrames:[0,0],active:[{frame:8,boxes:[]},{frame:9,boxes:[]}]}
    },
    ultimate:{
      name:'Monster Power',cost:100,activation:.60,duration:10,effect:'monster-aura',
      pose:{animation:'activation',frames:[0,1,2,3,4,5,6,7,8,9,10,11]},
      modifiers:{speed:1.12,acceleration:1.10,attackRate:1.25/1.10,damage:1.10,defense:.95}
    }
  };
})(window);
