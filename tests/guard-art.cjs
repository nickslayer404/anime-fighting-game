const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('http://127.0.0.1:8112/');
  await page.waitForFunction(()=>window.previewDiagnostics);
  await page.evaluate(()=>{
   const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage;
   window.seen=[];
   proto.drawImage=function(img,...args){
    if(this.canvas.id==='canvas'&&img.src?.includes('/luffy/')&&args.length===8){
      const m=this.getTransform();
      seen.push([img.src.split('/').pop(),args[0],args[1],Math.abs(m.a/m.d)]);
    }
    return draw.call(this,img,...args)
   };
  });
  const click=s=>page.locator(s).click();
  for(const s of ['#menu-versus','#menu-local','#select-roster-1 [data-pick="luffy"]','#select-roster-2 [data-pick="enel"]','#select-confirm-1','#select-confirm-2','#arena-roster [data-arena=onigashima]','#arena-confirm','#vs-skip'])await click(s);
  await page.waitForFunction(()=>previewDiagnostics().combat?.matchState==='FIGHTING');
  await page.locator('#canvas').focus();
  await page.keyboard.down('h');await page.keyboard.down('l');
  await page.waitForFunction(()=>previewDiagnostics().combat.players.every(p=>p.guarding&&p.frame===3));
  await page.evaluate(()=>seen.length=0);
  await page.waitForTimeout(1700);
  const frames=await page.evaluate(()=>seen);
  assert(frames.length>10&&frames.every(x=>x[0]==='block.webp'&&x[1]===1280));
  await page.keyboard.down('s');await page.waitForFunction(()=>seen.some(x=>x[0]==='Luffy-crouchBlock.webp'));
  await page.waitForTimeout(450);await page.evaluate(()=>seen.length=0);await page.waitForTimeout(1000);
  const crouched=await page.evaluate(()=>seen);assert(crouched.length>10&&crouched.every(x=>x[0]==='Luffy-crouchBlock.webp'&&x[1]===768&&x[2]===320));
  console.log('PASS held frames',frames.length,crouched.length);
  for(const k of ['s','h','l'])await page.keyboard.up(k);
  await page.waitForFunction(()=>previewDiagnostics().combat.players.every(p=>!p.guarding));
  for(const [key,name] of [['e','powerStrike'],['f','uppercut'],['g','sweep']]){
    if(key!=='e')await page.keyboard.down('s');
    await page.evaluate(()=>seen.length=0);
    await page.keyboard.press(key);
    await page.waitForFunction(n=>seen.some(x=>x[0]==='Luffy-'+n+'.webp'),name);
    await page.waitForFunction(()=>!previewDiagnostics().combat.players[0].attack);
    const cells=await page.evaluate(n=>seen.filter(x=>x[0]==='Luffy-'+n+'.webp'),name);
    assert(cells.length>5&&cells.every(x=>Math.abs(x[3]-cells[0][3])<.0001));
    console.log('PASS stable proportions',name,cells.length);
    await page.keyboard.up('s');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
