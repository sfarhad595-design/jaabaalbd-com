import numpy as np, json
from PIL import Image
SRC='/root/.claude/uploads/8c4ce39f-ee82-59c2-adb6-3f10dcfc018a/6e5ecc69-image.png'
S=4
im=Image.open(SRC).convert('RGB')
mask=(np.array(im).astype(int).sum(2)>60)
big=im.resize((im.width*S,im.height*S),Image.LANCZOS)
b=np.array(big).astype(np.float32)
a=b.max(2)
a_safe=np.maximum(a,1)
rgb=np.clip(b/a_safe[...,None]*255,0,255)
# soften very low alpha (noise)
a=np.where(a<8,0,a)
rgba=np.dstack([rgb,a]).astype(np.uint8)
full=Image.fromarray(rgba,'RGBA')
def crop(name,y0,y1,x0=None,x1=None):
    m=mask[y0:y1]
    cols=np.where(m.any(0))[0]
    x0=cols.min() if x0 is None else x0; x1=cols.max()+1 if x1 is None else x1
    c=full.crop((x0*S,y0*S,x1*S,y1*S)); c.save(f'assets/{name}.png')
    return dict(name=name,x=int(x0),y=int(y0),w=int(x1-x0),h=int(y1-y0))
def letters(prefix,y0,y1):
    m=mask[y0:y1]; colany=m.any(0)
    runs=[];inrun=False
    for x,v in enumerate(colany):
        if v and not inrun: s=x;inrun=True
        if not v and inrun: runs.append((s,x));inrun=False
    out=[]
    for i,(s,e) in enumerate(runs):
        rows=np.where(m[:,s:e].any(1))[0]
        yy0=y0+rows.min(); yy1=y0+rows.max()+1
        c=full.crop((s*S,yy0*S,e*S,yy1*S)); c.save(f'assets/{prefix}{i}.png')
        out.append(dict(name=f'{prefix}{i}',x=s,y=int(yy0),w=e-s,h=int(yy1-yy0)))
    return out
man={'icon':crop('icon',90,291),'sunnah':letters('s',292,350),'gallery':letters('g',354,381)}
json.dump(man,open('assets/manifest.json','w'),indent=1)
print(json.dumps(man))
