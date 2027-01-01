const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../dist'), window={};
for(const file of ['assets/arenas/registry.js','src/stage.js'])vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),{window});
class ImageFile{set src(s){loadImage(path.join(root,s)).then(img=>{this.native=img;this.naturalWidth=img.width;this.naturalHeight=img.height;this.onload()},this.onerror)}}
(async()=>{
 const reg=new window.ArenaRegistry(window.ARENAS,()=>new ImageFile());
 assert.equal(reg.ids.length,8);
 let checks=0;
 for(const id of reg.ids){
 const asset=await reg.load(id),thumb=await loadImage(path.join(root,asset.config.thumbnail));
 assert.deepEqual([thumb.width,thumb.height],[800,450]);
 assert.equal(asset.config.world.minX,-204);assert.equal(asset.config.world.maxX,1404);
 assert.equal(asset.config.world.maxX-asset.config.world.minX,(1136-64)*1.5);
 const arena={world:asset.config.world,players:[0,1].map(()=>({x:0,y:520,config:{standingHeight:130},character:{scale:1},animator:{bounds:()=>null}}))};
 for(const [w,h] of [[960,500],[480,250],[1920,1000],[1280,720],[1680,720]]){
 const stage=new window.StageRenderer(asset,w,h);
 for(const reducedMotion of [true,false])for(const x of [[-204,1404],[420,780],[-204,-110],[1310,1404],[64,1136],[1404,-204]])for(const jump of [0,1,2]){
 arena.players.forEach((f,i)=>{f.x=x[i];f.y=jump===i+1?260:520});
 const p=stage.camera.update(arena,16,{reducedMotion}),art=stage.camera.art;
 assert(p.x>=art.x-.001&&p.y>=art.y-.001&&p.x+p.width<=art.x+art.w+.001&&p.y+p.height<=art.y+art.h+.001);
 for(const f of arena.players)assert(f.x>=p.x&&f.x<=p.x+p.width&&f.y>=p.y&&f.y<=p.y+p.height);
 checks++;
 }
 }
 const stage=new window.StageRenderer(asset,960,500),canvas=createCanvas(960,500),ctx=canvas.getContext('2d');
 arena.players.forEach((f,i)=>{f.x=[420,780][i];f.y=520});
 function frame(opts){stage.draw(ctx,arena,16,opts);return Buffer.from(ctx.getImageData(0,0,960,500).data)}
 const plain=frame({enabled:false}),active=frame({enabled:true});assert(!plain.equals(active),id);
 assert(active.equals(frame({paused:true})));assert(frame({reducedMotion:true,enabled:false}).equals(frame({reducedMotion:true})));
 for(let i=3;i<plain.length;i+=4)assert.equal(plain[i],255);
 if(process.env.STAGE_OUT)fs.writeFileSync(path.join(process.env.STAGE_OUT,id+'.png'),canvas.toBuffer('image/png'));
 console.log(id,'PASS');
 }
 console.log(checks,'camera checks passed');
})().catch(err=>{console.error(err);process.exitCode=1});
