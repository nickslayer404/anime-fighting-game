(function(g){
  "use strict";
  const c=g.CHARACTERS.mitsos;
  c.abilities={
    energy:{max:100,initial:0,rewards:{light:5,heavy:7,airLight:5,airHeavy:7,special:10}},
    special:{
      name:'Wrench Toss',effect:'wrench',
      projectile:{speed:500,range:600,spawnFrame:5,offsetX:91*c.visualScaleAdjustment,offsetY:-139*c.visualScaleAdjustment,width:34,height:34},
      move:{animation:'special',rate:1,damage:230,hitStun:.50,knockback:312.5,lift:92.5,hitStop:.0825,shake:7.5,lunge:0,cooldown:0,phases:{preparation:1.00,active:.25,recovery:.50},chains:[],cancelFrames:[0,0],active:[{frame:5,boxes:[]}]}
    },
    ultimate:{
      form:'rage-mode',name:'Rage Mode',cost:100,activation:.64,duration:10,effect:'rage',
      pose:{animation:'activation',frames:[0,1,2,3,4,5,6,7]},
      modifiers:{speed:1.10,acceleration:1,attackRate:1.15,damage:1.20,defense:.85}
    }
  };
})(window);
