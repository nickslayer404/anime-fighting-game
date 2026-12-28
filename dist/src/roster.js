(function(global){
  "use strict";
  // A registry owns authored data and loaded images, never a player's runtime state.
  class CharacterRegistry{
    constructor(configs=[]){this.entries=new Map();for(const config of configs)this.register(config);}
    register(config){
      if(!config?.id||!config.name||config.id==='@random'||this.entries.has(config.id))throw new Error('Invalid or duplicate character ID: '+config?.id);
      this.entries.set(config.id,{config,character:null,playable:false,error:null});
      return this;
    }
    async load(loader,validate){
      await Promise.all([...this.entries.values()].map(async e=>{
        try{
          e.character=await loader.load(e.config);
          if(!e.character.animations.idle?.frames.length)throw new Error('Missing Idle');
          validate?.(e.character);e.playable=true;
        }catch(error){e.error=error.message;e.playable=false;}
      }));
      return this;
    }
    get(id){return this.entries.get(id)?.character??null;}
    get available(){return [...this.entries.values()].filter(e=>e.playable).map(e=>e.character);}
    get loaded(){return [...this.entries.values()].map(e=>e.character).filter(c=>c?.animations.idle?.frames.length);}
    get ids(){return this.available.map(c=>c.id);}
    isPlayable(id){return !!this.entries.get(id)?.playable;}
    random(rng=Math.random){const ids=this.ids;if(!ids.length)throw new Error('No playable characters');return ids[Math.max(0,Math.min(ids.length-1,Math.floor(rng()*ids.length)))];}
    defaults(){const ids=this.ids;if(!ids.length)throw new Error('No playable characters');return [ids[0],ids[1]??ids[0]];}
  }
  global.CharacterRegistry=CharacterRegistry;
})(window);
