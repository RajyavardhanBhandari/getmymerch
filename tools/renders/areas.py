"""Draws the print area over every product picture, to check a new product: python areas.py writes areas.png"""
import re,os
from PIL import Image, ImageDraw
R=os.path.dirname(os.path.abspath(__file__))+'/../..'
s=open(R+'/src/lib/catalog.ts').read(); n=9; P=R+'/public/products/'
items=[]
for k in re.findall(r'kind: "(\w+)"',s):
    i=s.index(f'kind: "{k}"'); blk=s[i:s.index('\n  },',i)]
    for sd in('front','back'):
        m=re.search(sd+r': \{ cx: ([\d.]+), top: ([\d.-]+), scale: ([\d.]+), w: ([\d.]+), h: ([\d.]+)(, round)?',blk)
        if m: items.append((k,sd,[float(x) for x in m.groups()[:5]],m.group(6)))
O=Image.new('RGB',(200*n,200*((len(items)+n-1)//n)),'white')
for q,(k,sd,(cx,top,sc,w,h),r) in enumerate(items):
    im=Image.new('RGBA',(480,480),(244,244,245,255)); mk=Image.open(P+f'{k}-{sd}-mask-sm.webp').convert('RGBA'); sh=Image.open(P+f'{k}-{sd}-shade-sm.webp').convert('RGBA')
    im.paste(Image.new('RGBA',(480,480),'#6FB4FF'),(0,0),mk.split()[3]); im.alpha_composite(sh); d=ImageDraw.Draw(im); f=.48; b=((cx-w*sc/2)*f,top*f,(cx+w*sc/2)*f,(top+h*sc)*f); (d.ellipse if r else d.rectangle)(b,outline='red',width=4)
    O.paste(im.convert('RGB').resize((196,196)),((q%n)*200,(q//n)*200))
O.save('areas.png')
