/* Approved cinematic sheets. Manually mapped nonuniform source rectangles:
 * [left,top,right-exclusive,bottom-exclusive,anatomicalRootX,groundY].
 * Source pixels are retained; add a transparent guard border, never invented art. */
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist/assets/characters');
const specs=[
 {character:'luffy',form:'gear-second',dimensions:[2048,682],scale:{activation:.66,victory:.68,defeat:.68,return:.68},rows:{
 activation:[[275,51,435,184,356,178],[484,52,642,182,569,176],[692,40,842,180,773,175],[876,18,1043,180,970,175],[1066,5,1269,181,1173,175],[1277,4,1492,181,1384,175],[1498,4,1748,181,1601,175]],
 victory:[[290,206,424,367,361,361],[462,189,626,367,551,361],[660,201,817,367,744,361],[848,188,1015,367,943,361],[1059,195,1220,367,1142,361],[1245,203,1416,367,1337,361]],
 defeat:[[282,376,422,514,355,508],[471,381,622,515,551,509],[661,391,825,515,746,509],[861,407,1028,514,942,508],[1068,418,1249,514,1141,508],[1284,420,1488,514,1363,508]],
 return:[[265,558,432,682,355,677],[467,551,616,682,551,676],[654,542,802,682,735,676],[874,529,1007,682,940,676],[1069,527,1192,682,1129,676],[1247,528,1362,682,1302,676],[1412,528,1524,682,1472,676],[1580,520,1696,682,1644,676]]
 }},
 {character:'enel',form:'amaru',dimensions:[1774,887],scale:{activation:.72,victory:.72,defeat:.77,return:.82},rows:{
 activation:[[32,27,207,235,136,229],[253,27,432,235,354,229],[460,19,655,235,574,229],[671,13,873,235,791,229],[877,5,1103,236,1013,230],[1109,3,1329,237,1231,231],[1331,2,1556,236,1454,230],[1567,4,1761,235,1681,229]],
 victory:[[64,263,235,474,165,468],[326,260,498,474,423,468],[586,247,763,475,688,469],[820,240,1024,474,914,468],[1098,241,1315,472,1206,466],[1385,268,1577,474,1480,468]],
 defeat:[[64,495,226,687,151,681],[316,514,480,687,404,681],[558,534,726,687,645,681],[798,553,980,687,881,681],[1050,578,1238,687,1124,681],[1302,597,1529,686,1372,680]],
 return:[[20,706,207,887,119,883],[252,711,420,887,344,884],[464,705,631,887,554,884],[688,706,856,887,783,883],[919,710,1076,887,1007,883],[1145,714,1302,887,1235,883],[1383,715,1523,887,1460,883],[1611,708,1740,887,1680,883]]
 }}
];
const labels={activation:'Ultimate Activation',victory:'Victory',defeat:'Defeat',return:'Return to Normal'};
const target={activation:8,victory:6,defeat:6,return:8};
const PAD=3;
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
  const dir=path.join(ROOT,s.character,s.form,'cinematic'),image=await loadImage(path.join(dir,'source.webp'));
  if(image.width!==s.dimensions[0]||image.height!==s.dimensions[1])throw new Error('Unexpected sheet size');
  fs.mkdirSync(path.join(dir,'frames'),{recursive:true});
  const animations={},report=[];
  for(const [id,rows] of Object.entries(s.rows)){
   const frames=[];
   for(const [i,[l,t,r,b,px,py]] of rows.entries()){
    if(l<0||t<0||r>image.width||b>image.height||px<l||px>r||py<t||py>b)throw new Error('Invalid source crop: '+id+' '+i);
    const w=r-l,h=b-t,canvas=createCanvas(w,h),ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    ctx.drawImage(image,l,t,w,h,0,0,w,h);
    const data=ctx.getImageData(0,0,w,h),stats=cleanup(data,w,h);ctx.putImageData(data,0,0);
    let sourceEdge=0,cropEdge=0,strongSourceEdge=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const a=data.data[(y*w+x)*4+3];if(a<32)continue;
     if((x===0&&l===0)||(y===0&&t===0)||(x===w-1&&r===image.width)||(y===h-1&&b===image.height)){sourceEdge++;if(a>=120)strongSourceEdge++;}
     else if(x===0||y===0||x===w-1||y===h-1)cropEdge++;
    }
    if(stats.visible<500)throw new Error('Invalid transparent frame '+s.form+' '+id+' '+i);
    const padded=createCanvas(w+PAD*2,h+PAD*2),pc=padded.getContext('2d');pc.imageSmoothingEnabled=false;pc.drawImage(canvas,PAD,PAD);
    const filename=id+'-'+String(i+1).padStart(2,'0')+'.png';
    fs.writeFileSync(path.join(dir,'frames',filename),padded.toBuffer('image/png'));
    const record={src:s.form+'/cinematic/frames/'+filename,rect:[0,0,padded.width,padded.height],sourceRect:[l,t,w,h],padding:PAD,pivot:[px-l+PAD,py-t+PAD],duration:id==='activation'?75:id==='return'?65:140};
    frames.push(record);report.push({animation:id,frame:i+1,sourceRect:record.sourceRect,pivot:record.pivot,...stats,cropEdge,sourceEdge,strongSourceEdge});
   }
   animations[id]={label:labels[id],loop:false,scale:s.scale[id],playbackRate:1,cinematic:true,authoredTarget:target[id],frames};
  }
  const form={source:s.form+'/cinematic/source.webp',sourceDimensions:s.dimensions,animations};
  const js='(function(global){\n  "use strict";\n  const form=global.CHARACTERS.'+s.character+'.forms['+JSON.stringify(s.form)+'];\n  const cinematic='+JSON.stringify(form,null,2)+';\n  form.cinematicSource=cinematic.source;\n  form.animations={...form.animations,...cinematic.animations};\n})(window);\n';
  fs.writeFileSync(path.join(dir,'cinematic.js'),js);
  fs.writeFileSync(path.join(dir,'extraction-report.json'),JSON.stringify({form:s.form,sourceDimensions:s.dimensions,frameCount:report.length,expectedCount:28,missing:Object.entries(target).filter(([id,n])=>s.rows[id].length<n).map(([id,n])=>({animation:id,expected:n,actual:s.rows[id].length})),scale:s.scale,frames:report},null,2)+'\n');
  console.log(s.form,report.length,'frames',report.reduce((a,f)=>a+f.removed,0),'faint/background pixels cleared, crop-edge warnings:',report.filter(f=>f.cropEdge).map(f=>[f.animation,f.frame,f.cropEdge]),'source-edge warnings:',report.filter(f=>f.sourceEdge).map(f=>[f.animation,f.frame,f.sourceEdge,f.strongSourceEdge]));
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
