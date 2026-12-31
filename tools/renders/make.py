import sys,os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,HERE)
from cloth import reset; from details import *; from rend import *
RES=int(os.environ.get('RES',700)); SPP=int(os.environ.get('SPP',24))
m2=lambda P:np.array(P)*[-1,1]
def garment(kind):
    zipped=kind=='ziphoodie'; kind='hoodie' if zipped else kind
    g=Garment(kind+'.npz'); long=kind in('sweat','hoodie'); T={}; sleeves=long or kind=='longsleeve'
    from tee_sim import tee_segs
    for p in [n for n in g.names]:
        t=Tex(hash(p)%99,weave=.03 if not long else .045,wrinkle=.55 if not long else .7); T[p]=t
        if p in 'fb':
            tip,pit=((.225,-.045),(.282,-.405)) if sleeves else ((.250,-.052),(.305,-.355)) if kind=='oversized' else ((.215,-.04),(.262,-.30))
            arm=np.array([tip,(tip[0]-.012,-.13),(tip[0]-.004,-.21),(pit[0],pit[1]+.02)]); arm=loop_smooth(arm,40,False,10)[0]
            for a in (arm,m2(arm)): t.seam(a)
            if long:
                t.rib(g.seg(p,'hem'),62); [t.rib(g.seg(p,c),62) for c in('cuffL','cuffR')]
            elif sleeves:
                t.stitch(g.seg(p,'hem'),[19,24]); [t.rib(g.seg(p,c),45) for c in('cuffL','cuffR')]
            else:
                t.stitch(g.seg(p,'hem'),[19,24]); [t.stitch(g.seg(p,c),[17,22]) for c in('cuffL','cuffR')]
            t.stitch(g.seg(p,'neck'),[5],depth=.4)
        else: t.stitch(g.seg(p,'face'),[24],depth=.8); t.seam(g.seg(p,'back'),.8)
    mats=[fabric(f'{kind}_{p}',T[p],sheen=.3 if long else .2) for p in g.names]
    ids=g.neckloop(); P=g.X[ids]; Q,_=loop_smooth(P,len(ids),True,0)
    for _ in range(10): P=.5*P+.25*(np.roll(P,1,0)+np.roll(P,-1,0))
    if kind!='hoodie': g.X[ids]=P
    for q in 'fb':
        for c in ('hem','cuffL','cuffR'): g.edge_smooth(g.idx(q,c),6)
    for q in 'fb':
        for c in ('topR','topL'): g.edge_smooth(g.idx(q,c),25)
        for c in (('underR','sideR'),('sideL','underL')): g.edge_smooth(np.r_[g.idx(q,c[0]),g.idx(q,c[1])[1:]],30)
    # sewn copies of a vertex must stay together
    s_=np.zeros_like(g.X); n_=np.zeros(len(g.X)); np.add.at(s_,g.R,g.X); np.add.at(n_,g.R,1); g.X=(s_/np.maximum(n_,1)[:,None])[g.R]
    g.build(mats)
    rib=fabric('rib',None,ribpitch=3.0)
    if kind in('tee','sweat','oversized','longsleeve','kids'):
        D=g.cont(ids); D=loop_smooth(D,len(D),True,40)[0] if 0 else D
        for _ in range(60): D=.5*D+.25*(np.roll(D,1,0)+np.roll(D,-1,0))
        D/=np.linalg.norm(D,axis=1)[:,None]; w=.026 if kind=='sweat' else .023 if kind=='oversized' else .019
        both=np.c_[P,D]; both,_=loop_smooth(both,220,True,4); P2,D2=both[:,:3],both[:,3:]; c=P2.mean(0); out=(P2-c)*[1,1,0]; out/=np.linalg.norm(out,axis=1)[:,None]
        rows=[P2+D2*w*t+out*(.0014-.004*max(t,0)**2) for t in np.linspace(-.22,1,9)]
        grid('collar',rows,rib,closed=True,solid_t=.0028)
    if kind=='polo': polo(g,P,ids,mats,rib)
    if kind=='hoodie': hoodie(g,mats,T,zipped)
    return g
