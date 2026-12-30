(function(global){
  "use strict";
  // Identical game geometry for every stage. Only visual ground/source effects differ.
  const world=Object.freeze({width:1200,height:625,ground:520,minX:64,maxX:1136});
  const spawns=Object.freeze({combat:Object.freeze([420,780]),movement:Object.freeze([384,816])});
  // Shared camera envelope: intersection of the original artwork coverage.
  const bounds=Object.freeze({x:-72,y:-78,w:1344,h:709});
  const make=(id,name,description,groundPixel,effects,art={})=>Object.freeze({
    id,name,description,background:'assets/arenas/'+id+'/background.'+(art.extension||'webp'),thumbnail:'assets/arenas/'+id+'/thumbnail.webp',
    dimensions:art.dimensions||[1672,941],groundPixel,world,spawns,camera:{bounds,artWidth:art.width||1344,minZoom:.89,defaultZoom:1,maxZoom:1.18,damping:7,zoomNear:360,zoomFar:1020},effects,music:null
  });
  global.ARENAS=[
    make('skypiea','Skypiea','Ο χρυσός κώδωνας πάνω από τα σύννεφα.',798,['clouds']),
    make('onigashima','Onigashima — Clash of Emperors','Κεραυνοί, αιωρούμενοι βράχοι και φλόγες στο νησί των αυτοκρατόρων.',695,['onigashima'],{extension:'png',dimensions:[1913,822],width:1680}),
    make('thousand-sunny','Thousand Sunny','Στο ξύλινο κατάστρωμα, με τον ωκεανό στον ορίζοντα.',746,['waves']),
    make('marineford','Marineford — Paramount War','Η μεγάλη πέτρινη πλατεία μπροστά στο φρούριο.',790,['clouds','atmosphere']),
    make('alabasta','Alabasta','Μια ηλιόλουστη αυλή με θέα το παλάτι της ερήμου.',744,['sand']),
    make('dressrosa','Dressrosa — Corrida Colosseum','Η μεγάλη αρένα του Corrida Colosseum.',790,['crowd','banners']),
    make('baratie','Baratie — Floating Restaurant','Το ξύλινο κατάστρωμα του πλωτού εστιατορίου.',695,['baratie'],{extension:'png',dimensions:[1912,823],width:1680}),
    make('thriller_bark','Thriller Bark — Midnight Nightmare','Ομίχλη, νυχτερίδες και ένα στοιχειωμένο κάστρο κάτω από το φεγγάρι.',695,['thriller-bark'],{extension:'png',dimensions:[1913,822],width:1680})
  ];
})(window);
