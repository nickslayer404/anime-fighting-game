"""Extract approved V2 delta sheets, without repainting source pixels."""
import hashlib,json,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import label,binary_dilation,binary_fill_holes
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]); m=json.loads((src/'manifest.json').read_text())
char=root/'dist/assets/characters/nick-slayer'; vfx=root/'dist/assets/characters/nick-slayer/vfx'
def readjs(p): return json.loads(p.read_text().split('=',1)[1].rstrip(';\n'))
art=readjs(char/'frames.js'); effects={}; audit=[]; contact=[]
def savejs(p,var,obj):p.write_text('window.'+var+'='+json.dumps(obj,separators=(',',':'))+';\n')
def clear(a,mask):
 a=a.copy();a[~mask]=0;return a
def clean(a,fx=False):
 alpha=a[:,:,3]; strong=alpha>=128
 if fx: keep=(alpha>=128)|((alpha>=45)&binary_dilation(strong,iterations=2))
 else:
  labs,n=label(strong);counts=np.bincount(labs.ravel());counts[0]=0
  keep=(alpha>=12)&binary_dilation(labs==counts.argmax(),iterations=4)
 return clear(a,keep)
def fit(a,ratio,px,py):
 im=Image.fromarray(a);bb=im.getchannel('A').getbbox();assert bb
 trim=im.crop(bb);trim=trim.resize(tuple(max(1,round(n*ratio)) for n in trim.size),Image.Resampling.NEAREST)
 dx,dy=round((bb[0]-px)*ratio),round((bb[1]-py)*ratio)
 left,top=min(dx,0)-3,min(dy,0)-3
 frame=Image.new('RGBA',(max(dx+trim.width,0)+3-left,max(dy+trim.height,0)+3-top))
 frame.paste(trim,(dx-left,dy-top))
 return frame,[-left,-top]
def atlas(key,rows,folder,durations=None,old=None):
 w=max(f.width for f,_,_ in rows);h=max(f.height for f,_,_ in rows);cols=min(4,len(rows))
 sheet=Image.new('RGBA',(w*cols,h*((len(rows)+cols-1)//cols)));frames=[];file=key+'.webp'
 for i,(f,pivot,rect) in enumerate(rows):
  x=i%cols*w;y=i//cols*h;sheet.paste(f,(x,y));item={'pivot':pivot,'sourceRect':rect,'src':file,'rect':[x,y,f.width,f.height]}
  if durations:item['duration']=durations[i]
  frames.append(item)
 sheet.save(folder/file,lossless=True,exact=True,method=6)
 assert Image.open(folder/file).convert('RGBA').tobytes()==sheet.tobytes()
 contact.append((key,rows))
 if old is not None:art[key]={**old,'frames':frames}
 else:effects[key]={'file':file,'size':list(sheet.size),'frames':frames}
 audit.append({'sequence':key,'frames':len(rows),'atlas':list(sheet.size)})
groups={}
for obj in m['files']:
 p=src/obj['path']; im=Image.open(p)
 assert hashlib.sha256(p.read_bytes()).hexdigest()==obj['sha256'] and im.size==(obj['width'],obj['height']) and im.mode==obj['mode']
 if not obj['animation_frames']:continue
 w,h=im.size;cols,rs=obj['columns'],obj['rows'];key=p.stem
 for j in range(rs):
  for i in range(cols):
   bounds=[round(i*w/cols),round(j*h/rs),round((i+1)*w/cols),round((j+1)*h/rs)]
   a=np.array(im.crop(bounds))
   if key=='projectile_impact':
    # Low-alpha grey plate is not part of the authored green VFX. Split can
    # silhouette from the trail using dark opaque connected component + holes.
    a=clear(a,a[:,:,3]>=128)
    if j==0:
     rgb=a[:,:,:3]; dark=(rgb.max(2)<100)&(a[:,:,3]>0);labs,n=label(dark);counts=np.bincount(labs.ravel());counts[0]=0
     body=binary_fill_holes(labs==counts.argmax()); ys,xs=np.where(body);x0,x1=xs.min(),xs.max()+1;y0,y1=ys.min(),ys.max()+1
     # Grey metallic caps are contiguous with the dark body; include the whole bounding rectangle.
     # The trail is strictly left of the black body's edge; prevent overlap.
     bmask=np.zeros(body.shape,bool);bmask[y0-9:y1+9,x0:x1]=True
     center=((x0+x1)/2,(y0+y1)/2)
     groups.setdefault('MonsterProjectile',[]).append((*fit(clear(a,bmask),.16,*center),bounds))
     trail=np.zeros_like(bmask);trail[:,:x0]=True
     groups.setdefault('MonsterTrail',[]).append((*fit(clear(a,trail),.16,x0,center[1]),bounds))
    else: groups.setdefault('MonsterImpact',[]).append((*fit(a,.19,a.shape[1]/2,a.shape[0]/2),bounds))
   elif key=='toxic_flame_aura':
    a=clean(a,True);groups.setdefault('MonsterAura',[]).append((*fit(a,.39,224,220),bounds))
   else:
    a=clean(a); ys,xs=np.where(a[:,:,3]>=128);assert len(xs)
    assert xs.min()>2 and xs.max()<a.shape[1]-3 and ys.min()>2 and ys.max()<a.shape[0]-3
    if key=='fighter_fall': k='fall';ratio=.175;px=275
    elif key=='classic_crouch': k='crouch';ratio=.17;px=248
    else: k='special';ratio=.29;px=222 if key.endswith('preparation') else 204
    groups.setdefault(k,[]).append((*fit(a,ratio,px,ys.max()+1),bounds))
assert sum(len(v) for k,v in groups.items() if k!='MonsterTrail')==40
for k in ['fall','crouch','special']:
 old=art.get(k,{'label':'Crouch','loop':False,'scale':1,'kind':'guard'})
 durations={'fall':[80]*4,'crouch':[65]*4,'special':[156.25]*8+[125]*2+[500/6]*6}[k]
 atlas(k,groups[k],char,durations,old)
for k in ['MonsterAura','MonsterProjectile','MonsterTrail','MonsterImpact']:atlas(k,groups[k],vfx)
savejs(char/'frames.js','NICK_SLAYER_ART',art);savejs(vfx/'manifest.js','NICK_SLAYER_VFX',effects)
(char/'v2-audit.json').write_text(json.dumps({'sourceFrames':40,'derivedTrailFrames':4,'sequences':audit,'sourceHashes':{o['path']:o['sha256'] for o in m['files']}},indent=2))
# Contact sheet uses same root and actual game-size pixels.
out=Image.new('RGB',(16*148, len(contact)*160),'#272532');d=ImageDraw.Draw(out)
for j,(key,rows) in enumerate(contact):
 d.text((4,j*160+2),key,fill='white')
 for i,(f,p,_) in enumerate(rows):
  x=i*148+74;y=j*160+140 if key in ['fall','crouch','special'] else j*160+85
  d.line((i*148,y,(i+1)*148-1,y),fill='#5a5360')
  out.paste(f,(x-p[0],y-p[1]),f)
out.save(root.parent/'tmp/nick-v2-normalized.png')
print('40 verified source frames; 4 separately extracted trail layers')
