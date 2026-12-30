import sys,os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,HERE)
from make import *
from scipy.ndimage import gaussian_filter
def surf(name,V,mat,closed_u=False,sub=0,solid_t=0):
    """V: (rows,cols,3)"""
    r,c=V.shape[:2]; F=[]
    for i in range(r-1):
        for j in range(c if closed_u else c-1): k=(j+1)%c; F.append((i*c+j,i*c+k,(i+1)*c+k,(i+1)*c+j))
    me=bpy.data.meshes.new(name); me.from_pydata(V.reshape(-1,3).tolist(),[],F); me.polygons.foreach_set('use_smooth',np.ones(len(F),bool)); me.materials.append(mat); me.update(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    bm=__import__('bmesh').new(); bm.from_mesh(me); __import__('bmesh').ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    if solid_t: m=o.modifiers.new('t','SOLIDIFY'); m.thickness=solid_t; m.offset=0
    if sub: m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=sub
    return o
def lathe(name,prof,mat,n=160,pos=(0,0,0),fine=True):
    P=np.array(prof,float)
    if fine:
        d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.unique(np.r_[np.linspace(0,d[-1],160),d]); P=np.c_[np.interp(t,d,P[:,0]),np.interp(t,d,P[:,1])]
    a=np.linspace(0,2*np.pi,n,endpoint=False); V=np.stack([P[:,:1]*np.cos(a)+pos[0],P[:,:1]*np.sin(a)+pos[1],np.repeat(P[:,1:],n,1)+pos[2]],-1); return surf(name,V,mat,True)
def arc(cx,cz,r,a0,a1,n=10): a=np.radians(np.linspace(a0,a1,n)); return [(cx+r*math.cos(x),cz+r*math.sin(x)) for x in a]
def rbox(name,size,r,mat,loc=(0,0,0),rot=(0,0,0),seg=6,ry=None):
    """Box with rounded outline (x,z) of radius r and softened edges."""
    w,d,h=size; bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=bpy.context.object; o.scale=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(mat)
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); E=[e for e in bm.edges if abs((e.verts[0].co-e.verts[1].co).y)>d*.5]; bmesh.ops.bevel(bm,geom=E,offset=r,segments=16,affect='EDGES',profile=.5); bm.to_mesh(o.data); bm.free()
    m=o.modifiers.new('b','BEVEL'); m.width=ry if ry else min(d*.35,.0012); m.segments=seg; m.limit_method='ANGLE'; bpy.ops.object.shade_smooth(); m=o.modifiers.new('w','WEIGHTED_NORMAL'); return o
def paint(name='body',rough=.35,spec=.5,coat=0,metal=0,sheen=0,noise=0,scale=900):
    m=fabric(name,None,rough=rough,sheen=sheen); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Specular IOR Level'].default_value=spec; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.05
    if noise:
        N=m.node_tree; t=N.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=3; c=N.nodes.new('ShaderNodeTexCoord'); p=N.nodes.new('ShaderNodeBump'); p.inputs['Distance'].default_value=noise; N.links.new(c.outputs['Object'],t.inputs['Vector']); N.links.new(t.outputs['Fac'],p.inputs['Height']); N.links.new(p.outputs['Normal'],b.inputs['Normal'])
    return m
steel=lambda:solid('steel',(.62,.62,.64),.22,1)
def mug():
    b=paint('cer',rough=.12,spec=.5,coat=.6); R,H=.041,.095
    p=[(0,.003),(.030,.003)]+arc(.034,.006,.003,-90,0)[:-1]+arc(R-.004,.010,.004,-60,0)+[(R,.04),(R,H-.002)]+arc(R-.0017,H-.0017,.0017,0,180)+[(R-.0036,.04),(R-.0036,.012)]+arc(R-.0106,.012,.007,0,-90)+[(0,.005)]
    lathe('mug',p,b,220)
    t=np.linspace(-1.42,1.42,60); P=np.c_[R-.0085+.030*np.cos(t)**.75,np.zeros(60),.049+.029*np.sin(t)/np.sin(1.42)*1.0]; o=tube('h',P,.0052,b); o.scale=(1,1.35,1)
    return ((.0135,0,.048),.150,6)
def bottle():
    b=paint('pow',rough=.45,spec=.45,noise=.00012,scale=2600); R=.0355; s=steel()
    p=[(0,0),(.031,0)]+arc(.0325,.003,.003,-90,0)+[(R,.006),(R,.185)]+arc(R-.016,.185,.016,0,62,14)+[(.0225,.210),(.0215,.216)]
    lathe('b',p,b,220); lathe('n',[(.0213,.212),(.0213,.219)],s); 
    lathe('lid',[(.0,.219),(.0235,.219)]+arc(.0225,.2205,.0015,-90,0)+[(.024,.222),(.024,.246)]+arc(.0215,.2465,.0025,0,90)+[(0,.249)],s,200)
    lathe('base',[(0,-.0008),(.0315,-.0008),(.0322,.0015),(.0322,.0035)],s)
    return ((0,0,.124),.285,3)
