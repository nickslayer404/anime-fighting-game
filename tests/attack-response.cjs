// Browser smoke check for existing menus, controls, sprites and cooldowns.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  let reports=0;
  page.on('console',m=>{if(m.type()==='error'&&!m.location().url?.includes('/assets/audio/')&&reports++<8)console.log('Page error',m.text().slice(0,350))});
  page.on('response',r=>{if(r.status()>=400&&!r.url().includes('/assets/audio/')&&!r.url().endsWith('/favicon.ico'))errors.push(r.url())});
  await page.goto(process.env.GAME_URL||pathToFileURL(path.resolve('dist/index.html')).href);
  await page.waitForFunction(()=>typeof window.previewDiagnostics==='function',null,{timeout:60000}).catch(async e=>{
    console.log('Load status',await page.locator('#load-status').textContent());throw e;
  });
  const click=selector=>page.locator(selector).click();
  await page.evaluate(()=>{
    let current=null;
    const now=()=>performance.now();
    const p=CombatArena.prototype,v=CombatView.prototype;
    const input=p.input,draw=v.draw,advance=p.advance;
    window.rows=[];window.events=[];window.stalls=[];
    for(const type of ['event','longtask','long-animation-frame']){
      if(!PerformanceObserver.supportedEntryTypes.includes(type))continue;
      new PerformanceObserver(list=>{for(let x of list.getEntries()){
        if(type==='event'){if(x.name==='keydown')events.push([x.startTime,x.duration]);}
        else stalls.push([type,x.startTime,x.duration,x.scripts?.map(s=>[s.sourceFunctionName,s.duration,s.forcedStyleAndLayoutDuration])])
      }}).observe({type,durationThreshold:16});
    }
    addEventListener('keydown',e=>{
      if(!['KeyF','KeyG','KeyE','KeyR','KeyJ','KeyK','KeyO','KeyU'].includes(e.code))return;
      current={key:e.code,t:e.timeStamp,q:now()-e.timeStamp};
    },true);
    p.input=function(i,k,d,...rest){
      if(current&&d){current.i=i;current.handle=now()-current.t}
      return input.call(this,i,k,d,...rest);
    };
    p.advance=function(dt){
      if(current&&current.step==null){current.step=now()-current.t;current.dt=dt}
      return advance.call(this,dt)
    };
    v.draw=function(game,...rest){
      const start=now(),out=draw.call(this,game,...rest);
      if(current&&game.fighters[current.i]?.attack){
        const r=current;current=null;
        r.draw=now()-start;r.total=now()-r.t;r.round=game.stateTime;
        rows.push(r);requestAnimationFrame(()=>r.next=now()-r.t);
      }
      return out;
    };
  });
  await click('#menu-versus');
  for(const [a,b] of [['luffy','enel'],['mitsos','nick-slayer'],['nick-slayer','luffy'],['enel','mitsos']]){
   if(a!=='luffy')await click('#return-selection');
   await click('#select-roster-1 [data-pick="'+a+'"]');
   await click('#select-roster-2 [data-pick="'+b+'"]');
   const spectate=a==='nick-slayer'&&b==='enel';
   await click(spectate?'#select-spectate':'#select-local');
   await click('#select-confirm-1');await click('#select-confirm-2');
   await click('#select-start');await click('#arena-roster [data-arena=onigashima]');
   await click('#arena-confirm');await click('#vs-skip');
   await page.waitForFunction(()=>window.previewDiagnostics().combat?.matchState==='FIGHTING');
   let seed=812;
   await page.evaluate(()=>{
     window.changes=0;window.frames=0;
     window.mo=new MutationObserver(list=>changes+=list.length);
     mo.observe(document.querySelector('#combat-hud'),{subtree:true,attributes:true,childList:true});
     const count=()=>{if(window.mo){frames++;requestAnimationFrame(count)}};count();
   });
   for(const key of (a==='luffy'?'r':'f')+'jfgkjegokjfkgjffjkgfkjeofgjkgfjg'){
     const idx='jkou'.includes(key)?1:0;
     await page.waitForFunction(i=>{const p=previewDiagnostics().combat.players[i];return !p.attack&&!p.hitStun&&!p.reactionKind},idx);
     await page.waitForTimeout(3+((seed=seed*16807%2147483647)%65));
     const n=await page.evaluate(()=>rows.length);
     await page.keyboard.press(key);
     await page.waitForFunction(n=>rows.length>n,n,{timeout:2500});
   }
   await page.waitForTimeout(500);
   const report=await page.evaluate(()=>{
     const f=x=>+x.toFixed(1),quant=arr=>{const d=arr.sort((a,b)=>a-b);return [.5,.95,1].map(k=>f(d[Math.ceil(k*d.length)-1]))};
     const results=rows.map(r=>({...r,paint:events.find(e=>Math.abs(e[0]-r.t)<1)?.[1]||0}));
     const timings=Object.fromEntries(['q','handle','step','draw','total','next','paint'].map(k=>[k,quant(results.map(r=>r[k]??0))]));
     const slow=results.filter(r=>r.total>35||r.paint>50||r.next>60).map(r=>[r.key,f(r.round),f(r.q),f(r.step),f(r.draw),f(r.total),f(r.next),r.paint,stalls.filter(s=>s[1]+s[2]>=r.t&&s[1]<=r.t+r.next).map(s=>[s[0],f(s[2]),s[3]?.slice(0,2)])]);
     mo.disconnect();window.mo=null;
     const out={first:[results[0].key,f(results[0].total),results[0].paint],mutationsPerFrame:f(changes/frames),over50:results.filter(x=>x.paint>50).length,raw:results.map(r=>[f(r.handle),f(r.total),r.paint]),count:results.length,timings,slow:slow.slice(0,6),countSlow:slow.length,paintEvents:results.filter(x=>x.paint).length};
     rows.length=0;events.length=0;stalls.length=0;return out;
   });console.log("SAMPLE",a,JSON.stringify(report));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
