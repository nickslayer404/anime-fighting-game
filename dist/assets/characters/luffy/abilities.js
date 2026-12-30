(function(global){
  "use strict";
  // All indices refer to the unchanged, approved sprite sheet timeline.
  global.CHARACTERS.luffy.abilities={
    energy:{max:100,initial:0,rewards:{light:5,heavy:7,airLight:5,airHeavy:7,special:10}},
    special:{
      presentation:{preparation:[0,1,2],active:[3,4,5,6],recovery:[7,8,9]},
      name:'Gum-Gum Pistol',effect:'elastic',
      move:{animation:'special',rate:2.1,damage:200,hitStun:.48,knockback:325,lift:75,hitStop:.08,shake:7,lunge:0,cooldown:0,phases:{preparation:0.65,active:.25,recovery:0.45},chains:[],cancelFrames:[0,0],
        active:[
          {frame:2,boxes:[{x:32,y:-135,w:82,h:38}]},
          {frame:3,boxes:[{x:32,y:-135,w:162,h:38}]},
          {frame:4,boxes:[{x:32,y:-137,w:302,h:39}]},
          {frame:5,boxes:[{x:32,y:-143,w:359,h:42}]}
        ]}
    },
    ultimate:{
      form:'gear-second',
      name:'Gear Second',cost:100,activation:.52,duration:10,effect:'steam',
      pose:{animation:'block',frames:[0,1,2,3]},
      modifiers:{speed:1.25,acceleration:1.2,attackRate:1.22,damage:1.15,defense:.93}
    }
  };
  const c=global.CHARACTERS.luffy,k=c.visualScaleAdjustment||1;
  for(const entry of c.abilities.special.move.active)for(const b of entry.boxes)for(const key of ['x','y','w','h'])b[key]=Math.round(b[key]*k*1000)/1000;
})(window);
