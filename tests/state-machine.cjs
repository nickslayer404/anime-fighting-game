const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../dist'),window={};
const context=vm.createContext({window});
for(const p of ['src/animation.js','src/motion.js','assets/characters/luffy/character.js','assets/characters/enel/character.js'])vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),context);
const {Animator,FighterMotion,CHARACTERS}=window;
for(const c of Object.values(CHARACTERS)){
  const a=new Animator(c),m=new FighterMotion(a);
  assert.equal(m.state,'idle');
  m.update(100,{horizontal:1});assert.equal(m.state,'walk');assert.equal(m.x,499.5);
  const phase=a.progress;
  m.update(0,{horizontal:1,running:true});assert.equal(m.state,'run');assert(Math.abs(phase-a.progress)<.001,'Walk to run should preserve normalized playback phase');
  m.update(100,{horizontal:1,running:true});assert.equal(m.x,538.5);
  m.update(16,{});assert.equal(m.state,'idle');
  assert(m.request('punch'));assert.equal(m.state,'punch');
  assert.equal(m.request('special'),false,'Attacks cannot be interrupted immediately');
  m.update(100,{horizontal:-1});assert.equal(m.facing,1,'Attack facing stays locked');
  for(let i=0;i<5;i++){if(a.progress>=.65)break;m.update(100);}
  assert(a.progress>=.65);assert.equal(m.request('special'),false,'Near-end request is buffered');assert.equal(m.buffer,'special');
  for(let i=0;i<10&&m.state==='punch';i++)m.update(50);
  assert.equal(m.state,'special','Buffered move starts after action completes');
  assert(m.request('hit'));assert.equal(m.state,'hit','Hit reaction has priority');
  m.request('jump',{force:true});m.update(100);m.update(100);m.update(100);
  assert(m.y<m.ground);for(let i=0;i<15;i++)m.update(100);assert.equal(m.y,m.ground);assert.equal(m.state,'idle');
  a.play('special',{restart:true,loop:false});a.setRate(2);a.update(a.duration);assert(a.finished);assert.equal(a.index,a.animation.frames.length-1);
  a.seek(0);assert(!a.finished);a.setLoop(true);a.step(-1);assert.equal(a.index,a.animation.frames.length-1);a.step(1);assert.equal(a.index,0);
  a.setLoop(false);a.step(-1);assert.equal(a.index,0);a.seek(100);assert.equal(a.index,a.animation.frames.length-1);
  console.log('PASS',c.id,'phase continuity, input lock/buffer, direction lock, priority hit, jump, non-loop end, rate, seek and step');
}