def polo(g,P,ids,mats,rib):
    knit=fabric('knit',None,ribpitch=1.6)
    n=len(g.idx('f','neck')); mid=(n-1)//2
    L=np.r_[P[mid:],P[:mid+1]] # opens at the front centre
    Q,_=loop_smooth(L,180,False,30); c=np.array([0,Q[:,1].mean(),0]); s=np.linspace(-1,1,180); front=np.clip((np.abs(s)-.45)/.55,0,1)
    out=(Q-c)*[1,1,0]; out/=np.linalg.norm(out,axis=1)[:,None]
    up=np.array([0,0,1.])
    # the opening edge: straight stand, then the fallen leaf gets longer towards the points
    prof=[(-.001,-.004),(-.003,.010),(-.003,.022),(.000,.031),(.005,.0345),(.010,.032),(.016,.023),(.022,.012),(.029,.001),(.035,-.009)]
    rows=[]; back=1-front
    tan=np.gradient(Q,axis=0); tan/=np.linalg.norm(tan,axis=1)[:,None]
    for k,(o,u) in enumerate(prof):
        f=max(0,(k-4)/5); ext=1+.55*front**2.2*f
        R=Q+out*(o*(1+.1*f))[...,None]*1. if False else Q+out*np.full(180,o)[:,None]*ext[:,None]+up*((u-.0345)*ext+.0345-(.012*front**2)*1)[:,None]
        # leaf points lean away from the opening
        R=R+np.array([1.,0,0])*((np.where(s<0,np.sign(Q[8,0]),np.sign(Q[-9,0])))*.016*front**4*f)[:,None]
        rows.append(R)
    # keep the leaf outside the shirt
    for k in range(5,len(rows)):
        for i in range(180):
            q=Vector(rows[k][i]); hit=g.bvh.find_nearest(q)
            if hit[0] is not None:
                N=hit[1]; o_=Vector(out[i])+Vector((0,0,.8)); N=N if N.dot(o_)>0 else -N; dd=(q-hit[0]).dot(N)
                if dd<.005 and hit[3]<.03: rows[k][i]=np.array(q+N*(.005-dd))
        A=rows[k]; 
        for _ in range(3): A[1:-1]=.5*A[1:-1]+.25*(A[2:]+A[:-2])
    grid('collar',rows,knit,solid_t=.0026,sub=2)
    zt=-.100; zb=-.245; pl=Tex(7,weave=.03,wrinkle=.2); 
    rect=[(-.016,zb),(.016,zb),(.016,zt),(-.016,zt)]; pl.stitch(np.array(rect+rect[:1]),[2.5],depth=.5)
    g.patch('placket',rect,fabric('pl',pl),off=.0032,step=.005)
    bt=solid('button',(.86,.85,.82),.25,coat=.5)
    for z in (-.128,-.170,-.212):
        q=g.lift(np.array([[0,z]]),'f',.0058)[0]; bpy.ops.mesh.primitive_cylinder_add(radius=.0055,depth=.0024,vertices=40,location=q,rotation=(math.pi/2,0,0)); o=bpy.context.object; o.data.materials.append(bt); b=o.modifiers.new('b','BEVEL'); b.width=.0008; b.segments=3; bpy.ops.object.shade_smooth()
        for dx in(-.0013,.0013):
            for dz in(-.0013,.0013):
                bpy.ops.mesh.primitive_cylinder_add(radius=.0006,depth=.003,vertices=12,location=(q[0]+dx,q[1]-.0002,q[2]+dz),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(solid('hole',(.25,.25,.25)))
def zipper(g):
    z=np.linspace(-.112,-.700,90); teeth=solid('teeth',(.62,.62,.64),.3,1); tape=Tex(17,weave=.03,wrinkle=.2)
    for s in(-1,1):
        q=[(s*.0045,-.712),(s*.017,-.712),(s*.017,-.116),(s*.0045,-.112)]; q=q if s>0 else q[::-1]; tape.stitch(np.array([(s*.013,-.712),(s*.013,-.116)]),[0],depth=.6)
        g.patch('tape%d'%s,q,fabric('tape%d'%s,tape),off=.0030,step=.006)
    P=g.lift(np.c_[np.zeros(90),z],'f',.0042); P=P[~np.isnan(P).any(1)]; tube('bed',P,.0030,solid('bed',(.05,.05,.055),.8))
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; n=int(d[-1]/.0026); t=np.linspace(0,d[-1],n); Q=np.c_[[np.interp(t,d,P[:,k]) for k in range(3)]].T
    V=[];F=[]
    for i,q in enumerate(Q):
        x=.0010*(1 if i%2 else -1); b=len(V); V+=[(q[0]+x+a*.0024,q[1]-.0020+c*.0016,q[2]+e*.0008) for a in(-1,1) for c in(-1,1) for e in(-1,1)]; F+=[tuple(b+k for k in f) for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    me=bpy.data.meshes.new('teeth'); me.from_pydata([tuple(map(float,v)) for v in V],[],F); me.materials.append(teeth); o=bpy.data.objects.new('teeth',me); bpy.context.collection.objects.link(o)
    q=P[3]; tube('pull',np.array([q+(0,-.005,0),q+(0,-.007,-.012),q+(0,-.0065,-.030)]),.0028,teeth)
def hoodie(g,mats,T,zipped=False):
    if zipped:
        for s in(-1,1):
            k=[(s*.026,-.395),(s*.095,-.395),(s*.150,-.500),(s*.150,-.612),(s*.026,-.612)]; k=k if s>0 else k[::-1]; t=Tex(11+s,weave=.045,wrinkle=.6); t.stitch(np.array(k+k[:1]),[3],depth=.7); t.stitch(np.array([(s*.095,-.395),(s*.150,-.500)]),[9],depth=.7)
            g.patch('pocket%d'%s,k,fabric('pocket%d'%s,t,sheen=.3),off=.0048,step=.008,th=.0032)
        zipper(g)
    else:
        k=[(-.095,-.395),(.095,-.395),(.150,-.500),(.150,-.612),(-.150,-.612),(-.150,-.500)]
        t=T['f'] if False else Tex(11,weave=.045,wrinkle=.6); c=np.array(k+k[:1])
        for a,b in((0,1),(1,2),(5,0),(2,3),(4,5)): t.stitch(np.array([k[a],k[b]]),[3,9] if (a,b) in((1,2),(5,0)) else [3],depth=.7)
        g.patch('pocket',k,fabric('pocket',t,sheen=.3),off=.0048,step=.008,th=.0032)
    cord=solid('cord',(.80,.80,.78),.8); met=solid('metal',(.6,.6,.62),.25,1)
    for s in(-1,1):
        z=np.linspace(-.138,-.330,16); x=s*(.040+.010*np.sin((z+.138)*9)); pts=g.lift(np.c_[x,z],'f',.0052); pts=pts[~np.isnan(pts).any(1)]
        tube('cord',pts,.0026,cord); e=pts[-1]; tube('tip',np.array([e,e+(0,0,-.018)]),.0030,met)
        q=pts[0]; bpy.ops.mesh.primitive_torus_add(location=q+np.array((0,.001,0)),rotation=(math.pi/2,0,0),major_radius=.0052,minor_radius=.0014); bpy.context.object.data.materials.append(met); bpy.ops.object.shade_smooth()
def load(p):
    im=bpy.data.images.load(p,check_existing=False); a=np.empty(im.size[0]*im.size[1]*4,'f'); im.pixels.foreach_get(a); r=a.reshape(im.size[1],im.size[0],4)[::-1].copy(); bpy.data.images.remove(im); return r
def shot(path):
    s=bpy.context.scene; s.render.image_settings.file_format='OPEN_EXR'; s.render.image_settings.color_depth='16'; s.render.image_settings.color_mode='RGBA'; s.render.filepath=path; bpy.ops.render.render(write_still=True); return load(path)
def body_mats(): return [m for m in bpy.data.materials if m.get('part')=='body']
def passes(tag,lit=.97):
    """One grey + alpha overlay that gives the right shading over any fabric colour or artwork."""
    s=bpy.context.scene; B=[m.node_tree.nodes['Principled BSDF'] for m in body_mats()]
    keep=[(b.inputs['Sheen Weight'].default_value,b.inputs['Specular IOR Level'].default_value) for b in B]
    for b in B: b.inputs['Base Color'].default_value=(.8,.8,.8,1); b.inputs['Sheen Weight'].default_value=0; b.inputs['Specular IOR Level'].default_value=0
    A=shot('/tmp/a_%s.exr'%tag)
    for b,(sh,sp) in zip(B,keep): b.inputs['Base Color'].default_value=(.004,.004,.004,1); b.inputs['Sheen Weight'].default_value=sh; b.inputs['Specular IOR Level'].default_value=sp
    H=shot('/tmp/h_%s.exr'%tag)
    M=None
    fixed=[m for m in bpy.data.materials if m.get('part')=='fixed']
    if fixed:
        old=[]
        for m in bpy.data.materials:
            if not m.get('part'): continue
            N=m.node_tree; o=[n for n in N.nodes if n.type=='OUTPUT_MATERIAL'][0]; e=N.nodes.new('ShaderNodeEmission'); v=float(m['part']=='fixed'); e.inputs[0].default_value=(v,v,v,1); l=o.inputs['Surface'].links[0].from_socket; old.append((N,o,e,l)); N.links.new(e.outputs[0],o.inputs['Surface'])
        sp=s.cycles.samples; s.cycles.samples=12; M=shot('/tmp/m_%s.exr'%tag); s.cycles.samples=sp
        for N,o,e,l in old: N.links.new(l,o.inputs['Surface']); N.nodes.remove(e)
    for b in B: b.inputs['Base Color'].default_value=(.8,.8,.8,1)
    np.savez_compressed(f'out/{tag}.npz',A=A.astype('f2'),H=H.astype('f2'),**({'M':M.astype('f2')} if M is not None else {}))
    return A
def srgb(x): x=np.clip(x,0,None); return np.where(x<=.0031308,12.92*x,1.055*np.power(np.maximum(x,1e-9),1/2.4)-.055)
def compose(tag,shadow=True,k=None):
    from PIL import Image
    d=np.load(f'out/{tag}.npz'); A=d['A'].astype('f'); H=d['H'].astype('f'); al=np.clip(A[...,3],0,1); un=lambda a:a[...,:3]/np.maximum(al,1e-3)[...,None]
    M=np.clip(d['M'][...,0].astype('f')/np.maximum(al,1e-3),0,1) if 'M' in d else np.zeros_like(al)
    L=un(A).mean(-1); ref=np.percentile(L[(al>.9)&(M<.1)],93); L=np.clip(L/ref,0,1)
    a_=srgb(L); h=np.clip(srgb(un(H).mean(-1)/ref*.8+.012)-srgb(.012),0,.6)
    pa=1-a_*(1-h); pc=np.where(pa>1e-3,h/np.maximum(pa,1e-3),0); rgb=np.repeat(pc[...,None],3,-1)
    fx=srgb(un(A)/ref*.8/.8); rgb=rgb*(1-M[...,None])+fx*M[...,None]; pa=pa*(1-M)+M
    # premultiplied mix keeps fixed parts crisp
    ov=np.dstack([np.clip(rgb,0,1),np.clip(pa,0,1)*al]); mask=np.dstack([np.ones((*al.shape,3)),al])
    Image.fromarray((ov*255+.5).astype('u1'),'RGBA').save(f'out/{tag}-shade.png'); Image.fromarray((mask*255+.5).astype('u1'),'RGBA').save(f'out/{tag}-mask.png')
    return ov,mask
def test(tag,colors):
    from PIL import Image
    ov=np.array(Image.open(f'out/{tag}-shade.png'))/255.; mk=np.array(Image.open(f'out/{tag}-mask.png'))[...,3]/255.; O=[]
    for c in colors:
        C=np.array([int(c[i:i+2],16) for i in(1,3,5)])/255.; bg=np.array([.957,.957,.961]); x=bg*(1-mk[...,None])+C*mk[...,None]; a=ov[...,3:]; O.append(x*(1-a)+ov[...,:3]*a)
    Image.fromarray((np.hstack(O)*255).astype('u1')).save(f'out/{tag}-test.png')
VIEW={'tee':((0,0,-.325),.79),'polo':((0,0,-.315),.79),'sweat':((0,0,-.345),1.14),'hoodie':((0,0,-.235),1.14),'ziphoodie':((0,0,-.235),1.14),'oversized':((0,0,-.34),.90),'longsleeve':((0,0,-.345),1.14),'kids':((0,0,-.27),.70)}
if __name__=='__main__':
    os.makedirs('out',exist_ok=True); kind=sys.argv[1]; sides=sys.argv[2] if len(sys.argv)>2 else 'fb'
    for sd in sides:
        reset(); garment(kind); s,cam=setup(RES,SPP,world=.22); c,w=VIEW[kind]; studio(1 if sd=='f' else -1,(0,0,-.35)); aim(cam,c,w,1 if sd=='f' else -1); 
        tag=f'{kind}-{"front" if sd=="f" else "back"}'; passes(tag); compose(tag); test(tag,['#FAFAFA','#FF6B35','#1B1B1D'])
