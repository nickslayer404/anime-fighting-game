(function(global){
  "use strict";
  // Identical game geometry for every stage. Only visual ground/source effects differ.
  const world=Object.freeze({width:1200,height:625,ground:520,minX:64,maxX:1136});
  const spawns=Object.freeze({combat:Object.freeze([420,780]),movement:Object.freeze([384,816])});
  // Source y=1100 maps to the unchanged combat ground. The bottom 60 world units are visual padding.
  const bounds=Object.freeze({x:-72,y:-129,w:1344,h:709});
  const make=(id,name,description,effect)=>Object.freeze({
    id,name,description,background:'assets/arenas/'+id+'/background.png',thumbnail:'assets/arenas/'+id+'/thumbnail.png',
    dimensions:[2800,1200],groundPixel:1100,world,spawns,camera:{bounds,artWidth:1680,minZoom:.89,defaultZoom:1,maxZoom:1.18,damping:7,zoomNear:360,zoomFar:1020},effects:[effect],music:null
  });
  global.ARENAS=[
    make('skypiea','Skypiea — Golden Bell','Η χρυσή καμπάνα της Shandora πάνω από τα σύννεφα.','bell'),
    make('onigashima','Onigashima — Clash of Emperors','Πέταλα και κεραυνοί κάτω από την πανσέληνο.','petals'),
    make('thousand-sunny','Thousand Sunny — Storm Run','Καταιγίδα στο κατάστρωμα του Sunny.','rain'),
    make('marineford','Marineford — Magma Rain','Πάγος και μάγμα στο φλεγόμενο λιμάνι.','magma'),
    make('alabasta','Arabasta','Ηλιόλουστη πλατεία με θέα το παλάτι.','sand'),
    make('dressrosa','Dressrosa — Firelight Finals','Το Corrida Colosseum στο φως της φωτιάς.','fire'),
    make('baratie','Baratie — Floating Restaurant','Το ξύλινο κατάστρωμα του πλωτού εστιατορίου.','sea'),
    make('thriller_bark','Thriller Bark — Midnight Nightmare','Ομίχλη γύρω από το γοτθικό κάστρο.','fog')
  ];
})(window);
