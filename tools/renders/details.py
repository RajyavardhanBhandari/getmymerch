import numpy as np, math, bpy
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
from scipy.spatial import Delaunay, cKDTree
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from PIL import Image, ImageDraw
PX=2000 # pixels per metre
W0,H0=1.2,1.1 # panel tile in metres, origin at (-.6,-.8)
def topx(p): p=np.asarray(p); return np.c_[(p[:,0]+.6)*PX,(p[:,1]+.8)*PX]
def dist(poly):
    w,h=int(W0*PX),int(H0*PX); im=Image.new('L',(w,h),255); q=topx(poly)
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]; n=int(s[-1]*1.5)+2; t=np.linspace(0,s[-1],n)
    x=np.interp(t,s,q[:,0]).round().astype(int).clip(0,w-1); y=np.interp(t,s,q[:,1]).round().astype(int).clip(0,h-1)
    a=np.full((h,w),True); a[y,x]=False; arc=np.zeros((h,w),'f'); arc[y,x]=t
    d,(iy,ix)=edt(a,return_indices=True); return d/PX*1000, arc[iy,ix]/PX*1000   # mm
class Tex:
    def __init__(s,seed=0,weave=.05,wrinkle=.5):
        r=np.random.default_rng(seed); sh=(int(H0*PX),int(W0*PX)); s.h=np.zeros(sh,'f')
        s.h+=gf(r.standard_normal(sh).astype('f'),.8)*weave*3
        n=gf(r.standard_normal((sh[0]//8,sh[1]//8)).astype('f'),(5,3)); n/=n.std(); s.h+=np.array(Image.fromarray(n).resize(sh[::-1],Image.BICUBIC))*wrinkle*.5
    def stitch(s,poly,at,pitch=3.2,depth=.55):
        d,a=dist(poly); 
        for x in np.atleast_1d(at): s.h-=depth*np.exp(-((d-x)/.55)**2)*(.45+.55*(np.cos(a/pitch*2*np.pi)>-.35)); s.h-=.35*np.exp(-((d-x)/3)**2)
    def seam(s,poly,depth=1.0,w=1.1):
        d,_=dist(poly); s.h+=-depth*np.exp(-(d/w)**2)-.4*np.exp(-(d/5)**2)
    def rib(s,poly,width,up=.9,amp=.45,pitch=3.0):
        d,a=dist(poly); m=1/(1+np.exp((d-width)/.35)); s.h=s.h*(1-m*.6)+m*(up+amp*np.cos(a/pitch*2*np.pi)); s.h-=1.0*np.exp(-((d-width)/1.)**2)
    def step(s,poly,width,up=.8):
        d,_=dist(poly); s.h+=up/(1+np.exp((d-width)/.4))
    def image(s,name):
        lo,hi=s.h.min(),s.h.max(); a=((s.h-lo)/(hi-lo)); im=bpy.data.images.new(name,s.h.shape[1],s.h.shape[0],float_buffer=True,is_data=True)
        px=np.ones((*a.shape,4),'f'); px[...,:3]=a[...,None]; im.pixels.foreach_set(px.reshape(-1)); im.pack(); return im,float(hi-lo)
def fabric(name,tex=None,color=(.8,.8,.8),rough=.92,sheen=.25,ribpitch=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree; b=N.nodes['Principled BSDF']; L=N.links
    b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=rough; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Specular IOR Level'].default_value=.25
    if tex:
        im,rng=tex.image(name); t=N.nodes.new('ShaderNodeTexImage'); t.image=im; t.extension='EXTEND'; t.interpolation='Cubic'
        bp=N.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=rng*.001
        L.new(t.outputs['Color'],bp.inputs['Height']); L.new(bp.outputs['Normal'],b.inputs['Normal'])
    if ribpitch:
        c=N.nodes.new('ShaderNodeTexCoord'); w=N.nodes.new('ShaderNodeTexWave'); w.bands_direction='X'; w.inputs['Scale'].default_value=1/ribpitch*.314/1; bp=N.nodes.new('ShaderNodeBump'); bp.inputs['Distance'].default_value=.0009
        L.new(c.outputs['UV'],w.inputs['Vector']); L.new(w.outputs['Fac'],bp.inputs['Height']); L.new(bp.outputs['Normal'],b.inputs['Normal'])
    m['part']='body'; return m
def solid(name,color,rough=.5,metal=0,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*color,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal; b.inputs['Coat Weight'].default_value=coat; m['part']='fixed'; return m
def uvt(uv): return np.c_[(uv[:,0]+.6)/W0,(uv[:,1]+.8)/H0]
def loop_smooth(P,n,closed=True,it=6):
    if closed: P=np.r_[P,P[:1]]
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,d[-1],n,endpoint=not closed)
    Q=np.c_[[np.interp(t,d,P[:,k]) for k in range(P.shape[1])]].T
    for _ in range(it):
        A=np.roll(Q,1,0); B=np.roll(Q,-1,0); M=.5*Q+.25*(A+B)
        if not closed: M[0],M[-1]=Q[0],Q[-1]
        Q=M
    return Q,t
def grid(name,rows,mat,uv=None,closed=False,solid_t=.002,sub=1):
    """rows: list of (n,3) arrays"""
    n=len(rows[0]); V=np.concatenate(rows); F=[]; U=[]
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(rows[0],axis=0),axis=1))]; s=np.r_[s,s[-1]+np.linalg.norm(rows[0][0]-rows[0][-1])]
    for r in range(len(rows)-1):
        for i in range(n if closed else n-1):
            j=(i+1)%n; F.append((r*n+i,r*n+j,(r+1)*n+j,(r+1)*n+i)); U+=[(s[i]*1000,r*5),(s[i+1]*1000,r*5),(s[i+1]*1000,r*5+5),(s[i]*1000,r*5+5)]
    me=bpy.data.meshes.new(name); me.from_pydata(V.tolist(),[],F); l=me.uv_layers.new(name='uv'); l.data.foreach_set('uv',np.array(U if uv is None else uv,'f').reshape(-1))
    me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); me.materials.append(mat); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if solid_t: m=o.modifiers.new('t','SOLIDIFY'); m.thickness=solid_t; m.offset=0
    if sub: m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=sub
    return o
