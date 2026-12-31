"""Reproducible extraction of the approved Nick Slayer source pack (Pillow, numpy, scipy).
Usage: python scripts/extract-nick-slayer.py ../nick-slayer-source
No source paintings are edited; alpha cleanup and nearest-neighbor normalization only.
"""
import json, hashlib, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, label
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1])
m=json.loads((src/'manifest.json').read_text())
char=root/'dist/assets/characters/nick-slayer'
vfx=root/'dist/assets/characters/nick-slayer/vfx'
char.mkdir(parents=True,exist_ok=True); vfx.mkdir(parents=True,exist_ok=True)
names={'Idle':'idle','Walk':'walk','Run':'run','Jump':'jump','Fall':'fall','Landing':'landing','Punch':'punch','Kick':'kick','Block':'block','HitReaction':'hit','AirPunch':'airPunch','AirKick':'airKick','KO':'defeat','Victory':'victory','MonsterToss':'special','MonsterPowerActivation':'activation'}
# Consistent source scale on equal-size sheets, separate scale for small-cell source sheets.
# Root X offsets follow the planted stance rather than extended limbs. Air Y follows the
# bottom of the feet, so all world-height motion is supplied by the physics engine.
scale={'air_attacks':.36,'monster_toss':.40,'monster_power_activation':.36}
roots={'idle':222,'walk':219,'run':218,'jump':222,'fall_landing':225,'punch':221,'kick':218,'block_hit':222,'ko':224,'victory':223,'air_attacks':175,'monster_toss':142,'monster_power_activation':[196,186,174,168,201,187,178,177,197,186,177,172]}
dur={'idle':[125]*8,'walk':[90]*8,'run':[72]*8,'jump':[85]*8,'fall':[80]*4,'landing':[55]*4,'punch':[32,32,32,32,32,32,30,30],'kick':[43,43,43,44,44,43,43,43],'block':[70,70,70,120],'hit':[75,75,85,110],'airPunch':[39]*6,'airKick':[50]*6,'defeat':[112,112,112,112,112,112,112,600],'victory':[150,150,150,150,150,150,150,600],'special':[156.25]*8+[125]*2+[500/6]*6,'activation':[50]*12}
# Only low-opacity residual haze is removed from character edges. Detached fragments
# outside a 5 px neighborhood of the principal silhouette are ignored; VFX keep
# independent particles and any intentional connected translucent glow.
def clean(im,fx):
 arr=np.array(im); a=arr[:,:,3]; strong=a>=32
 if fx:
  keep=(a>8)&binary_dilation(strong,iterations=7)
 else:
  labs,n=label(strong);counts=np.bincount(labs.ravel());counts[0]=0
  main=labs==counts.argmax()
  keep=(a>8)&binary_dilation(main,iterations=5)
 arr[~keep]=0
 return Image.fromarray(arr,'RGBA')
def save(im,path):
 im.save(path,lossless=True,exact=True,method=6)
 assert Image.open(path).convert('RGBA').tobytes()==im.tobytes()
