const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const file=path.resolve(__dirname,'../dist/assets/audio/music/battle/very-very-very-strongest.mp3');
const hash='9bbf7892b11ee7515a8f24305d148785ba1095df2a68416aef323957549bc874';
const valid=bytes=>crypto.createHash('sha256').update(bytes).digest('hex')===hash;
if(!fs.existsSync(file)||!valid(fs.readFileSync(file))){
  const bytes=Buffer.concat([fs.readFileSync(file+'.part1'),fs.readFileSync(file+'.part2')]);
  if(!valid(bytes))throw Error('Battle audio checksum mismatch');
  fs.writeFileSync(file,bytes);
}
console.log('PASS original battle MP3 SHA-256 verified');
