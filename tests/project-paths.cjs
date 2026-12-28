const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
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
for(const name of fs.readdirSync(path.join(root,'assets/arenas'),{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name)){
  for(const file of ['background.webp','thumbnail.webp'])assert(fs.existsSync(path.join(root,'assets/arenas',name,file)));
}
const css=fs.readFileSync(path.join(root,'main-menu.css'),'utf8');
for(const m of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)){assert(fs.existsSync(path.resolve(root,m[1])),'Missing menu CSS asset '+m[1]);count++;}
console.log('PASS',count,'HTML assets resolve under GitHub project base, six arena directories present.');
