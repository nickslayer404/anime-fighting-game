"""Non-production asset preflight for the approved V2 source archive."""
import zipfile,io,json,hashlib,sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import label,binary_dilation
root=Path(sys.argv[2]);root.mkdir(parents=True,exist_ok=True)
source=Path(sys.argv[1]);z=zipfile.ZipFile(source)
manifest=json.loads(z.read('manifest.json'))
vfx={'wrench-impact','wrench-projectile','mechanic-sparks','dark-rage-aura','steam'}
report={'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'status':'preflight only: pending gameplay balance and final eye/pivot/scale QA','sequences':{}}
def seams(alpha,n):
    p=(alpha>=128).sum(0); L=len(p)
    out=[0]
    for i in range(1,n):
        mid=round(L*i/n); radius=round(L/n*.23)
        cut=min(range(mid-radius,mid+radius), key=lambda k:(p[k],abs(k-mid)))
        assert p[cut]==0
        out.append(cut)
    return out+[L]
contact=Image.new('RGB',(960,sum(len(s['sequence']) for s in manifest['sheets'])*111),'#242c38')
d=ImageDraw.Draw(contact); row=0
for s in manifest['sheets']:
    im=Image.open(io.BytesIO(z.read(s['file']))); assert im.mode=='RGBA' and im.size==(s['width'],s['height'])
    ar=np.array(im); x=seams(ar[:,:,3],s['columns']); y=seams(ar[:,:,3].T,s['rows'])
    cells=[(x0,y0,x1,y1) for y0,y1 in zip(y,y[1:]) for x0,x1 in zip(x,x[1:])]
    assert len(cells)==s['frames']
    offset=0
    for sequence in s['sequence']:
        name,num=sequence.split(':'); num=int(num); folder=root/'frames'/name;folder.mkdir(parents=True,exist_ok=True)
        result=[]; d.text((5,row*111+2),name,fill='white')
        for index,box in enumerate(cells[offset:offset+num]):
            x0,y0,x1,y1=box; a=ar[y0:y1,x0:x1].copy(); alpha=a[:,:,3]
            strong=alpha>=128
            if name in vfx:
                # Preserve separated sparks, gear teeth and soft connected steam.
                support=binary_dilation(alpha>=16,iterations=3)
                keep=(alpha>=4)&support
            else:
                labs,n=label(strong);counts=np.bincount(labs.ravel());counts[0]=0
                keep=(alpha>=8)&binary_dilation(labs==counts.argmax(),iterations=5)
                # Retain any substantial separate components within the isolated cell.
                for k in np.flatnonzero(counts>=100):
                    keep|=(alpha>=8)&binary_dilation(labs==k,iterations=4)
            before=np.count_nonzero(alpha)
            a[~keep]=0; a[a[:,:,3]==0]=0
            src=Image.fromarray(a,'RGBA'); bb=src.getchannel('A').getbbox(); assert bb
            strongbb=src.getchannel('A').point(lambda p:255 if p>=128 else 0).getbbox();assert strongbb
            assert strongbb[0]>2 and strongbb[1]>2 and strongbb[2]<src.width-2 and strongbb[3]<src.height-2
            cropped=src.crop(bb); out=Image.new('RGBA',(cropped.width+8,cropped.height+8));out.paste(cropped,(4,4))
            path=folder/f'{index+1:02}.png';out.save(path)
            assert Image.open(path).tobytes()==out.tobytes()
            result.append({'frame':index+1,'sourceCell':box,'sourceAlphaBounds':[x0+bb[0],y0+bb[1],x0+bb[2],y0+bb[3]],'size':out.size,'alphaRemoved':int(before-np.count_nonzero(a[:,:,3])),'groundCandidate':[round((strongbb[0]+strongbb[2])/2)-bb[0]+4,strongbb[3]-bb[1]+4],'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
            thumb=out.copy();thumb.thumbnail((112,85),Image.Resampling.NEAREST);cx=index*120+60; cy=row*111+101
            contact.paste(thumb,(cx-thumb.width//2,cy-thumb.height),thumb)
        report['sequences'][name]={'source':s['file'],'frames':result};offset+=num;row+=1
    assert offset==len(cells)
report['character_frames']=sum(len(s['frames']) for k,s in report['sequences'].items() if k not in vfx)
report['vfx_frames']=sum(len(s['frames']) for k,s in report['sequences'].items() if k in vfx)
assert report['character_frames']+report['vfx_frames']==154
(root/'asset-preflight.json').write_text(json.dumps(report,indent=2))
contact.crop((0,0,960,row*111)).save(root/'contact.png')
print(report['character_frames'],report['vfx_frames'],len(report['sequences']))
