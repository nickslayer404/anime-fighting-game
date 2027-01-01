(function(global){
  "use strict";
  class CharacterAssets {
    constructor(){this.images=new Map();this.characters=new Map();}
    image(url){
      if(!this.images.has(url))this.images.set(url,new Promise((resolve,reject)=>{
        const image=new Image();
        image.onload=async()=>{
          // Unlike fighter frames, effect atlases aren't painted during import.
          // Ask for their pixels before the first attack rather than in drawImage.
          if(url.includes('/vfx/')&&image.decode){
            try{await image.decode();}catch{/* Keep the loaded image as a fallback. */}
          }
          resolve(image);
        };
        image.onerror=()=>reject(new Error('Αδυναμία φόρτωσης asset: '+url));image.src=url;
      }));
      return this.images.get(url);
    }
    async load(config){
      if(this.characters.has(config.id))return this.characters.get(config.id);
      const issues=[];
      const loadAnimations=async(requestedAnimations,prefix='')=>{
      const animations={};
      for(const [id,animation] of Object.entries(requestedAnimations)){
        const requested=Array.isArray(animation.frames)?animation.frames:[];
        const results=await Promise.allSettled(requested.map((f,i)=>this.frame(config,f,i)));
        const frames=[];
        results.forEach((result,i)=>{
          if(result.status==='fulfilled'){
            frames.push(result.value);
            for(const warning of result.value.warnings)issues.push({animation:prefix+id,frame:i+1,severity:'warning',message:warning});
          }else issues.push({animation:prefix+id,frame:i+1,severity:'error',message:result.reason?.message||String(result.reason)});
        });
        if(!requested.length)issues.push({animation:prefix+id,frame:null,severity:'error',message:'Δεν παραδόθηκαν frames.'});
        if(Number.isInteger(animation.authoredTarget)&&animation.authoredTarget>requested.length)issues.push({animation:prefix+id,frame:null,severity:'warning',message:'Παραδόθηκαν '+requested.length+'/'+animation.authoredTarget+' frames — δεν έγινε αντιγραφή.'});
        animations[id]={...animation,frames,expectedCount:requested.length,available:requested.length>0&&frames.length===requested.length};
      }
      return animations;
      };
      const animations=await loadAnimations(config.animations),forms={};
      for(const [id,form] of Object.entries(config.forms||{}))forms[id]={...form,animations:await loadAnimations(form.animations,id+'/')};
      const result={...config,animations,forms,issues};
      this.characters.set(config.id,result);return result;
    }
    async frame(config,frame,sourceIndex=0){
      const file=frame.src||config.source,image=await this.image(config.assetRoot+file);
      if(!frame.src&&config.sourceDimensions&&[image.naturalWidth,image.naturalHeight].some((n,i)=>n!==config.sourceDimensions[i]))throw new Error('Οι διαστάσεις του sheet δεν συμφωνούν με το manifest.');
      const rect=frame.rect||[0,0,image.naturalWidth,image.naturalHeight];
      const [x,y,w,h]=rect;
      if(rect.length!==4||!rect.every(Number.isInteger)||x<0||y<0||w<=0||h<=0||x+w>image.naturalWidth||y+h>image.naturalHeight)throw new Error('Μη έγκυρο sprite rectangle: '+file);
      const pivot=frame.pivot||[w/2,h];
      if(pivot.length!==2||!pivot.every(Number.isFinite)||pivot[0]<0||pivot[0]>w||pivot[1]<0||pivot[1]>h)throw new Error('Μη έγκυρο pivot.');
      const bitmap=document.createElement('canvas');bitmap.width=w;bitmap.height=h;
      const ctx=bitmap.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
      ctx.drawImage(image,x,y,w,h,0,0,w,h);
      const rgba=ctx.getImageData(0,0,w,h);
      // Optional processing only for legacy opaque concept sheets. Approved transparent
      // sprite sheets bypass it, so their alpha channel and foreground remain unmodified.
      if(!frame.src&&config.background&&frame.removeBackground!==false){
        const {rgb,tolerance}=config.background;
        for(let i=0;i<rgba.data.length;i+=4){const d=Math.max(...rgb.map((v,k)=>Math.abs(rgba.data[i+k]-v)));
          if(d<=tolerance)rgba.data[i+3]=0;else if(d<tolerance+7)rgba.data[i+3]=Math.round(255*(d-tolerance)/7);}
        ctx.putImageData(rgba,0,0);
      }
      let left=w,top=h,right=-1,bottom=-1,clear=0,edge=0;
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const a=rgba.data[(j*w+i)*4+3];
        if(!a)clear++;
        if(a>=32){left=Math.min(left,i);top=Math.min(top,j);right=Math.max(right,i);bottom=Math.max(bottom,j);}
        if(a>=120&&(i===0||j===0||i===w-1||j===h-1))edge++;
      }
      if(right<left)throw new Error('Το frame είναι κενό/διαφανές.');
      const warnings=[];
      if(!clear)warnings.push('Δεν εντοπίστηκε διαφανές pixel.');
      if(edge)warnings.push('Ορατά pixels ακουμπούν στα όρια του crop.');
      return {...frame,rect,bitmap,pivot,sourceIndex,alphaBounds:[left,top,right-left+1,bottom-top+1],warnings,duration:Number.isFinite(frame.duration)&&frame.duration>0?Math.max(1,frame.duration):100};
    }
  }
  global.CharacterAssets=CharacterAssets;
})(window);
