"""Normalize Mitsos V2 preflight crops into lossless atlases; keep eye overlays separate.
Usage: python scripts/extract-mitsos.py ../tmp/mitsos-v2-preflight
"""
from pathlib import Path
import sys,json, numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import label,binary_dilation
root=Path(__file__).resolve().parents[1]
src=Path(sys.argv[1]); audit=json.loads((src/'asset-preflight.json').read_text())
char=root/'dist/assets/characters/mitsos';fx=root/'dist/assets/characters/mitsos/vfx'
char.mkdir(parents=True,exist_ok=True);fx.mkdir(parents=True,exist_ok=True)
keys={'air-punch':'airPunch','air-kick':'airKick','hit-reaction':'hit','wrench-toss':'special','rage-activation':'activation','rage-deactivation':'return'}
ratios={'idle':.25,'walk':.26,'run':.25,'jump':.26,'fall':.26,'landing':.26,'crouch':.26,'block':.26,'punch':.26,'kick':.26,'air-punch':.33,'air-kick':.33,'hit-reaction':.167,'victory':.27,'defeat':.25,'wrench-toss':.26,'rage-activation':.25,'rage-deactivation':.22,'wrench-projectile':.058,'mechanic-sparks':.15,'wrench-impact':.15,'dark-rage-aura':.34,'steam':.14}
dur={'idle':125,'walk':90,'run':72,'jump':85,'fall':80,'landing':55,'crouch':65,'block':70,'punch':35,'kick':45,'airPunch':40,'airKick':52,'hit':80,'victory':150,'defeat':120,'special':100,'activation':80,'return':90}
effects={'wrench-projectile','wrench-impact','mechanic-sparks','dark-rage-aura','steam'}
animations={}; vfx={};eyes={}; stats={}; previews=[]
eye_rows={
'idle':[(24,25),(23,24),(22,23),(22,23),(24,25),(24,24),(24,24),(24,24)],
'walk':[(23,23),(23,23),(23,23),(24,24),(23,23),(23,23),(23,23),(23,23)],
'run':[(26,26),(26,27),(26,27),(26,26),(26,26),(26,26),(26,26),(25,26)],
'jump':[(22,23),(23,23),(22,24),(22,22),(22,22),(22,22),(22,24),(22,22)],
'fall':[(22,22),(22,23),(22,23),(22,23)],'landing':[(23,24),(23,23),(23,23),(22,22)],
'crouch':[(24,24),(24,24),(24,24),(25,25)],'block':[(24,24),(25,25),(25,25),(25,25)],
'punch':[(25,25),(25,25),(25,25),(25,25),(25,25),(24,25),(25,25),(25,25)],
'kick':[(25,25),(25,25),(24,24),(24,25),(24,24),(24,24),(24,25),(23,24)],
'airPunch':[(27,27),(25,26),(24,26),(25,26),(25,26),(27,28)],
'airKick':[(27,28),(25,26),(26,26),(26,27),(26,27),(26,27)],
'hit':[(24,24),(17,23),(27,28),(24,24)],
'victory':[(24,24),(24,24),(24,24),(19,21),(29,29),(22,24),(19,22),(23,24)],
'defeat':[(24,24),(27,28),(29,29),(29,29),(29,30),(29,29),(26,27),(25,26)],
'special':[(23,24),(23,24),(23,24),(25,25),(23,24),(23,23),(23,24),(23,24)]
}
def eye_mask(im):
    a=np.array(im);r,g,b=[a[:,:,i].astype(int) for i in range(3)]
    skin=(r>130)&(r>g+15)&(g>b+8)&(a[:,:,3]>128)
    labs,n=label(skin);counts=np.bincount(labs.ravel());counts[0]=0
    comps=[]
    for k in np.flatnonzero(counts>=100):
      y,x=np.where(labs==k);comps.append((int(y.min()),-int(counts[k]),int(x.min()),int(x.max()),int(y.max())))
    if not comps:return None,None
    # Topmost substantial skin component identifies scalp/face, not hands.
    top=min(c[0] for c in comps); head=min((c for c in comps if c[0]<=top+12),key=lambda c:c[1])
    y0,_,x0,x1,y1=head;h=y1-y0+1;w=x1-x0+1
    yy,xx=np.indices(r.shape)
    region=(xx>x0+w*.40)&(xx<x1+w*.12)&(yy>y0+h*.45)&(yy<y0+h*.90)
    white=region&(r>155)&(g>145)&(b>112)&(r-g<50)&(g-b<60)&(a[:,:,3]>128)
    l,n=label(white);cs=np.bincount(l.ravel());cs[0]=0
    keep=np.zeros_like(white)
    for k in np.flatnonzero((cs>=3)&(cs<max(100,w*h*.10))):
      ys,xs=np.where(l==k)
      if xs.max()-xs.min()<=w*.45 and ys.max()-ys.min()<=h*.25:keep|=l==k
    # Eye highlights only. No added marks on closed or obscured eyes.
    return keep,(x0,y0,x1,y1)
