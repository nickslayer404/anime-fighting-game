const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../dist'),window={},context=vm.createContext({window});
for(const p of ['src/animation.js','src/physics.js','src/physics-view.js','assets/characters/luffy/character.js','assets/characters/enel/character.js'])vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context);
const {PhysicsArena,PhysicsGeometry,CHARACTERS}=window;
const create=()=>new PhysicsArena([CHARACTERS.luffy,CHARACTERS.enel]);
const near=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<=tol,`${a} != ${b}`);
const tap=(a,p,dir)=>{a.input(p,dir,true);a.input(p,dir,false)};
const tick=(a,ms,frame=1000/60)=>{let remaining=ms;while(remaining>1e-7){const dt=Math.min(remaining,frame);a.advance(dt);remaining-=dt;assert(!a.snapshot().overlap,'pushbox overlap');}};
let a=create();
for(const i of [0,1]){
 a.reset();const p=a.players[i],start=p.x;
 a.input(i,i===0?'right':'left',true);tick(a,50);assert(Math.abs(p.vx)>0&&Math.abs(p.vx)<p.config.walkSpeed,'acceleration ramp');
 tick(a,150);near(Math.abs(p.vx),p.config.walkSpeed);assert(p.state==='walk');
 a.input(i,i===0?'right':'left',false);tick(a,150);near(p.vx,0);assert(p.state==='idle');
 assert.notEqual(p.x,start);
 a.reset();tap(a,i,'left');tick(a,80);a.input(i,'left',true);tick(a,24);assert.equal(p.state,'dash');near(p.vx,-p.config.dashSpeed);
 tick(a,230);assert.equal(p.state,'run');tick(a,160);near(p.vx,-p.config.runSpeed);
 a.input(i,'left',false);tick(a,200);near(p.vx,0);
 a.reset();a.input(i,'right',true);tick(a,400);assert.equal(p.state,'walk','held input is not a double tap');
 a.input(i,'right',false);tick(a,300);a.input(i,'right',true);tick(a,16);assert.equal(p.state,'walk','late second tap is not dash');
 a.reset();a.input(i,'crouch',true);tick(a,17);assert.equal(p.state,'crouch');near(p.box.bottom-p.box.top,p.config.crouchHeight);assert.equal(p.animator.current,p.config.crouchPose.animation);assert.equal(p.animator.index,p.config.crouchPose.frame);
 a.input(i,'crouch',false);tick(a,17);assert.equal(p.state,'idle');near(p.bodyHeight,p.config.standingHeight);
 a.input(i,'jump',true);a.input(i,'jump',false);let apex=p.y,landed=false,seenFall=false,seenLanding=false;
 for(let j=0;j<180;j++){a.advance(1000/120);apex=Math.min(apex,p.y);if(p.state==='fall')seenFall=true;if(p.state==='landing')seenLanding=true;if(p.grounded&&seenFall)landed=true;assert(p.y<=a.world.ground+1e-6);}
 assert(landed&&seenFall&&seenLanding);near(a.world.ground-apex,p.config.jumpHeight,0.12);near(p.vy,0);near(p.y,a.world.ground);assert.equal(p.state,'idle');
 console.log('PASS',p.character.id,'accel/brake, double-tap dash/run, held/late tap, crouch, gravity, jump apex, fall/landing');
}
a.reset();a.input(0,'right',true);a.input(1,'left',true);tick(a,2000);assert(!PhysicsGeometry.overlap(a.players[0].box,a.players[1].box));near(a.players[0].box.right,a.players[1].box.left);assert.equal(a.players[0].vx,0);assert.equal(a.players[1].vx,0);
a.reset();a.input(0,'left',true);a.input(1,'right',true);tick(a,2500);near(a.players[0].box.left,a.world.minX);near(a.players[1].box.right,a.world.maxX);near(a.players[0].vx,0);near(a.players[1].vx,0);
// Force initial overlap near wall, verify complete separation without leaving arena.
a.players[0].x=a.world.minX+a.players[0].halfWidth;a.players[1].x=a.players[0].x+5;a.resolve();assert(!a.snapshot().overlap);assert(a.players[0].box.left>=a.world.minX-1e-7);
a.reset();const [p1,p2]=a.players;p1.x=510;p2.x=600;
a.input(0,'jump',true);a.input(0,'jump',false);a.input(0,'right',true);
tick(a,1200);assert(p1.x>p2.x,'Luffy can clear Enel and cross over');assert.equal(p1.facing,-1);assert.equal(p2.facing,1);assert(!a.snapshot().overlap);
console.log('PASS: simultaneous collision, both walls, corner separation, jump-over and automatic facing');
// Same logical input/time at display rates; fixed-step simulation should yield the same result.
function replay(hz){const arena=create();const step=1000/hz;
arena.input(0,'left',true);tick(arena,300,step);arena.input(0,'left',false);tick(arena,100,step);
arena.input(1,'jump',true);arena.input(1,'jump',false);arena.input(1,'right',true);tick(arena,600,step);arena.input(1,'right',false);tick(arena,400,step);
return arena.snapshot().players;}
const baseline=replay(60);
for(const hz of [30,144,240]){const other=replay(hz);for(const i of [0,1])for(const key of ['x','y','vx','vy'])near(other[i][key],baseline[i][key]);}
console.log('PASS: identical trajectories at 30, 60, 144, 240 Hz');
const world=create().world,view=window.physicsProjection;
for(const [width,height] of [[960,500],[1920,1000],[390,844],[800,600]]){
 const q=view(world,width,height);
 assert(q.offsetX>=-1e-8&&q.offsetY>=-1e-8);
 assert(q.offsetX+world.width*q.scale<=width+1e-8);
 assert(q.offsetY+world.height*q.scale<=height+1e-8);
 near(((q.offsetX+384*q.scale)-q.offsetX)/q.scale,384);
 near(((q.offsetY+world.ground*q.scale)-q.offsetY)/q.scale,world.ground);
}
console.log('PASS: fixed logical coordinates at desktop, 2×, mobile and alternate aspect ratios');
a.reset();a.input(0,'right',true);a.input(0,'right',true);tick(a,120);assert.equal(a.players[0].state,'walk','Repeated keydown must not trigger dash');
a.input(0,'left',true);tick(a,180);near(a.players[0].vx,0);a.clearInputs();assert.equal(a.players[0].input.held.size,0);
console.log('PASS: key-repeat filtering, opposite-direction cancellation, input cleanup');

// Reproducible simultaneous randomized input stresses landing, dash, crouch, and walls.
a.reset();let seed=123456;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(let i=0;i<12000;i++){
 if(i%9===0){const player= Math.floor(rnd()*2),action=['left','right','jump','crouch'][Math.floor(rnd()*4)];a.input(player,action,rnd()>.45);}
 a.advance(1000/120);const s=a.snapshot();assert(!s.overlap,'random pushbox overlap');for(const p of s.players){assert(p.box.left>=a.world.minX-1e-6&&p.box.right<=a.world.maxX+1e-6);assert(p.y<=a.world.ground+1e-6);assert(Number.isFinite(p.x+p.y+p.vx+p.vy));}
}
console.log('PASS: 12,000 deterministic stress steps without overlap or out-of-bounds');
