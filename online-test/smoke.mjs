import assert from 'node:assert/strict';
const url=process.argv[2]||'http://127.0.0.1:8787';
assert.match(await (await fetch(url)).text(),/Host Room/);
async function player(){
 const ctx=await browser.newContext();
 const p=await ctx.newPage();p.setDefaultTimeout(6500);
 await p.goto(url);return p;
}
import {chromium} from 'playwright-core';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
try{
const a=await player(),b=await player(),c=await player();
const join=async(p,id)=>{await p.fill('#code',id);await p.click('form button')};
const verify=(p,selector,t)=>p.waitForFunction(([selector,t])=>document.querySelector(selector).textContent.includes(t),[selector,t]);
await a.click('#host');await a.waitForSelector('#id');const id=await a.innerText('#id');assert.equal(id.length,8);
await join(b,id);await verify(a,'#msg','Ready');await verify(b,'#me','P2');
await join(c,id);await verify(c,'#msg','Αδυναμία');
await a.click('#ready');await b.click('#ready');await a.waitForSelector('#inputs');await b.waitForSelector('#inputs');
await a.keyboard.press('f');await verify(b,'#p1','PUNCH');
await b.keyboard.press('g');await verify(a,'#p2','KICK');
console.log('PASS room capacity, ready, keyboard in both directions');
await b.click('#leave');await b.waitForSelector('#home');await verify(a,'#msg','Περιμένεις');
await join(c,id);await verify(a,'#msg','Ready');
await a.click('#leave');await a.waitForSelector('#home');await verify(c,'#msg','host');
await join(b,id);await verify(b,'#msg','Αδυναμία');
console.log('PASS rejoin, host exit and expired code');
}finally{await browser.close()}
