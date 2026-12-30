"""A T-shirt turning on the spot, for the homepage. Frames go to out/spin/NN.png.
   STEP=n renders every n-th frame, FRAMES sets how many make a full turn."""
import os; from scenes import *
N_=int(os.environ.get('FRAMES','36')); STEP=int(os.environ.get('STEP','1')); START=int(os.environ.get('START','0'))
import make
kept=[]; built=make.Garment.build
def build(self,*a,**k): kept.append(self); return built(self,*a,**k)
make.Garment.build=build
def shirt():
    # The two panels meet edge to edge. From the side a thin seam covers the join.
    garment('tee'); g=kept[-1]; m=solid('seam',hexl('#FAFAFA'),.85)
    for k in ('topR','topL','underR','underL','sideR','sideL'): tube('seam',g.X[g.idx('f',k)],.0024,m)
reset(); new=put(shirt,'#FAFAFA')
print([ (o.name,len(o.data.materials)) for o in new])
bodies=[o for o in new if o.name.startswith('body')]
print_on(bodies[:1],HERE+E_,.20,-.235)
print_on(bodies,HERE+'logo-light.png',.26,-.19,slot=1,flip=True)
dg=bpy.context.evaluated_depsgraph_get()
piv=bpy.data.objects.new('turn',None); bpy.context.collection.objects.link(piv)
for o in new: m=o.matrix_world.copy(); o.parent=piv; o.matrix_world=m
c=(0,0,-.35); s,cam=setup(RES,SPP,world=.45); s.render.use_persistent_data=True
area((-1.7,-2,1.2),c,(1.1,1.1),52); area((2,-1.4,.2),c,(1.2,1.8),14); area((1.2,1.6,1.0),c,(.6,1.6),22)
aim(cam,c,.80,1,3); s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'; s.render.image_settings.color_depth='8'
for i in range(START,N_,STEP):
    piv.rotation_euler=(0,0,math.radians(360*i/N_)); s.render.filepath=HERE+f'out/spin/{i:02d}.png'; bpy.ops.render.render(write_still=True)
