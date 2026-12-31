import bpy, numpy as np, math
from mathutils import Vector
def mesh(name,X,F,uv,R=None,mat=None,sub=1,solid=.0015,off=0):
    if R is not None:
        u,inv=np.unique(R,return_inverse=True); XX=X[u]; FF=inv[F]
        keep=(FF[:,0]!=FF[:,1])&(FF[:,1]!=FF[:,2])&(FF[:,0]!=FF[:,2]); FF=FF[keep]; Fo=F[keep]
    else: XX,FF,Fo=X,F,F
    me=bpy.data.meshes.new(name); me.from_pydata(XX.tolist(),[],FF.tolist()); 
    l=me.uv_layers.new(name='uv'); l.data.foreach_set('uv',uv[Fo.reshape(-1)].astype('f').reshape(-1))
    me.polygons.foreach_set('use_smooth',np.ones(len(FF),bool)); me.update()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    if sub:
        m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=sub
    if solid:
        m=o.modifiers.new('t','SOLIDIFY'); m.thickness=solid; m.offset=off
    return o
def area(loc,target,size,power,color=(1,1,1)):
    d=bpy.data.lights.new('a','AREA'); d.shape='RECTANGLE'; d.size,d.size_y=size; d.energy=power; d.color=color
    o=bpy.data.objects.new('a',d); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def setup(res=900,samples=48,world=.35,transparent=True,persp=85):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.use_denoising=True; s.render.resolution_x=s.render.resolution_y=res
    s.render.film_transparent=transparent; s.view_settings.view_transform='Standard'; s.cycles.max_bounces=6
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1); w.node_tree.nodes['Background'].inputs[1].default_value=world
    N=w.node_tree; bg=N.nodes['Background']; b2=N.nodes.new('ShaderNodeBackground'); mx=N.nodes.new('ShaderNodeMixShader'); lp=N.nodes.new('ShaderNodeLightPath'); tc=N.nodes.new('ShaderNodeTexCoord'); sp=N.nodes.new('ShaderNodeSeparateXYZ'); mp=N.nodes.new('ShaderNodeMapRange'); cr=N.nodes.new('ShaderNodeValToRGB')
    mp.inputs[1].default_value=-1; e=cr.color_ramp.elements; e[0].position=0; e[0].color=(.05,.05,.05,1); e[1].position=1; e[1].color=(.25,.25,.25,1)
    for p_,v in ((.16,.12),(.24,1.1),(.38,1.0),(.46,.10),(.60,.05),(.72,.55),(.84,.60),(.90,.10)): q=e.new(p_); q.color=(v,v,v,1)
    L=N.links; L.new(tc.outputs['Generated'],sp.inputs[0]); L.new(sp.outputs['X'],mp.inputs[0]); L.new(mp.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],b2.inputs[0]); b2.inputs[1].default_value=1.0
    L.new(lp.outputs['Is Glossy Ray'],mx.inputs[0]); L.new(bg.outputs[0],mx.inputs[1]); L.new(b2.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],N.nodes['World Output'].inputs[0])
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); s.camera=o; c.lens=persp; c.sensor_width=36
    return s,o
def aim(cam,center,width,side=1,elev=2,yaw=0,ortho=True):
    a=math.radians(elev); y=math.radians(yaw)+(0 if side==1 else math.pi)
    d=6.; v=Vector((math.sin(y)*math.cos(a),-math.cos(y)*math.cos(a),math.sin(a)))
    cam.location=Vector(center)+v*d; cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
    cam.data.type='ORTHO' if ortho else 'PERSP'; cam.data.ortho_scale=width
def studio(side=1,c=(0,0,-.35)):
    y=-side; 
    area((-1.6*side,1.5*y,c[2]+1.5),c,(1.0,1.4),55); area((1.8*side,1.4*y,c[2]+.2),c,(1.2,1.6),13); area((0,.9*y,c[2]+2.2),c,(1.6,.6),16)
