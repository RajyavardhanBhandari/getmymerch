"""Garments cut from flat patterns, sewn around a body form, then rendered."""
import bpy, bmesh, numpy as np, math, sys, time
from scipy.spatial import Delaunay
from mathutils import Vector

def resample(pts, step):
    pts=np.array(pts,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    n=max(2,int(round(d[-1]/step))+1); t=np.linspace(0,d[-1],n)
    return np.c_[np.interp(t,d,pts[:,0]),np.interp(t,d,pts[:,1])]
def bez(a,b,c,d,n=30):
    t=np.linspace(0,1,n)[:,None]; a,b,c,d=map(np.array,(a,b,c,d))
    return (1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d
def inside(poly,p):
    x,y=p[:,0],p[:,1]; r=np.zeros(len(p),bool); a=poly; b=np.roll(poly,-1,0)
    for (x1,y1),(x2,y2) in zip(a,b):
        c=((y1>y)!=(y2>y)); 
        with np.errstate(all='ignore'): r^=c&(x<(x2-x1)*(y-y1)/(y2-y1+1e-12)+x1)
    return r
def panel(segs,step,seed=1):
    """segs: ordered dict name->polyline forming a closed loop. Returns pts, faces, names->indices"""
    B=[];idx={}
    for k,s in segs.items():
        s=resample(s,step); st=len(B); B+=list(s[:-1]); idx[k]=list(range(st,st+len(s)))
    n=len(B); 
    for k in idx: idx[k]=[i%n for i in idx[k]]
    B=np.array(B); rng=np.random.default_rng(seed)
    lo,hi=B.min(0),B.max(0); h=step*math.sqrt(3)/2; g=[]
    for j,y in enumerate(np.arange(lo[1],hi[1],h)):
        for x in np.arange(lo[0]+(j%2)*step/2,hi[0],step): g.append((x,y))
    g=np.array(g)+rng.uniform(-.12,.12,(len(g),2))*step
    g=g[inside(B,g)]
    from scipy.spatial import cKDTree
    d,_=cKDTree(B).query(g); g=g[d>step*.62]
    P=np.r_[B,g]; T=Delaunay(P).simplices; c=P[T].mean(1); T=T[inside(B,c)]
    # drop slivers along the edge
    a=P[T]; area=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])/2; T=T[np.abs(area)>step*step*.02]
    area=np.cross(P[T][:,1]-P[T][:,0],P[T][:,2]-P[T][:,0]); T[area<0]=T[area<0][:,::-1]
    return P,T,idx

