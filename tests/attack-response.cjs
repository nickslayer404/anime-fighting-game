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
    window.tim=[];
    for(const k of ['drawImage','fillText','strokeText','measureText','fillRect','restore','save']){
      let proto=CanvasRenderingContext2D.prototype,fn=proto[k];
      proto[k]=function(...args){
        let t=now();const out=fn.apply(this,args);let elapsed=now()-t;
        if(elapsed>1)tim.push([k,Math.round(elapsed),typeof args[0]==='string'?args[0]:args[0]?.naturalWidth]);
        return out;
      }
    }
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
   if(process.env.MODE==='warm')await page.evaluate(()=>{
     const c=document.createElement('canvas').getContext('2d');
     for(let [font,s] of [['bold 10px monospace','SPECIAL'],['bold 21px system-ui, sans-serif','Gum-Gum'],['italic 900 20px system-ui, sans-serif','−123']]){
       c.font=font;c.fillText(s,2,24);c.measureText(s);
     }
   });
   await click('#arena-confirm');await click('#vs-skip');
   await page.waitForFunction(()=>window.previewDiagnostics().combat?.matchState==='FIGHTING');
   await page.keyboard.press('r');
   await page.waitForFunction(()=>rows.length>0);
   console.log('SAMPLE',process.env.MODE,JSON.stringify(await page.evaluate(()=>[rows[0],tim.slice(-10)])));
   break;
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
