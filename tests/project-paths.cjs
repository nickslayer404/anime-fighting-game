const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const root=path.resolve(__dirname,'../dist');
const origin=new URL('https://example.invalid/anime-fighting-game/');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
let count=0;
for(const match of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)){
  if(match[1].startsWith('#'))continue;
  const url=new URL(match[1],origin);
  assert(url.href.startsWith(origin.href),'Non-project asset '+match[1]);
  assert(fs.existsSync(path.resolve(root,decodeURIComponent(url.pathname.slice(origin.pathname.length)))),'Missing asset '+match[1]);count++;
}
const window={};vm.runInNewContext(fs.readFileSync(path.join(root,'assets/arenas/registry.js'),'utf8'),{window});
assert.equal(window.ARENAS.length,8);assert(!window.ARENAS.some(a=>a.id==='wano'));
for(const arena of window.ARENAS)for(const file of [arena.background,arena.thumbnail])assert(fs.existsSync(path.join(root,file)),file);
const css=fs.readFileSync(path.join(root,'main-menu.css'),'utf8');
for(const m of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)){assert(fs.existsSync(path.resolve(root,m[1])),'Missing menu CSS asset '+m[1]);count++;}
console.log('PASS',count,'HTML assets resolve under GitHub project base, eight registered arena backgrounds and thumbnails present.');