def body(arm_angle=48, sleeve=False, head=False):
    bm=bmesh.new()
    prof=[(-.95,.165,.115),(-.80,.168,.118),(-.62,.160,.112),(-.45,.150,.105),(-.30,.165,.118),(-.18,.175,.118),(-.10,.170,.098),(-.05,.135,.078),(-.015,.085,.064),(.03,.060,.060),(.12,.056,.058)]
    N=48; rings=[]
    zz=np.linspace(prof[0][0],prof[-1][0],60); P=np.array(prof)
    for z in zz:
        w=np.interp(z,P[:,0],P[:,1]); d=np.interp(z,P[:,0],P[:,2]); e=.82
        r=[]
        for k in range(N):
            a=2*math.pi*k/N; c,s=math.cos(a),math.sin(a)
            r.append(bm.verts.new((w*abs(c)**e*np.sign(c),d*abs(s)**e*np.sign(s)+.006,z)))
        rings.append(r)
    for a,b in zip(rings,rings[1:]):
        for k in range(N): bm.faces.new((a[k],a[(k+1)%N],b[(k+1)%N],b[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    me=bpy.data.meshes.new('b'); bm.to_mesh(me); o=bpy.data.objects.new('body',me); bpy.context.collection.objects.link(o)
    L=[o]
    A=math.radians(arm_angle)
    for s in (-1,1):
        for i in range(26):
            t=i/25*(.62 if sleeve else .40)
            r=(.050-.023*min(1,t/.40)) if sleeve else .056-.018*min(1,t/.55)
            bpy.ops.mesh.primitive_uv_sphere_add(segments=20,ring_count=12,radius=r,location=(s*(.150+t*math.cos(A)),.004,-.078-t*math.sin(A))); L.append(bpy.context.object)
    if head:
        for z,rx,ry,y in ((.10,.082,.098,.0),(.145,.092,.102,.0)):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=1,location=(0,y,z),scale=(rx,ry,.105)); L.append(bpy.context.object)
    bpy.ops.object.select_all(action='DESELECT')
    for x in L: x.select_set(True)
    bpy.context.view_layer.objects.active=o; bpy.ops.object.join()
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.007
    m=o.modifiers.new('s','SMOOTH'); m.factor=.5; m.iterations=14
    bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s')
    c=o.modifiers.new('Collision','COLLISION'); o.collision.thickness_outer=.004; o.collision.cloth_friction=6; 
    return o

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.gravity=(0,0,-9.81)

def sew(panels, seams, place, frames=70, stiff=12, bend=.6, mass=.25, sew_force=12, selfcol=True, shrink=0, log=True):
    """panels: name->(P,T,idx). place: name->fn(P)->xyz. seams: [((panel,idxlist),(panel,idxlist))]"""
    V=[];F=[];off={};uv=[];pid=[]
    for i,(k,(P,T,_)) in enumerate(panels.items()):
        off[k]=len(V); V+=list(place[k](P)); F+=[tuple(int(x)+off[k] for x in t) for t in T]; uv+=list(P); pid+=[i]*len(P)
    E=[]
    for (a,ia),(b,ib) in seams:
        assert len(ia)==len(ib),(a,b,len(ia),len(ib)); E+=[(x+off[a],y+off[b]) for x,y in zip(ia,ib) if x+off[a]!=y+off[b]]
    me=bpy.data.meshes.new('g'); me.from_pydata([tuple(v) for v in V],E,F); me.update()
    o=bpy.data.objects.new('garment',me); bpy.context.collection.objects.link(o)
    m=o.modifiers.new('Cloth','CLOTH'); s=m.settings
    s.quality=8; s.mass=mass; s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff*.5; s.bending_stiffness=bend
    s.tension_damping=s.compression_damping=s.shear_damping=8; s.bending_damping=.6; s.air_damping=2
    s.use_sewing_springs=True; s.sewing_force_max=sew_force; s.shrink_min=shrink
    c=m.collision_settings; c.collision_quality=4; c.distance_min=.004; c.use_self_collision=selfcol; c.self_distance_min=.003; c.self_friction=3
    m.point_cache.frame_start=1; m.point_cache.frame_end=frames+5
    sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=frames+5; t=time.time()
    for f in range(1,frames+1):
        sc.gravity=(0,0,-9.81*min(1,max(0,(f-22)/10)))
        sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); ev=o.evaluated_get(dg); X=np.array([v.co[:] for v in ev.data.vertices])
    if log: print('sim',round(time.time()-t,1),'s bbox',X.min(0).round(3),X.max(0).round(3),flush=True)
    bpy.data.objects.remove(o)
    return X,np.array(F),np.array(uv),np.array(pid),E

def weld(X,F,E):
    """Snap sewn pairs together, keep separate vertices so pattern coordinates stay per panel."""
    par=list(range(len(X)))
    def f(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for a,b in E: par[f(a)]=f(b)
    R=np.array([f(i) for i in range(len(X))]); s=np.zeros_like(X); n=np.zeros(len(X)); np.add.at(s,R,X); np.add.at(n,R,1)
    return s[R]/n[R][:,None],R

def smooth(X,F,R,it=2,k=.4):
    """Light smoothing that treats sewn vertices as one."""
    e=np.r_[F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]; e=R[e]
    for _ in range(it):
        s=np.zeros_like(X); n=np.zeros(len(X)); np.add.at(s,e[:,0],X[e[:,1]]); np.add.at(s,e[:,1],X[e[:,0]]); np.add.at(n,e[:,0],1); np.add.at(n,e[:,1],1)
        ok=n>0; Y=X.copy(); Y[ok]=X[ok]*(1-k)+k*s[ok]/n[ok][:,None]; X=Y[R]
    return X