class Garment:
    def __init__(s,file):
        from cloth import weld,smooth
        d=np.load(file); s.d=d; X,R=weld(d['X'],d['F'],d['E']); 
        # seams jitter where panels meet: smooth only around them, then everything lightly
        X=smooth(X,d['F'],R,2,.45); s.X,s.R,s.F,s.uv,s.pid=X,R,d['F'],d['uv'],d['pid']; s.names=list(d['names']); s.off=np.r_[0,np.cumsum(d['sizes'])]
        seam=np.unique(d['E']); E=np.r_[s.F[:,[0,1]],s.F[:,[1,2]],s.F[:,[2,0]]]; E=np.unique(np.sort(np.r_[E,E],1),axis=0)
        near=np.isin(s.R,np.unique(R[seam])); 
        for _ in range(6):
            Y=smooth(s.X,s.F,R,1,.5); s.X=np.where(near[:,None],Y,s.X)
    def idx(s,p,k): return s.d[f'{p}_{k}']+s.off[s.names.index(p)]
    def seg(s,p,k): return s.uv[s.idx(p,k)]
    def edge_smooth(s,ids,it=12):
        ids=np.array(ids); P=s.X[ids]
        for _ in range(it): P[1:-1]=.5*P[1:-1]+.25*(P[:-2]+P[2:])
        s.X[ids]=P
    def neckloop(s):
        a=s.idx('f','neck'); b=s.idx('b','neck')[::-1]; return np.r_[a,b[1:-1]]
    def cont(s,ids):
        nb={i:[] for i in ids}; S=set(ids.tolist())
        for t in s.F:
            for i in t:
                if i in S: nb[i]+=[j for j in t if j not in S]
        D=np.array([s.X[i]-s.X[nb[i]].mean(0) if nb[i] else (0,0,0) for i in ids]); return D/np.maximum(np.linalg.norm(D,axis=1),1e-9)[:,None]
    def build(s,mats,sub=2,only=None):
        from rend import mesh
        O=[]
        X=s.X; u,inv=np.unique(s.R,return_inverse=True); FF=inv[s.F]; keep=(FF[:,0]!=FF[:,1])&(FF[:,1]!=FF[:,2])&(FF[:,0]!=FF[:,2])
        me=bpy.data.meshes.new('body'); me.from_pydata(X[u].tolist(),[],FF[keep].tolist()); l=me.uv_layers.new(name='uv'); l.data.foreach_set('uv',uvt(s.uv)[s.F[keep].reshape(-1)].astype('f').reshape(-1))
        me.polygons.foreach_set('use_smooth',np.ones(keep.sum(),bool)); [me.materials.append(m) for m in mats]; me.polygons.foreach_set('material_index',s.pid[s.F[keep][:,0]].astype('i')); me.update()
        o=bpy.data.objects.new('body',me); bpy.context.collection.objects.link(o); m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=sub; m=o.modifiers.new('t','SOLIDIFY'); m.thickness=.0016; m.offset=-1
        s.obj=o; s.bvh=BVHTree.FromPolygons([Vector(v) for v in X[u]],[tuple(int(k) for k in f) for f in FF[keep]]); return o
    def lift(s,P,p='f',off=.004):
        k=s.names.index(p); a,b=s.off[k],s.off[k+1]; T=s.F[s.pid[s.F[:,0]]==k]-a; U=s.uv[a:b]; XX=s.X[a:b]
        from scipy.interpolate import LinearNDInterpolator as LI
        if not hasattr(s,'_li'): s._li={}
        if p not in s._li:
            n=np.cross(XX[T[:,1]]-XX[T[:,0]],XX[T[:,2]]-XX[T[:,0]]); N=np.zeros_like(XX); [np.add.at(N,T[:,i],n) for i in range(3)]; N/=np.linalg.norm(N,axis=1)[:,None]+1e-12
            c=XX.mean(0); 
            if (N[:,1]*( -1 if p=='f' else 1)).mean()<0: N=-N
            s._li[p]=(LI(U,XX),LI(U,N))
        A,B=s._li[p]; return A(P)+B(P)*np.asarray(off).reshape(-1,1) if np.ndim(off) else A(P)+B(P)*off
    def patch(s,name,poly,mat_tex,off=.004,step=.006,p='f',th=.0022):
        from cloth import panel
        P,T,_=panel({'a':np.r_[poly,poly[:1]]} if False else {str(i):[poly[i],poly[(i+1)%len(poly)]] for i in range(len(poly))},step,5)
        X=s.lift(P,p,off); 
        me=bpy.data.meshes.new(name); me.from_pydata(X.tolist(),[],T.tolist()); l=me.uv_layers.new(name='uv'); l.data.foreach_set('uv',uvt(P)[T.reshape(-1)].astype('f').reshape(-1)); me.polygons.foreach_set('use_smooth',np.ones(len(T),bool)); me.materials.append(mat_tex); me.update()
        o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=1; m=o.modifiers.new('t','SOLIDIFY'); m.thickness=th; m.offset=0; return o
def tube(name,P,r,mat):
    c=bpy.data.curves.new(name,'CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; sp=c.splines.new('NURBS'); sp.points.add(len(P)-1); sp.use_endpoint_u=True; sp.order_u=3
    for q,x in zip(sp.points,P): q.co=(*x,1)
    c.materials.append(mat); o=bpy.data.objects.new(name,c); bpy.context.collection.objects.link(o); return o