for name,seq in audit['sequences'].items():
 key=keys.get(name,name); isfx=name in effects;k=ratios[name]; rows=[];headrows=[]
 for f in seq['frames']:
    raw=Image.open(src/'frames'/name/f'{f["frame"]:02}.png').convert('RGBA')
    if isfx: px,py=raw.width/2,raw.height/2
    else:
      x0,y0,x1,y1=f['sourceCell'];l,t,r,b=f['sourceAlphaBounds']
      px=(x0+x1)/2-l+4;py=f['groundCandidate'][1]
      if name=='rage-deactivation':px=f['groundCandidate'][0]
    im=raw.resize((round(raw.width*k),round(raw.height*k)),Image.Resampling.NEAREST)
    # Pad the native sprite so atlas crops never cut antialiased edge pixels.
    pivot=(round(px*k)+3,round(py*k)+3)
    out=Image.new('RGBA',(im.width+6,im.height+6));out.paste(im,(3,3))
    eye=[]
    if not isfx and name not in ['rage-activation','rage-deactivation']:
      mask,bb=eye_mask(raw)
      if mask is not None:
        mask=np.array(Image.fromarray((mask*255).astype('uint8')).resize(im.size,Image.Resampling.NEAREST))>0
        ys,xs=np.where(mask);eye=[[int(x)+3,int(y)+3] for x,y in zip(xs,ys)]
        lo,hi=eye_rows[key][f['frame']-1];eye=[pt for pt in eye if lo<=pt[1]<=hi]
      # use only colored source eye pixels; potential missing/false landmarks audited separately.
      a=np.array(out)
      for x,y in eye:a[y,x,:3]=[238,40,47]
      vis=Image.fromarray(a)
      if bb:
        x0,y0,x1,y1=bb;headrows.append((vis.crop((max(0,round(x0*k)),max(0,round(y0*k)),min(vis.width,round((x1+8)*k)+6),min(vis.height,round((y1+12)*k)+6))),eye))
    rows.append((out,pivot,eye,f))
 w=max(r[0].width for r in rows);h=max(r[0].height for r in rows);cols=min(4,len(rows))
 atlas=Image.new('RGBA',(w*cols,h*((len(rows)+cols-1)//cols)));frames=[];file=key+'.webp'
 for i,(im,pivot,eye,f) in enumerate(rows):
    x=i%cols*w;y=i//cols*h;atlas.paste(im,(x,y));item={'src':file,'rect':[x,y,im.width,im.height],'pivot':pivot,'sourceRect':f['sourceCell']}
    if not isfx:item['duration']=dur[key] if key not in ['victory','defeat'] or i!=len(rows)-1 else 600
    if eye:item['rageEyes']=eye
    frames.append(item)
 if isfx:vfx[key]={'file':file,'size':atlas.size,'frames':frames}
 else:
    animations[key]={'label':{'special':'Wrench Toss','activation':'Rage Mode Activation','return':'Return to Normal','hit':'Hit Reaction','airPunch':'Air Punch','airKick':'Air Kick'}.get(key,key.title()),'loop':key in ['idle','walk','run'],'scale':1,'frames':frames}
    eyes[key]=[len(f.get('rageEyes',[])) for f in frames]
    if headrows:previews.append((key,headrows))
 atlas.save((fx if isfx else char)/file,lossless=True,exact=True,method=4)
 stats[key]={'count':len(frames),'ratio':k,'size':atlas.size}
def js(path,var,data):path.write_text('window.'+var+'='+json.dumps(data,separators=(',',':'))+';\n')
js(char/'frames.js','MITSOS_ART',animations);js(fx/'manifest.js','MITSOS_VFX',vfx)
# Use the approved idle sheet, not a new character design, for references.
(char/'asset-audit.json').write_text(json.dumps({'source_sha256':audit['source_sha256'],'sourceFrames':154,'sequences':stats,'eyePixels':eyes},indent=2))
o=Image.new('RGB',(960,len(previews)*100),'#242c38');d=ImageDraw.Draw(o)
for j,(key,heads) in enumerate(previews):
 d.text((3,j*100+2),key,fill='white')
 for i,(head,eye) in enumerate(heads):
  head=head.resize((head.width*2,head.height*2),Image.Resampling.NEAREST);head.thumbnail((115,79),Image.Resampling.NEAREST)
  o.paste(head,(i*120+5,j*100+17),head);d.text((i*120+88,j*100+2),str(len(eye)),fill='white')
o.save(src/'rage-eyes-qa.png')
print('Normalized',sum(len(a['frames']) for a in animations.values()),sum(len(a['frames']) for a in vfx.values()),'eye pixels',eyes)
