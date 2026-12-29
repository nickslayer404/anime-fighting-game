(function(global){
  "use strict";
  // Identical game geometry for every stage. Only visual ground/source effects differ.
  const world=Object.freeze({width:1200,height:625,ground:520,minX:64,maxX:1136});
  const spawns=Object.freeze({combat:Object.freeze([420,780]),movement:Object.freeze([384,816])});
  const make=(id,name,description,groundPixel,effects)=>Object.freeze({
    id,name,description,background:'assets/arenas/'+id+'/background.webp',thumbnail:'assets/arenas/'+id+'/thumbnail.webp',
    dimensions:[1672,941],groundPixel,world,spawns,camera:{artWidth:1344,minZoom:.89,defaultZoom:1,maxZoom:1.18,damping:7,zoomNear:360,zoomFar:1020},effects,music:null
  });
  global.ARENAS=[
    make('skypiea','Skypiea','Ο χρυσός κώδωνας πάνω από τα σύννεφα.',798,['clouds']),
    make('wano','Wano Country','Φεγγαρόφωτο, ανθισμένες κερασιές και φωτισμένα φανάρια.',790,['petals','lanterns']),
    make('thousand-sunny','Thousand Sunny','Στο ξύλινο κατάστρωμα, με τον ωκεανό στον ορίζοντα.',746,['waves']),
    make('marineford','Marineford','Η μεγάλη πέτρινη πλατεία μπροστά στο φρούριο.',790,['clouds','atmosphere']),
    make('alabasta','Alabasta','Μια ηλιόλουστη αυλή με θέα το παλάτι της ερήμου.',744,['sand']),
    make('dressrosa','Dressrosa — Corrida Colosseum','Η μεγάλη αρένα του Corrida Colosseum.',790,['crowd','banners'])
  ];
})(window);