def notebook():
    b=paint('pu',rough=.55,spec=.35,noise=.00016,scale=1500); pg=solid('pages',(.90,.88,.82),.9); el=solid('elastic',(.035,.035,.04),.7)
    rbox('back',(.148,.0022,.212),.007,b,(0,.0085,0)); rbox('pages',(.142,.013,.206),.005,pg,(-.0012,0,0)); rbox('front',(.148,.0024,.212),.007,b,(0,-.0085,0),ry=.0009)
    rbox('el',(.0055,.0216,.2145),.0004,el,(.057,0,0)); 
    rib=solid('ribbon',(.95,.25,.08),.6); V=np.array([[(x-.012+(.004*math.sin(k/3)),.001+.0006*k*0,-.100-k*.0022) for x in(-.0025,.0025)] for k in range(14)]); surf('rib',V,rib,solid_t=.0004)
    return ((0,0,-.004),.268,0)
def pen():
    b=paint('lac',rough=.16,spec=.5,coat=.5); s=steel(); bx=solid('box',(.055,.055,.06),.75); inn=solid('foam',(.02,.02,.022),1.)
    rbox('box',(.176,.020,.064),.004,bx,(0,.014,0)); rbox('in',(.160,.004,.046),.003,inn,(0,.0035,0))
    def rod(prof,mat):
        o=lathe('r',prof,mat,96); o.rotation_euler=(0,math.radians(90),0); o.location=(0,-.0035,0); return o
    rod([(0,-.066),(.0009,-.066),(.0012,-.063),(.0032,-.052),(.0044,-.047)],s); rod([(.0046,-.047),(.0051,-.046),(.0052,-.02),(.0052,.0045)],b)
    rod([(.0052,.0045),(.0055,.005),(.0055,.0085),(.0052,.009)],s); rod([(.0052,.009),(.0052,.052),(.0048,.0545)],b); rod([(.0048,.0545),(.0050,.055),(.0050,.0605),(.003,.063),(.0024,.069),(0,.0695)],s)
    rbox('clip',(.041,.0012,.0032),.0012,s,(.037,-.0105,.0)); rbox('c2',(.004,.004,.0032),.001,s,(.0565,-.0088,0))
    return ((0,0,0),.190,4)
def keychain():
    b=paint('enamel',rough=.30,spec=.5,coat=.35); s=steel()
    rbox('frame',(.031,.0042,.050),.0045,s,(0,0,0),ry=.0009); rbox('face',(.0265,.0040,.0455),.003,b,(0,-.0005,0),ry=.0004)
    rbox('neck',(.010,.0036,.008),.002,s,(0,0,.0275)); 
    def ring(z,R,r,rot): bpy.ops.mesh.primitive_torus_add(location=(0,0,z),rotation=rot,major_radius=R,minor_radius=r,major_segments=96,minor_segments=20); o=bpy.context.object; o.data.materials.append(s); bpy.ops.object.shade_smooth()
    ring(.0335,.0036,.0008,(0,math.radians(90),0)); ring(.0385,.0036,.0008,(math.radians(80),0,0)); ring(.0435,.0036,.0008,(0,math.radians(82),0)); ring(.0585,.0135,.0011,(math.radians(82),0,0)); ring(.0590,.0135,.0009,(math.radians(86),math.radians(6),0))
    return ((0,0,.0235),.118,4)
def badge():
    b=paint('face',rough=.10,spec=.5,coat=1); s=steel()
    rbox('rim',(.0760,.0030,.0300),.0042,s,(0,0,0),ry=.0008); rbox('face',(.0725,.0030,.0265),.003,b,(0,-.0008,0),ry=.0010)
    return ((0,0,0),.098,5)
