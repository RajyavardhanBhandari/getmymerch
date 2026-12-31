"""Turns out/spin/NN.png into the homepage frames: 800 px, and 480 px for phones. Usage: export_spin.py <folder>"""
import sys,glob,os; from PIL import Image
d=sys.argv[1]; os.makedirs(d,exist_ok=True); t=0
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'out/spin/*.png'))):
    im=Image.open(f); n=os.path.basename(f)[:-4]
    for s,q,x in ((800,72,''),(480,66,'-sm')): p=f'{d}/{n}{x}.webp'; im.resize((s,s),Image.LANCZOS).save(p,quality=q,alpha_quality=70,method=6); t+=os.path.getsize(p)
print(t//1024,'KB')
