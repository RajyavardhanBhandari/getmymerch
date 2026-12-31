import sys,os,numpy as np
from PIL import Image, ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE); O=HERE+'/../../public/products/'; os.makedirs(O,exist_ok=True)
for f in sorted(os.listdir('out')):
    if not f.endswith('-shade.png'): continue
    t=f[:-10]; sh=Image.open(f'out/{f}'); mk=Image.open(f'out/{t}-mask.png');
    if sh.size[0]<900: print('skip',t); continue
    # colour bleeding: fill rgb under zero alpha to avoid dark fringes when scaled
    for size,suf in((1000,''),(480,'-sm')):
        def rs(im):
            a=np.asarray(im).astype('f')/255; p=np.dstack([a[...,:3]*a[...,3:],a[...,3]]); ch=[np.asarray(Image.fromarray(p[...,i]).resize((size,size),Image.LANCZOS)) if im.size[0]!=size else p[...,i] for i in range(4)]
            q=np.clip(np.dstack(ch),0,1); q[...,:3]=np.clip(q[...,:3]/np.maximum(q[...,3:],1e-4),0,1); return Image.fromarray((q*255+.5).astype('u1'),'RGBA')
        rs(sh).save(O+f'{t}-shade{suf}.webp',quality=82,alpha_quality=88,method=6)
        rs(mk).save(O+f'{t}-mask{suf}.webp',quality=50,alpha_quality=92,method=6)
    a=mk.split()[3].resize((200,200)); s=Image.new('L',(200,200)); s.paste(a,(0,4)); s=s.filter(ImageFilter.GaussianBlur(4.5)).point(lambda v:int(v*.34)); z=Image.new('L',(200,200)); Image.merge('RGBA',(z,z,z,s)).save(O+f'{t}-shadow.webp',quality=60,alpha_quality=80,method=6)
print(sum(os.path.getsize(O+f) for f in os.listdir(O))//1024,'KB',len(os.listdir(O)))

S=HERE+'/../../public/scenes/'; os.makedirs(S,exist_ok=True)
for n in ('flatlay','rail','desk'):
    if os.path.exists(f'out/scene-{n}.png'): Image.open(f'out/scene-{n}.png').convert('RGB').save(S+n+'.webp',quality=84,method=6)