def cap():
    b=paint('twill',rough=.9,spec=.2,sheen=.2,noise=.00018,scale=2200); n=1080; r=300
    az=np.linspace(-np.pi,np.pi,n,endpoint=False); ph=np.linspace(0,np.pi/2,r); H=.114
    A,Pp=np.meshgrid(az,ph); hr=np.sin(Pp)**.93; rr=np.cos(Pp)**.62
    fr=.5+.5*np.cos(A); hx=.083; hy=.100
    X=hx*rr*np.sin(A); Yy=-hy*rr*np.cos(A)*(1-.05*fr*hr); Z=H*hr*(1+.02*fr)
    V=np.stack([X,Yy,Z],-1); du=np.gradient(V,axis=1); dv=np.gradient(V,axis=0); N=np.cross(du,dv); N/=np.linalg.norm(N,axis=-1)[...,None]+1e-12; N*=np.sign((N*V).sum(-1,keepdims=True))
    disp=np.zeros((r,n)); per=2*np.pi*.092
    for s0 in np.radians([-40,40,-98,98,-150,150]):
        d=np.abs((A-s0+np.pi)%(2*np.pi)-np.pi)*rr*.092*1000; arcl=hr*H*1000
        disp+=-.0009*np.exp(-(d/.9)**2)+.0005*np.exp(-((d-3)/2.6)**2)-.00035*np.exp(-((d-4.2)/.5)**2)*(np.cos(arcl/2.6*2*np.pi)>-.3)
    d=hr*H*1000
    for q in(7,20): disp-=.0003*np.exp(-((d-q)/.5)**2)*(np.cos(A*92/2.6*2*np.pi)>-.3)
    rng=np.random.default_rng(3); w=gaussian_filter(rng.standard_normal((r,n)),(16,26),mode=('nearest','wrap')); disp+=w/w.std()*.0006*np.clip(1.2-hr,0.15,1)
    for s0 in np.radians([-68,68,-125,125,180]):
        e=np.hypot((np.abs((A-s0+np.pi)%(2*np.pi)-np.pi))*rr*92,(hr-.70)*128); disp+=.0008*np.exp(-((e-3.4)/1.0)**2)-.004*np.exp(-(e/1.9)**4)
    surf('dome',V+N*disp[...,None],b,True)
    lathe('btn',[(0,.0045)]+[(.0075*math.sin(t),.0045*math.cos(t)) for t in np.linspace(.1,1.5,12)],b,60,pos=(0,-.0+.0,H*1.012))
    # peak
    u=np.linspace(-1,1,320); t=np.linspace(0,1,150); U,TT=np.meshgrid(u,t); a=U*1.30
    bx=.083*np.sin(a); by=-.100*np.cos(a); L=.084*np.clip(1-np.abs(U)**3.2,0,1)**.62
    ox=bx*(1+TT*.10*(1-np.abs(U)**4)); oy=by-L*TT; oz=.006-.26*L*TT*(.45+.55*TT)-.034*(ox/.085)**2*(TT*np.clip(1-np.abs(U)**6,0,1))
    V=np.stack([ox,oy,oz],-1); dd=TT*L*1000; ds=np.zeros_like(TT)
    for q in range(8,66,8): ds-=.00028*np.exp(-((L*1000-dd-q+4)/.5)**2)*(np.cos(U*110/2.8*2*np.pi)>-.3)
    V[...,2]+=ds; surf('peak',V,b,solid_t=.0034); 
    e=V[-1]; tube('edge',e[::4],.0021,b)
    ins=fabric('in',None); z=np.linspace(0,1,2)
    return ((0,-.02,.030),.240,12)
def tote():
    b=paint('canvas',rough=.95,spec=.1,sheen=.15,noise=.0004,scale=1900); w,h=.38,.42; nx,nz=260,290
    x=np.linspace(-1,1,nx); z=np.linspace(0,1,nz); X,Z=np.meshgrid(x,z); rng=np.random.default_rng(5)
    f=lambda s,a:(lambda q:q/q.std()*a)(gaussian_filter(rng.standard_normal((nz,nx)),s))
    ed=(1-np.abs(X)**8)*(1-(1-Z)**14)
    y=-.018*ed*(1-.35*Z)+ed*(f((90,16),.0026)*(1-Z*.5)+f((22,10),.0005)+f((50,50),.0012))-.003*np.cos(X*np.pi*3)*(1-Z)*ed
    for hx in(-.42,.42): y-=.0045*np.exp(-((X-hx-(1-Z)*hx*.25)/.10)**2)*Z**1.5
    seam=lambda d,q:-.0004*np.exp(-((d-q)/.7)**2)
    dz=(1-Z)*h*1000; y-=seam(dz,30)*1.6+seam(dz,28)*1.0; y-=.0008*(dz<29)
    xs=X*w/2*(1-.018*np.sin(Z*np.pi))+f((40,200),.001); zz=(Z-1)*h+f((200,40),.0008)
    zz=zz-.004*(1-np.cos(X*np.pi*1.0))*Z*.5
    V=np.stack([xs,y,zz],-1); surf('front',V,b,solid_t=.0014); B=V.copy(); B[...,1]=.010+.3*-y; surf('back',B,b,solid_t=.0014)
    for s,off in((-1,-.004),(1,.020)):
        t=np.linspace(0,1,120); cx=.080; px=np.where(1,0,0)+(-cx*np.cos(np.pi*t)); drop=.255*np.sin(np.pi*t)**.55; pz=drop
        c=np.c_[px,np.full(120,off)+s*0.0,pz-.0]; c=np.r_[[(-cx,off-.002*0,-.034)],c,[(cx,off,-.034)]]
        if s<0: c[:,1]=np.interp(c[:,2],[-.034,0,.05,.255],[-.0235,-.0235,-.016,-.004])
        c,_=loop_smooth(c,150,False,3); tg=np.gradient(c,axis=0); tg/=np.linalg.norm(tg,axis=1)[:,None]; nn=np.cross(tg,(0,1,0)); nn/=np.linalg.norm(nn,axis=1)[:,None]
        surf('handle',np.stack([c+nn*k for k in np.linspace(-.0125,.0125,9)]),b,solid_t=.0022)
    return ((0,0,-.085),.76,2)
