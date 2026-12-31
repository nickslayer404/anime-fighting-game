(function(global){
  "use strict";
  global.CHARACTERS.enel.abilities={
    energy:{max:100,initial:0,rewards:{light:5,heavy:7,airLight:5,airHeavy:7,special:10}},
    special:{
      presentation:{preparation:[0,1,2,3,4],active:[5,6,7],recovery:[8,9]},
      name:'El Thor',effect:'lightning',
      // Track within the existing directional range, then lock for the final 0.30s.
      targeting:{minRange:82,maxRange:840,width:108,lockAt:.70},
      move:{animation:'special',rate:1.8,damage:250,hitStun:.52,knockback:300,lift:110,hitStop:.085,shake:8,lunge:0,cooldown:0,phases:{preparation:1.00,active:.25,recovery:0.55},chains:[],cancelFrames:[0,0],
        active:[{frame:3,boxes:[{x:-54,y:-520,w:108,h:520}]},{frame:4,boxes:[{x:-54,y:-520,w:108,h:520}]}]}
    },
    ultimate:{
      form:'amaru',
      name:'200 Million Volt Amaru',cost:100,activation:.62,duration:10,effect:'electric',
      pose:{animation:'special',frames:[1,2,3,4]},
      modifiers:{speed:1.16,acceleration:1.15,attackRate:1.12,damage:1.25,defense:.88}
    }
  };
})(window);
