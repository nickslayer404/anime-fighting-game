/*
 * Reproducible, hand-mapped extraction from the user-supplied 1774×887 WebPs.
 * Coordinates are [left, top, right-exclusive, bottom-exclusive, rootX, groundY]
 * in source pixels, not grid cells. The root is anatomical (hips / foot
 * support), not the center or bottom of the semitransparent VFX rectangle.
 * No resampling, recoloring, image synthesis, or source-sheet mutation.
 */
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist/assets/characters');
const specs=[
 {character:'luffy',form:'gear-second',name:'Gear Second',scale:.74,rows:{
 idle:[[387,0,515,156,458,151],[590,8,718,157,659,152],[791,9,920,157,860,152],[991,9,1121,157,1060,152],[1190,8,1319,157,1261,152],[1390,4,1518,157,1461,152]],
 walk:[[392,162,506,320,451,315],[590,163,707,320,652,315],[795,163,911,320,857,316],[999,166,1115,321,1062,317],[1201,167,1316,322,1265,318],[1399,167,1518,321,1465,317]],
 run:[[322,328,472,472,401,467],[506,328,658,472,583,466],[680,330,839,473,766,466],[866,328,1017,472,952,468],[1039,333,1204,472,1127,467],[1217,334,1381,472,1308,468],[1382,339,1547,473,1479,469],[1556,333,1722,473,1657,469]],
 jump:[[381,483,504,628,447,623],[575,486,713,632,641,626],[774,476,905,595,841,590],[986,477,1117,604,1049,599],[1189,503,1320,633,1256,629],[1398,514,1532,635,1466,630]],
 crouch:[[393,628,507,747,449,745],[583,640,712,749,650,745],[778,644,909,749,846,745],[969,633,1089,749,1030,745]],
 landing:[[390,746,501,872,453,867],[580,756,707,885,648,880],[746,773,920,887,841,881],[956,772,1105,887,1031,881]]
 }},
 {character:'enel',form:'amaru',name:'Amaru',scale:.98,rows:{
 idle:[[209,0,362,154,290,149],[419,0,565,154,496,149],[618,1,770,154,699,150],[823,0,973,154,902,150],[1026,1,1178,154,1106,150],[1222,0,1373,154,1301,150]],
 walk:[[213,167,356,315,285,310],[425,167,561,315,489,310],[628,169,765,315,692,310],[838,169,976,315,899,310],[1039,171,1174,315,1100,310],[1232,170,1369,315,1300,310]],
 run:[[208,328,364,459,279,454],[397,329,562,459,473,454],[591,330,743,459,667,454],[781,328,932,459,859,454],[972,327,1138,459,1056,454],[1163,326,1334,459,1252,454],[1366,327,1536,459,1455,454],[1562,326,1745,459,1656,454]],
 jump:[[210,506,357,626,286,621],[411,483,556,620,487,614],[617,469,771,606,696,588],[813,459,980,615,894,585],[1023,476,1177,613,1100,607],[1239,503,1390,626,1315,621]],
 crouch:[[212,627,347,746,280,741],[413,647,554,746,489,741],[620,651,762,746,693,741],[829,654,981,746,907,741]],
 landing:[[212,756,357,880,282,876],[399,767,561,880,486,876],[608,772,775,880,693,876],[834,756,977,880,908,876]]
 }}
];
const timings={idle:140,walk:95,run:75,jump:95,crouch:70,landing:40};
const labels={idle:'Idle',walk:'Walk',run:'Run',jump:'Jump',crouch:'Crouch',landing:'Landing'};
// Keep all meaningful foreground components (including disconnected authored
// steam/lightning) and a 2 px soft edge. Isolated tiny flecks and distant,
 // nearly transparent compression residue are discarded, not painted over.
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
  const dir=path.join(ROOT,s.character,s.form),image=await loadImage(path.join(dir,'source.webp'));
  if(image.width!==1774||image.height!==887)throw new Error('Unexpected sheet size: '+s.form);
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
    const record={src:s.form+'/frames/'+filename,rect:[0,0,w,h],sourceRect:[l,t,w,h],pivot:[px-l,py-t],duration:timings[id]};
    frames.push(record);report.push({animation:id,frame:i+1,sourceRect:record.sourceRect,pivot:record.pivot,...stats,border});
   }
   animations[id]={label:labels[id],loop:['idle','walk','run'].includes(id),scale:s.scale,playbackRate:1,frames};
  }
  const form={id:s.form,name:s.name,source:s.form+'/source.webp',sourceDimensions:[1774,887],bakedAura:true,animations};
  const js='(function(global){\n  "use strict";\n  const c=global.CHARACTERS.'+s.character+';\n  c.forms={...c.forms, '+JSON.stringify(s.form)+': '+JSON.stringify(form,null,2)+'};\n})(window);\n';
  fs.writeFileSync(path.join(dir,'form.js'),js);
  fs.writeFileSync(path.join(dir,'extraction-report.json'),JSON.stringify({form:s.form,sourceDimensions:[1774,887],frameCount:report.length,scale:s.scale,frames:report},null,2)+'\n');
  console.log(s.form,report.length,'frames',report.reduce((a,f)=>a+f.removed,0),'faint/background pixels cleared, source edge warnings:',report.filter(f=>f.border).map(f=>[f.animation,f.frame,f.border]));
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
