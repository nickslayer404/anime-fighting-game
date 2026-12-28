const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
 try {
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:4173/anime-fighting-game/');
  await page.waitForFunction(()=>window.previewDiagnostics);
  const a=()=>page.evaluate(()=>window.previewDiagnostics().audio);
  const ready=()=>page.waitForFunction(()=>window.previewDiagnostics().audio.playing,null,{timeout:45000});
  assert.equal((await a()).music,.4);assert(!(await a()).playing);
  await page.locator('#menu-settings').click();await page.locator('#menu-audio').click();
  await page.waitForFunction(()=>window.previewDiagnostics().audio.status==='ready',null,{timeout:45000});
  await page.locator('#music-volume').fill('37');await page.locator('#sfx-volume').fill('20');
  await page.locator('#audio-mute').check();assert((await a()).muted);await page.locator('#audio-mute').uncheck();
  assert.equal((await a()).music,.37);assert.equal((await a()).sfx,.2);await page.locator('#audio-close').click();await page.locator('#menu-settings-back').click();await page.locator('#menu-versus').click();
  await page.locator('#select-confirm-1').click();await page.locator('#select-confirm-2').click();await page.locator('#select-start').click();
  await page.locator('#arena-confirm').click();await page.waitForFunction(()=>window.previewDiagnostics().mode==='vs');
  await page.locator('#vs-skip').click();await ready();
  let s=await a();assert(s.active&&s.playing&&s.loop);assert.equal(s.context,'running');assert.equal(s.loopStart,.56);assert.equal(s.loopEnd,313.48);
  assert(['INTRO','COUNTDOWN'].includes(await page.evaluate(()=>window.previewDiagnostics().combat.matchState)));
  await page.waitForFunction(()=>window.previewDiagnostics().combat.matchState==='FIGHTING',null,{timeout:15000});
  assert((await a()).playing);await page.locator('#reset').click();await ready();
  assert.equal(await page.evaluate(()=>window.previewDiagnostics().combat.matchState),'INTRO');
  await page.locator('#change-arena').click();assert(!(await a()).playing);await page.locator('#arena-roster [data-arena=wano]').click();await page.locator('#arena-confirm').click();await page.waitForFunction(()=>window.previewDiagnostics().mode==='vs');await page.locator('#vs-skip').click();await ready();assert((await a()).playing);
  await page.locator('#return-selection').click();assert(!(await a()).playing);
  await page.reload();await page.waitForFunction(()=>window.previewDiagnostics);assert.equal((await a()).music,.37);assert.equal((await a()).sfx,.2);assert(!(await a()).playing);
  assert.deepEqual(errors,[]);
  console.log('PASS real browser audio: original MP3 decoded and played in intro/countdown/fight, loop bounds, rematch, arena change, stop, independent settings and persistence');
 } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
