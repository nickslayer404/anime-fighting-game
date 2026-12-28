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

// The previous MP3 remains a historical asset; the active playlist is verified independently.
const playlist={
  'a-orchestral-rock.ogg':'562adcbf977213229f017d0f6d6338ce28ae25b7e19fe132529bad9d82fd0567',
  'c-japanese-rock.ogg':'b195969f4c83b1dae63ea75d9f237b2dd0c617ee5f9d8191c2d812399e11a8f1',
  'd-pirate-orchestral.ogg':'7f54b3bde289d33d09f23358df3d91db77c0b4502c5c3b0fe6fb8c899d893279'
};
for(const [name,expected] of Object.entries(playlist)){const bytes=fs.readFileSync(path.join(path.dirname(file),name));if(crypto.createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Battle playlist checksum mismatch: '+name);}
console.log('PASS three approved battle playlist Ogg assets SHA-256 verified');

const menuPlaylist={
  'd-sails-of-freedom.ogg':'a4ba4d8b0e162811e9f0718bb1e34f06e2d8cd8e4ec4972c245a7d91db6c6494',
  'f-the-golden-voyage.ogg':'f9bccaf491297bd91db28b749f0192b42e2e9b07769bc1f1b92c853d03f9c976'
};
for(const [name,expected] of Object.entries(menuPlaylist)){const bytes=fs.readFileSync(path.join(path.dirname(file),'../menu',name));if(crypto.createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Menu playlist checksum mismatch: '+name);}
console.log('PASS two approved menu Ogg assets SHA-256 verified');

const uiSfx={
  'menu-back.wav':'b58c81463b3d340c994a801bf0fefc59131ffe8eb89789d5df79aa94fe73ec39',
  'menu-confirm.wav':'7ff34d38723e2af0af722d5dbc9692283da76ceafcbe66d50f52ba679a3c8467',
  'menu-navigation.wav':'c7c262a711321f5fa85fd362b1eed9c19d90002c5a37490f290495d17209c3d8'
};
for(const [name,expected] of Object.entries(uiSfx)){const bytes=fs.readFileSync(path.join(path.dirname(file),'../../sfx/ui',name));if(crypto.createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('UI SFX checksum mismatch: '+name);}
console.log('PASS three approved UI WAV assets SHA-256 verified');
