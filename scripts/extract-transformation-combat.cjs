/* Hand-mapped approved combat sheets. Coordinates are explicit source-pixel
 * rectangles with anatomical ground/root pivots, not uniform grid cells.
 * No generated art, resampling, or source modification. */
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist/assets/characters');
const specs=[
 {character:'luffy',form:'gear-second',name:'Gear Second',scale:.82,rows:{
 light:[[44,0,178,135,125,129],[235,1,372,135,314,129],[423,1,567,135,499,129],[606,4,800,135,684,129],[819,0,966,135,904,129],[1024,5,1166,135,1103,129]],
 heavy:[[36,142,188,270,115,263],[230,141,382,270,311,263],[423,139,585,271,501,265],[601,140,794,271,694,265],[813,139,983,271,906,265],[1026,144,1170,271,1098,265]],
 airLight:[[44,278,161,413,111,406],[222,279,353,403,295,396],[418,277,557,410,489,403],[608,280,775,412,684,405],[829,281,959,406,898,399],[1021,279,1160,410,1091,403]],
 airHeavy:[[29,418,168,552,111,547],[220,414,369,552,297,545],[407,417,588,550,483,543],[600,413,811,553,668,546],[813,413,972,563,891,556],[1014,420,1160,555,1086,548]],
 block:[[39,553,161,670,111,665],[183,549,313,670,253,665],[340,556,468,670,410,665],[502,552,631,670,566,665]],
 special:[[13,671,143,778,92,774],[167,674,299,778,244,773],[323,670,448,778,395,772],[480,671,657,779,555,774],[659,663,848,780,738,775],[853,662,1067,781,933,776],[1076,662,1258,781,1153,776],[1270,665,1400,781,1341,776],[1422,662,1577,782,1495,777],[1602,666,1731,783,1668,778]],
 hit:[[50,779,175,887,118,882],[192,779,323,887,267,882],[339,781,467,887,415,882],[500,791,627,887,564,882]]
 },timing:{
 light:[90,90,35,55,90,180],heavy:[100,100,100,100,100,100],airLight:[90,90,35,55,90,180],airHeavy:[100,100,100,100,100,100],
 block:[150,150,150,150],special:[130,130,130,155,155,155,130,130,130,130],hit:[90,90,100,100]
 }},
 {character:'enel',form:'amaru',name:'Amaru',scale:1.15,rows:{
 light:[[67,1,178,135,123,128],[257,3,372,134,313,127],[442,3,580,134,501,127],[632,2,787,134,695,127],[845,3,974,134,908,127],[1037,2,1150,135,1098,128]],
 heavy:[[64,136,182,264,125,257],[242,137,377,264,310,257],[428,137,572,263,500,257],[613,137,808,264,695,258],[820,137,1006,264,907,257],[1039,137,1172,264,1105,257]],
 airLight:[[69,264,165,386,119,380],[253,264,345,384,305,378],[435,262,536,377,484,370],[636,261,759,374,692,367],[841,268,958,385,900,378],[1039,280,1154,388,1096,381]],
 airHeavy:[[67,387,167,517,120,510],[245,387,358,513,306,506],[428,382,565,491,483,484],[616,382,779,514,683,507],[829,392,970,518,887,511],[1043,403,1149,520,1095,513]],
 block:[[66,522,173,635,119,628],[235,523,343,635,290,628],[412,525,522,635,466,628],[597,523,703,635,650,629]],
 special:[[57,639,171,754,117,747],[209,638,321,754,267,747],[366,633,499,754,420,747],[529,632,659,754,594,747],[701,627,832,754,759,747],[867,630,1023,754,930,747],[1039,632,1228,754,1105,747],[1234,631,1424,754,1305,747],[1442,634,1588,754,1499,747],[1624,633,1728,754,1678,747]],
 hit:[[65,760,171,880,119,873],[246,768,360,879,308,872],[422,772,561,879,493,872],[618,779,738,879,676,872]]
 },timing:{
 light:[90,90,90,90,90,90],heavy:[100,100,100,100,100,100],airLight:[90,90,90,90,90,90],airHeavy:[100,100,100,100,100,100],
 block:[225,225,225,225],special:[130,130,65,65,70,85,155,85,70,130],hit:[90,90,100,100]
 }}
];
const labels={light:'Light Attack',heavy:'Heavy Attack',airLight:'Aerial Light Attack',airHeavy:'Aerial Heavy Attack',block:'Block',special:'Special Attack',hit:'Hit Reaction'};
function cleanup(data,w,h){
 const raw=data.data,N=w*h,seen=new Uint8Array(N),keep=new Uint8Array(N);
 let removed=0,visible=0,smallComponents=0;
 for(let i=0;i<N;i++){
  if(seen[i]||raw[4*i+3]<32)continue;
  const q=[i];seen[i]=1;
  for(let j=0;j<q.length;j++){
   const k=q[j],x=k%w,y=(k/w)|0;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;
    const at=yy*w+xx;if(!seen[at]&&raw[4*at+3]>=32){seen[at]=1;q.push(at);}
   }
  }
  if(q.length<6){smallComponents++;continue;}
  for(const k of q)keep[k]=1;
 }
 const core=keep.slice();
 for(let i=0;i<N;i++)if(core[i]){
  const x=i%w,y=(i/w)|0;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h||dx*dx+dy*dy>5)continue;
   const at=yy*w+xx;if(raw[4*at+3]>=10)keep[at]=1;
  }
 }
 for(let i=0;i<N;i++){
  const a=raw[4*i+3];if(!keep[i]){if(a)removed++;raw[4*i]=raw[4*i+1]=raw[4*i+2]=raw[4*i+3]=0;}
  else if(a>=32)visible++;
 }
 return {removed,visible,smallComponents};
}
(async()=>{
 for(const s of specs){
  const dir=path.join(ROOT,s.character,s.form,'combat'),image=await loadImage(path.join(dir,'source.webp'));
  if(image.width!==1774||image.height!==887)throw new Error('Unexpected sheet size');
  fs.mkdirSync(path.join(dir,'frames'),{recursive:true});
  const animations={},report=[];
  for(const [id,rows] of Object.entries(s.rows)){
   const frames=[];
   for(const [i,[l,t,r,b,px,py]] of rows.entries()){
    if(l<0||t<0||r>image.width||b>image.height||px<l||px>r||py<t||py>b)throw new Error('Invalid source crop: '+id+' '+i);
    const w=r-l,h=b-t,canvas=createCanvas(w,h),ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    ctx.drawImage(image,l,t,w,h,0,0,w,h);
    const data=ctx.getImageData(0,0,w,h),stats=cleanup(data,w,h);ctx.putImageData(data,0,0);
    let border=0,clear=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const a=data.data[(y*w+x)*4+3];if(!a)clear++;
     if(a>=32&&(x===0||y===0||x===w-1||y===h-1))border++;
    }
    if(stats.visible<500||clear===0)throw new Error('Invalid transparent frame '+s.form+' '+id+' '+i);
    const filename=id+'-'+String(i+1).padStart(2,'0')+'.png';
    fs.writeFileSync(path.join(dir,'frames',filename),canvas.toBuffer('image/png'));
    const record={src:s.form+'/combat/frames/'+filename,rect:[0,0,w,h],sourceRect:[l,t,w,h],pivot:[px-l,py-t],duration:s.timing[id][i]};
    frames.push(record);report.push({animation:id,frame:i+1,sourceRect:record.sourceRect,pivot:record.pivot,...stats,border});
   }
   animations[id]={label:labels[id],loop:id==='block',scale:s.scale,playbackRate:1,combat:true,frames};
  }
  const form={source:s.form+'/combat/source.webp',sourceDimensions:[1774,887],animations};
  const js='(function(global){\n  "use strict";\n  const form=global.CHARACTERS.'+s.character+'.forms['+JSON.stringify(s.form)+'];\n  const combat='+JSON.stringify(form,null,2)+';\n  form.combatSource=combat.source;\n  form.animations={...form.animations,...combat.animations};\n})(window);\n';
  fs.writeFileSync(path.join(dir,'combat.js'),js);
  fs.writeFileSync(path.join(dir,'extraction-report.json'),JSON.stringify({form:s.form,sourceDimensions:[1774,887],frameCount:report.length,scale:s.scale,frames:report},null,2)+'\n');
  console.log(s.form,report.length,'frames',report.reduce((a,f)=>a+f.removed,0),'faint/background pixels cleared, edge warnings:',report.filter(f=>f.border).map(f=>[f.animation,f.frame,f.border]));
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
