import sys,os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,HERE)
from goods import *
from mathutils import Matrix
def hexl(h): 
    c=np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.; return tuple(np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4))
def decal(img,w,loc,rough=.6,rot=0):
    im=bpy.data.images.load(img,check_existing=True); h=w*im.size[1]/im.size[0]
    m=bpy.data.materials.new('decal'); m.use_nodes=True; N=m.node_tree; b=N.nodes['Principled BSDF']; t=N.nodes.new('ShaderNodeTexImage'); t.image=im; N.links.new(t.outputs['Color'],b.inputs['Base Color']); N.links.new(t.outputs['Alpha'],b.inputs['Alpha']); b.inputs['Roughness'].default_value=rough
    me=bpy.data.meshes.new('d'); n=24; V=[];F=[];U=[]
    for j in range(2):
        for i in range(n+1): V.append(((i/n-.5)*w,0,(j-.5)*h))
    me.from_pydata(V,[],[(i,i+1,n+2+i,n+1+i) for i in range(n)]); l=me.uv_layers.new(); l.data.foreach_set('uv',np.array([[(i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1)] for i in range(n)],'f').reshape(-1)); me.materials.append(m); o=bpy.data.objects.new('decal',me); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(0,rot,0); return o
def wrap(o,R):
    for v in o.data.vertices: a=v.co.x/R; v.co.x=R*math.sin(a); v.co.y=R-R*math.cos(a)
def put(fn,color,loc=(0,0,0),yaw=0,roll=0,extra=None,scale=1):
    a=set(bpy.data.objects); ma=set(bpy.data.materials); r=fn(); 
    if extra: extra()
    new=[o for o in bpy.data.objects if o not in a]
    for m in set(bpy.data.materials)-ma:
        if m.get('part')=='body': m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*hexl(color),1)
    M=Matrix.Translation(loc)@Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(roll,4,'Y')@Matrix.Scale(scale,4)
    bpy.context.view_layer.update()
    for o in new: o.matrix_world=M@o.matrix_world
    return new
def tee_art(name,art,size,cz,kind='tee'):
    def f(): garment(kind)
    return f
def print_on(objs,img,w,cz,cx=0,slot=0,flip=False):
    """Mix artwork into the fabric through the pattern coordinates."""
    im=bpy.data.images.load(img,check_existing=True); h=w*im.size[1]/im.size[0]
    m=[o for o in objs if o.name.startswith('body')][0].data.materials[slot]; N=m.node_tree; b=N.nodes['Principled BSDF']; col=b.inputs['Base Color'].default_value[:]
    tc=N.nodes.new('ShaderNodeTexCoord'); mp=N.nodes.new('ShaderNodeMapping'); t=N.nodes.new('ShaderNodeTexImage'); t.image=im; t.extension='CLIP'; mx=N.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'
    u0=(cx-w/2+.6)/W0; v0=(cz-h/2+.8)/H0; mp.vector_type='POINT'; f=-1 if flip else 1; mp.inputs['Scale'].default_value=(f*W0/w,H0/h,1); mp.inputs['Location'].default_value=(1+u0*W0/w if flip else -u0*W0/w,-v0*H0/h,0)
    N.links.new(tc.outputs['UV'],mp.inputs[0]); N.links.new(mp.outputs[0],t.inputs[0]); mx.inputs[6].default_value=col; N.links.new(t.outputs['Color'],mx.inputs[7]); N.links.new(t.outputs['Alpha'],mx.inputs[0]); N.links.new(mx.outputs[2],b.inputs['Base Color'])