def tumbler():
    b=paint('pow',rough=.45,spec=.45,noise=.00012,scale=2600); s=steel(); cl=solid('lid',(.03,.03,.033),.25,0,.4)
    lathe('b',[(0,0),(.029,0)]+arc(.0295,.003,.003,-90,-8)+[(.0405,.150),(.0405,.152)],b,220)
    lathe('rim',[(.0402,.151),(.0412,.1518),(.0416,.1535),(.0416,.1600),(.0408,.1612),(.036,.1612)],s,220)
    lathe('lid',[(.0398,.1612),(.0402,.1625),(.0402,.1665)]+arc(.0380,.1665,.0022,0,90)+[(.030,.1687),(.0285,.1668),(0,.1668)],cl,200)
    rbox('tab',(.020,.012,.0045),.002,cl,(0,-.018,.1690)); lathe('foot',[(0,-.0010),(.0288,-.0010),(.0296,.0012),(.0298,.0032)],s)
    return ((0,0,.084),.205,5)
def button():
    b=paint('face',rough=.09,spec=.5,coat=1); R=.029
    t=np.linspace(0,1,40); p=[(R*.93*x,.0052-.0034*x**2.6) for x in t]+arc(R-.0034,-.0016,.0034,62,-60,14)
    o=lathe('btn',[(x,z) for x,z in p],b,240); o.rotation_euler=(math.radians(90),0,0)
    return ((0,0,0),.076,3)
def coaster():
    b=paint('face',rough=.30,spec=.45,coat=.15,noise=.00005,scale=2400); ck=solid('cork',(.42,.25,.13),.95); R=.047
    o=lathe('c',[(0,.0062),(R-.0016,.0062)]+arc(R-.0016,.0046,.0016,90,0,8)+[(R,.0010)],b,240); o.rotation_euler=(math.radians(90),0,0)
    o=lathe('k',[(R,.0010),(R,-.0022),(R-.0008,-.003),(0,-.003)],ck,200); o.rotation_euler=(math.radians(90),0,0)
    return ((0,0,0),.122,14)
def deskmat():
    b=paint('mat',rough=.95,spec=.1,sheen=.15,noise=.00025,scale=1500); rb=solid('rub',(.02,.02,.022),.9)
    rbox('m',(.600,.0030,.300),.014,b,(0,0,0),ry=.0010); rbox('r',(.598,.0020,.298),.013,rb,(0,.0022,0))
    a=[(-.283,-.133),(.283,-.133),(.283,.133),(-.283,.133)]
    n=lambda c,s,q:[(c[0]+s*math.cos(math.radians(x)),c[1]+s*math.sin(math.radians(x))) for x in np.linspace(q,q+90,8)]
    P=np.array(n(a[0],.0145,180)+n(a[1],.0145,270)+n(a[2],.0145,0)+n(a[3],.0145,90)); P=np.r_[P,P[:1]]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.linspace(0,d[-1],2600); X=np.interp(t,d,P[:,0]); Z=np.interp(t,d,P[:,1])
    r=.0011+.0006*np.cos(t/.0028*2*np.pi); o=tube('hem',np.c_[X,-.0012-.0*r,Z],.0016,b)
    return ((0,0,0),.690,0)
G={'mug':mug,'bottle':bottle,'notebook':notebook,'pen':pen,'keychain':keychain,'badge':badge,'cap':cap,'tumbler':tumbler,'button':button,'coaster':coaster,'deskmat':deskmat,'tote':tote}
def light_goods(c,w):
    k=w*1.0; c=np.array(c); q=(w/.86)**2
    area(c+k*np.array((-1.9,-1.5,1.5)),c,(1.3*k,1.9*k),52*q); area(c+k*np.array((2.0,-1.3,.3)),c,(.7*k,2.0*k),20*q); area(c+k*np.array((0,-.6,2.4)),c,(2*k,.8*k),16*q)
if __name__=='__main__':
    for n in sys.argv[1:]:
        reset(); c,w,el=G[n](); s,cam=setup(RES,SPP,world=.25); light_goods(c,w); aim(cam,c,w,1,el); passes(n+'-front'); compose(n+'-front'); test(n+'-front',['#FAFAFA','#2563EB','#1B1B1D'])