animations={}; effects={};audit=[]
for a in m['assets']:
 p=src/a['file']; original=Image.open(p).convert('RGBA')
 assert original.size==tuple(a['source_size_px']) and hashlib.sha256(p.read_bytes()).hexdigest()==a['sha256']
 if p.stem=='base':
  base=clean(original,False);box=base.getchannel('A').getbbox();base=base.crop(box);base.thumbnail((420,660),Image.Resampling.NEAREST);save(base,char/'reference.webp');continue
 fx=a['file'].startswith('vfx/'); stem=p.stem;k=scale.get(stem,.30)
 for seq in a['sequences']:
  key=seq['name'] if fx else names[seq['name']]
  cells=a['candidate_cells'][seq['start_frame_1_based']-1:seq['end_frame_1_based']]
  frames=[]; canvases=[]
  for c in cells:
   rect=c['candidate_cell_xyxy']; raw=original.crop(rect); im=clean(raw,fx)
   bb=im.getchannel('A').getbbox(); assert bb
   high=im.getchannel('A').point(lambda x:255 if x>=128 else 0).getbbox();assert high
   if fx:
    ratio=.25
    # Common centered pivot keeps the charge ring/impact stable as it expands.
    px,py=raw.width/2,raw.height/2
   else:
    ratio=k;px=roots[stem];px=px[c['frame']-1] if isinstance(px,list) else px
    py=high[3]
   trimmed=im.crop(bb); resized=trimmed.resize((max(1,round(trimmed.width*ratio)),max(1,round(trimmed.height*ratio))),Image.Resampling.NEAREST)
   # Extra padding also ensures the pivot is inside the crop even for sparse VFX.
   dx=round((bb[0]-px)*ratio);dy=round((bb[1]-py)*ratio)
   left=min(dx,0)-3;top=min(dy,0)-3;right=max(dx+resized.width,0)+3;bottom=max(dy+resized.height,0)+3
   frame=Image.new('RGBA',(right-left,bottom-top));frame.paste(resized,(dx-left,dy-top))
   assert frame.getchannel('A').getbbox() and frame.getchannel('A').getbbox()[0]>=2
   canvases.append(frame);frames.append({'pivot':[-left,-top],'sourceRect':rect})
  w=max(im.width for im in canvases);h=max(im.height for im in canvases)
  cols=min(4,len(cells));atlas=Image.new('RGBA',(cols*w,((len(cells)+cols-1)//cols)*h))
  file=key+'.webp'
  for i,(frame,f) in enumerate(zip(canvases,frames)):
   x=(i%cols)*w;y=(i//cols)*h;atlas.paste(frame,(x,y))
   f.update({'src':file,'rect':[x,y,frame.width,frame.height]})
   if not fx:f['duration']=dur[key][i]
  save(atlas,(vfx if fx else char)/file)
  if fx: effects[key]={'file':file,'frames':frames,'size':list(atlas.size)}
  else: animations[key]={'label':{'special':'Special Attack','hit':'Hit Reaction','airPunch':'Air Punch','airKick':'Air Kick','activation':'Monster Power Activation','defeat':'Defeat'}.get(key,seq['name']),'loop':key in ['idle','walk','run'],'scale':1,'kind':'locomotion' if key in ['idle','walk','run'] else 'airborne' if key in ['jump','fall'] else 'guard' if key=='block' else 'attack','frames':frames}
  audit.append({'sequence':key,'frames':len(frames),'atlas':list(atlas.size),'source':a['file']})
(char/'frames.js').write_text('window.NICK_SLAYER_ART='+json.dumps(animations,separators=(',',':'))+';\n')
(vfx/'manifest.js').write_text('window.NICK_SLAYER_VFX='+json.dumps(effects,separators=(',',':'))+';\n')
(char/'asset-audit.json').write_text(json.dumps({'sourcePack':m['package_version'],'sequences':audit,'sourceHashes':{a['file']:a['sha256'] for a in m['assets']}},indent=2)+'\n')
print(f"{sum(len(a['frames']) for a in animations.values())} character; {sum(len(a['frames']) for a in effects.values())} VFX frames")
# QA contact sheet, not shipped. Center all pivots on common guides.
out=Image.new('RGB',(16*168,len(animations)*158),'#25212d');d=ImageDraw.Draw(out)
for row,(key,a) in enumerate(animations.items()):
 d.text((3,row*158+4),key,fill='white')
 sheet=Image.open(char/a['frames'][0]['src'])
 for i,f in enumerate(a['frames']):
  x,y,w,h=f['rect'];frame=sheet.crop((x,y,x+w,y+h));px=i*168+84;py=row*158+146
  d.line((i*168,py,(i+1)*168-1,py),fill='#52505e');out.paste(frame,(px-f['pivot'][0],py-f['pivot'][1]),frame)
  d.text((i*168+4,row*158+18),str(i+1),fill='#aaa')
out.save(root.parent/'nick-normalized-contact.png')