def wall(color,y=.03,rough=.9,floor=None):
    m=solid('wall',hexl(color),rough)
    if floor is None: bpy.ops.mesh.primitive_plane_add(size=12,location=(0,y,0),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(m)
    else:
        t=np.linspace(0,np.pi/2,24); P=[(-4,floor)]+[(y-.5+.5*math.sin(a),floor+.5-.5*math.cos(a)) for a in t]+[(y,floor+6)]; V=np.array([[(x,p[0],p[1]) for x in(-8,8)] for p in P]); surf('cyc',V,m)
D='emblem-dark.png'; E_='emblem-light.png'; LD='logo-dark.png'; LL='logo-light.png'
def flatlay():
    wall('#2563EB',.115)
    t=put(lambda:garment('tee'),'#FAFAFA',(-.27,.0,.33),roll=math.radians(-7)); print_on(t,HERE+E_,.20,-.235)
    put(cap,'#1B1B1D',(.215,-.01,.165),roll=math.radians(6),extra=lambda:decal(HERE+D,.043,(0,-.1042,.052)),scale=1.15)
    put(notebook,'#FF6B35' if 0 else '#1B1B1D',(.215,.085,-.075),roll=math.radians(5),extra=lambda:decal(HERE+LD,.085,(-.012,-.0099,.02)))
    put(bottle,'#FF6B35' if 0 else '#FAFAFA',(.43,.06,-.19),roll=math.radians(-4),extra=lambda:wrap(decal(HERE+E_,.036,(0,-.0358,.11)),.0358))
    put(keychain,'#FAFAFA',(.455,.105,.215),roll=math.radians(18),extra=lambda:decal(HERE+E_,.020,(0,-.0030,0)))
    put(badge,'#FAFAFA',(.22,.105,-.245),roll=math.radians(-6),extra=lambda:decal(HERE+LL,.050,(0,-.0028,0)))
    c=(.075,0,0); s,cam=setup(RES,SPP,world=.35,transparent=False); s.render.resolution_y=int(RES*.625); area((-1.5,-1.9,1.7),c,(.7,.7),70); area((1.8,-1.6,.5),c,(1.2,1.6),12); aim(cam,c,1.16,1,0)
def rail():
    wall('#F1F1F2',.75); st=solid('rail',(.05,.05,.055),.35,1); wood=solid('wood',(.42,.24,.11),.5)
    tube('rail',np.array([(-2,0,.115),(2,0,.115)]),.011,st)
    cols=['#1B1B1D','#FAFAFA','#2457D6','#FF6B35','#1F4D3A','#FAFAFA','#1B1B1D']
    a=set(bpy.data.objects); garment('tee'); new=[o for o in bpy.data.objects if o not in a]
    x=np.linspace(-.17,.17,40); z=.012-.045*np.abs(x/.17)**1.3; h=tube('hang',np.c_[x,np.full(40,.0),z-.012],.008,wood); k=np.linspace(0,1.25*np.pi,30); hk=tube('hook',np.r_[[(0,0,0),(0,0,.03),(0,0,.07)],np.c_[.016-.016*np.cos(k)*1,np.zeros(30),.103+.020*np.sin(k)]],.0018,st); new+=[h,hk]
    # Every shirt shares one finished mesh; only its colour differs, which keeps memory low.
    for m in bpy.data.materials:
        if m.get('part')=='body': N=m.node_tree; q=N.nodes.new('ShaderNodeObjectInfo'); N.links.new(q.outputs['Color'],N.nodes['Principled BSDF'].inputs['Base Color'])
    for o in new:
        for md in o.modifiers:
            if md.type=='SUBSURF': md.levels=md.render_levels=min(1,md.render_levels)
    dg=bpy.context.evaluated_depsgraph_get(); done=[(bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg),o.matrix_world.copy()) for o in new]
    for i,col in enumerate(cols):
        M=Matrix.Translation((-.66+i*.22,0,0))@Matrix.Rotation(math.radians(-33),4,'Z')
        for me,mw in done: c=bpy.data.objects.new('shirt',me); bpy.context.collection.objects.link(c); c.matrix_world=M@mw; c.color=(*hexl(col),1)
    for o in new: bpy.data.objects.remove(o)
    c=(0,0,-.27); s,cam=setup(RES,SPP,world=.4,transparent=False); s.render.resolution_y=int(RES*.625); area((-1.8,-2,1.4),c,(1.2,1.2),75); area((2,-1.5,.2),c,(1.2,1.8),16); aim(cam,c,1.45,1,2)
def desk():
    wall('#FF6B35',.55,floor=0)
    put(mug,'#FAFAFA',(-.075,-.02,0),yaw=math.radians(8),extra=lambda:wrap(decal(HERE+E_,.050,(0,-.0414,.050)),.0414))
    put(bottle,'#FAFAFA',(.065,.055,0),extra=lambda:wrap(decal(HERE+E_,.040,(0,-.0358,.115)),.0358))
    put(notebook,'#1B1B1D',(.185,.10,.104),yaw=math.radians(-14),extra=lambda:decal(HERE+LD,.09,(-.012,-.0099,.02)))
    c=(.055,0,.105); s,cam=setup(RES,SPP,world=.4,transparent=False); s.render.resolution_y=int(RES*.625); area((-.7,-.8,.9),c,(.45,.45),11); area((.9,-.6,.3),c,(.5,.7),2.4); aim(cam,c,.50,1,7,ortho=False); cam.data.lens=85; cam.location=Vector(c)+Vector((-.10,-1.15,.16)); cam.rotation_euler=(Vector(c)-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.dof.use_dof=True; cam.data.dof.focus_distance=1.12; cam.data.dof.aperture_fstop=5.6
if __name__=='__main__':
    for n in sys.argv[1:]:
        reset(); globals()[n](); s=bpy.context.scene; s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGB'; s.render.image_settings.color_depth='8'; s.render.filepath=HERE+f'out/scene-{n}.png'; bpy.ops.render.render(write_still=True)
