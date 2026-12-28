const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'../dist');
class LocalImage{set src(src){loadImage(path.join(ROOT,src)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},()=>this.onerror())}}
function canvas(){const c=createCanvas(1,1),original=c.getContext.bind(c);c.getContext=(...args)=>{const ctx=original(...args);if(!ctx.__patched){const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(img,...rest)=>draw(img.native||img,...rest);ctx.__patched=true;}return ctx;};return c;}
const context=vm.createContext({window:{},Image:LocalImage,document:{createElement:canvas},console});
for(const p of ['assets/characters/luffy/character.js','assets/characters/enel/character.js','src/assets.js','src/animation.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,p),'utf8'),context);
(async()=>{const {CharacterAssets,Animator,CHARACTERS}=context.window;const loader=new CharacterAssets();
for(const cfg of Object.values(CHARACTERS)){
 const c=await loader.load(cfg), animator=new Animator(c);
 assert.equal(c.issues.length,0,cfg.id+' should have no invalid, empty or clipped crops');
 const neutral=['idle','walk','punch','block'];
 const heights=neutral.map(id=>{const a=c.animations[id];return a.frames[0].bitmap.height*a.scale;});
 assert(Math.max(...heights)/Math.min(...heights)<1.12,cfg.id+' neutral pose scales should be consistent: '+heights.join(','));
 console.log('Normalized neutral pose heights:',cfg.id,heights.map(n=>n.toFixed(1)).join(', '));
 const maxFrames=Math.max(...Object.values(c.animations).map(a=>a.frames.length));
 const size=cfg.id==='luffy'?{w:255,h:130}:{w:175,h:196};
 const contact=createCanvas(maxFrames*size.w,Object.keys(c.animations).length*size.h),ctx=contact.getContext('2d');
 ctx.fillStyle='#242938';ctx.fillRect(0,0,contact.width,contact.height);
 let n=0,row=0;
 for(const [id,a] of Object.entries(c.animations)){
  assert(a.frames.length>1);animator.play(id,true);
  for(const [i,f] of a.frames.entries()){
   const p=f.bitmap.getContext('2d').getImageData(0,0,f.bitmap.width,f.bitmap.height).data;
   let visible=0,clear=0;for(let j=3;j<p.length;j+=4){if(p[j]>120)visible++;if(p[j]===0)clear++;}
   assert(visible>1000&&clear>30,cfg.id+' '+id+' '+i);
   assert.equal(animator.index,i);n++;
   const left=i*size.w,base=(row+1)*size.h-12;
   ctx.strokeStyle='#454a5d';ctx.strokeRect(left,row*size.h,size.w,size.h);ctx.beginPath();ctx.moveTo(left,base);ctx.lineTo(left+size.w,base);ctx.stroke();
   ctx.fillStyle='#c2c5cf';ctx.font='11px sans-serif';ctx.fillText(id+' '+(i+1),left+6,base+10);
   animator.draw(ctx,left+size.w*.38,base,1,1);animator.update(f.duration);
  }
  assert.equal(animator.finished,!a.loop);
  row++;
 }
 assert.equal(n,cfg.id==='luffy'?63:64);
 console.log('PASS',cfg.id,n,'frames, all ten animations and frame timing');
 if(process.env.FRAME_CHECK_DIR)fs.writeFileSync(path.join(process.env.FRAME_CHECK_DIR,cfg.id+'-frame-check.png'),contact.toBuffer('image/png'));
}

 const luffy=CHARACTERS.luffy;
 const bad={...luffy,id:'bad-test',animations:{idle:{...luffy.animations.idle,frames:[luffy.animations.idle.frames[0],{rect:[-1,0,10,10],pivot:[5,10],duration:100}]},walk:{label:'Walk',frames:[]}}};
 const partial=await loader.load(bad);
 assert.equal(partial.animations.idle.frames.length,1);
 assert.equal(partial.animations.idle.expectedCount,2);
 assert.equal(partial.animations.walk.frames.length,0);
 assert.equal(partial.issues.filter(i=>i.severity==='error').length,2);
 console.log('PASS: invalid/missing frame reporting, no substitute frames.');
})().catch(err=>{console.error(err);process.exit(1)});
