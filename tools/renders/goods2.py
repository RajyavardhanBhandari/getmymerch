"""More goods: drinkware, desk, bags, wearables, home. Same conventions as goods.py."""
from goods import *
from PIL import Image as _I
FONT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
dark=lambda r=.5:solid('dark',(.028,.028,.032),r)
white=lambda:solid('white',(.86,.86,.85),.6)
def text(s,size,mat,loc,rot=(90,0,0),depth=.0002,align='CENTER'):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size; c.extrude=depth; c.align_x=align; c.align_y='CENTER'
    if os.path.exists(FONT): c.font=bpy.data.fonts.load(FONT,check_existing=True)
    c.materials.append(mat); o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=[math.radians(a) for a in rot]; return o
def torus(R,r,mat,loc,rot=(0,0,0),n=128):
    bpy.ops.mesh.primitive_torus_add(location=loc,rotation=[math.radians(a) for a in rot],major_radius=R,minor_radius=r,major_segments=n,minor_segments=20); o=bpy.context.object; o.data.materials.append(mat); bpy.ops.object.shade_smooth(); return o
def disc(prof,mat,n=240,loc=(0,0,0)):
    """Lathe whose axis points at the camera; prof is (radius, distance towards the camera)."""
    o=lathe('d',prof,mat,n); o.rotation_euler=(math.radians(90),0,0); o.location=loc; return o
def noise(shape,s,a,seed=1):
    q=gaussian_filter(np.random.default_rng(seed).standard_normal(shape),s); return q/q.std()*a
def cloth(name,mat,outline,z0,z1,depth,n=(320,260),t=.0016,back=None):
    """Soft sheet facing the camera. outline(v)->(left,right) half widths in m, depth(u,v,X,Z)->bulge towards the camera."""
    v=np.linspace(0,1,n[0]); u=np.linspace(-1,1,n[1]); U,V=np.meshgrid(u,v); L,R=outline(v); X=np.where(U<0,U*L[:,None],U*R[:,None]); Z=z0+(z1-z0)*V
    Y=-depth(U,V,X,Z); surf(name,np.stack([X,Y,Z],-1),mat,solid_t=t)
    if back is not None: surf(name+'b',np.stack([X,back-Y*.35,Z],-1),mat,solid_t=t)
    return X,Y,Z
def ribbon(name,P,w,mat,t=.0012,n=150,up=(0,1,0)):
    from scipy.interpolate import PchipInterpolator as PI
    P=np.array(P,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; c=PI(d,P)(np.linspace(0,d[-1],n)); c,_=loop_smooth(c,n,False,90); g=np.gradient(c,axis=0); g/=np.linalg.norm(g,axis=1)[:,None]; k=np.cross(g,up); k/=np.linalg.norm(k,axis=1)[:,None]+1e-9
    return surf(name,np.stack([c+k*x for x in np.linspace(-w/2,w/2,7)]),mat,solid_t=t)
def parent(objs,rot=(0,0,0),loc=(0,0,0)):
    e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e)
    for o in objs: o.parent=e
    e.rotation_euler=[math.radians(a) for a in rot]; e.location=loc; return e
def new_objects(f):
    a=set(bpy.data.objects); f(); return [o for o in bpy.data.objects if o not in a and o.parent is None]
# ---------- drinkware
def enamel():
    b=paint('en',rough=.16,coat=.6); rim=dark(.25); R,H=.043,.082
    p=[(0,.002),(.036,.002)]+arc(R-.005,.007,.005,-90,0)[:-1]+[(R,.03),(R,H-.003),(R+.0012,H-.001)]; lathe('m',p,b,220)
    lathe('in',[(R-.0012,H-.001),(R-.0012,.010),(R-.008,.004),(0,.004)],b,200); torus(R+.0006,.0013,rim,(0,0,H))
    t=np.linspace(-1.35,1.35,50); P=np.c_[R-.004+.029*np.cos(t)**.6,np.zeros(50),.045+.026*np.sin(t)/np.sin(1.35)]; o=tube('h',P,.0030,b); o.scale=(1,2.0,1)
    return ((.0125,0,.041),.150,7)
def sipper():
    b=paint('pl',rough=.38,spec=.45); k=dark(.35); R=.0365
    p=[(0,0),(R-.004,0)]+arc(R-.004,.004,.004,-90,0)+[(R,.05),(R,.098)]+[(R-.0032*math.sin(x)**2,.098+.034*x/math.pi) for x in np.linspace(.1,math.pi-.1,24)]+[(R,.134),(R,.150)]+arc(R-.010,.150,.010,0,60,12)+[(.0300,.1605),(.0300,.166)]
    lathe('b',p,b,220); lathe('lid',[(0,.164),(.0318,.164)]+arc(.0308,.166,.0012,-60,0)+[(.0322,.180)]+arc(.0292,.180,.003,0,80)+[(.017,.1875),(.0125,.1905),(.0118,.197),(0,.197)],k,220)
    for i in range(44):
        a=i/44*2*math.pi; rbox('g',(.0011,.0011,.012),.0004,k,(.0323*math.cos(a),.0323*math.sin(a),.1725),(0,0,a),seg=2)
    lathe('sp',[(.0085,.196),(.0085,.203),(.0098,.2045),(.0098,.2105),(.0078,.2135),(0,.2135)],solid('spout',(.75,.75,.76),.35),120)
    return ((0,0,.1065),.250,4)
def flask():
    b=paint('pow',rough=.42,noise=.0001,scale=2600); s=steel(); R=.0335
    lathe('b',[(R,.012),(R,.180)]+arc(R-.004,.180,.004,0,70,8)+[(R-.004,.1845)],b,220); lathe('ba',[(0,0),(R-.002,0)]+arc(R-.002,.002,.002,-90,0)+[(R,.0112),(R-.0008,.012)],s,220)
    lathe('ri',[(R-.004,.1840),(R-.0035,.1845),(R-.0035,.1885),(R-.003,.189)],s,220)
    lathe('cup',[(0,.189),(R-.002,.189)]+arc(R-.0015,.1905,.0015,-90,0)+[(R,.196),(R-.0018,.236)]+arc(R-.0058,.236,.004,0,85)+[(0,.2405)],b,220)
    lathe('b2',[(R+.0002,.1935),(R+.0002,.1955)],s)
    return ((0,0,.120),.275,3)
# ---------- desk
def wire(x0,x1,z,mat,step=.0085,R=.0052,y=0,vert=False,gap=.0028):
    q=x0
    while q<=x1:
        for d in(0,gap): torus(R,.00055,mat,(z,y,q+d) if vert else (q+d,y,z),(90,0,0) if False else ((0,0,0) if vert else (0,90,0)),48)
        q+=step
def spiral():
    b=paint('card',rough=.5,spec=.35,noise=.00006,scale=1800); pg=solid('pages',(.90,.88,.82),.9); k=dark(.3)
    rbox('back',(.148,.0016,.210),.006,dark(.6),(0,.0072,0)); rbox('pages',(.144,.0118,.205),.004,pg,(.001,0,0)); rbox('front',(.148,.0016,.210),.006,b,(0,-.0069,0),ry=.0004)
    z=-.094
    while z<.096: 
        for d in(0,.0026): torus(.0098,.00065,k,(-.0735,0,z+d),(6,0,0),64)
        rbox('hole',(.0042,.0004,.0052),.0008,k,(-.0655,-.0078,z+.0013),seg=2); z+=.0088
    return ((-.004,0,0),.262,1)
def sheet_grid(w,top,rows,cols,ch,mat,ink,y,bold=0):
    for c,d in enumerate('MTWTFSS'): text(d,.0052,mat,((c-3)*w/7,y,top),depth=.00005)
    n=1
    for r in range(rows):
        for c in range(7):
            if r==0 and c<cols: continue
            if n>31: return
            text(str(n),.0058,ink if c<6 else mat,((c-3)*w/7,y,top-(r+1)*ch),depth=.00005); n+=1
def deskcal():
    pg=paint('page',rough=.75,spec=.25); card=dark(.7); acc=solid('acc',(.86,.16,.05),.6); ink=solid('ink',(.05,.05,.06),.7); s=dark(.3)
    def front():
        rbox('stand',(.210,.0022,.150),.002,card,(0,.0022,0)); rbox('page',(.202,.0018,.138),.0015,pg,(0,0,.0035),ry=.0003)
        text('JANUARY',.0085,acc,(.052,-.0012,.052),depth=.00005); 
        for o in new_objects(lambda:sheet_grid(.084,.0385,6,4,.0128,acc,ink,-.0012)): o.location.x+=.052
    e=parent(new_objects(front),(-14,0,0),(0,-.030,.074))
    parent(new_objects(lambda:rbox('leg',(.210,.0022,.150),.002,card)),(14,0,0),(0,.012,.074)); rbox('foot',(.210,.066,.002),.0008,card,(0,-.010,.001))
    q=-.096
    while q<.097: 
        for d in(0,.0024): torus(.0062,.0006,s,(q+d,-.0105,.1475),(0,90,0),48)
        q+=.0082
    return ((0,-.02,.078),.250,8)
def infinity():
    w=paint('wood',rough=.45,spec=.35,coat=.15,noise=.00004,scale=500); cu=white(); ink=solid('ink',(.03,.03,.035),.6); wd=solid('oak',(.52,.33,.17),.55)
    rbox('base',(.150,.062,.030),.003,w,(0,0,.015),ry=.0014); rbox('post',(.150,.012,.092),.003,w,(0,.025,.074),ry=.0014)
    for x,n in((-.0225,'3'),(.0225,'1')): rbox('cube',(.0425,.034,.0425),.0025,cu,(x,-.002,.0517),ry=.0016); text(n,.036,ink,(x,-.0192,.0517),depth=.0001)
    rbox('bar',(.128,.013,.0165),.0016,wd,(0,.0095,.0835),ry=.001); text('DECEMBER',.0098,ink,(0,.0028,.0835),depth=.0001)
    return ((0,0,.060),.190,9)
def mousepad():
    b=paint('mat',rough=.95,spec=.1,sheen=.15,noise=.0002,scale=1700); rb=solid('rub',(.02,.02,.022),.9)
    rbox('m',(.230,.0020,.190),.012,b,(0,-.0012,0),ry=.0007); rbox('r',(.2305,.0032,.1905),.012,rb,(0,.0014,0)); return ((0,0,0),.272,0)
def frame():
    f=solid('frame',(.022,.022,.025),.32,0,.2); p=paint('paper',rough=.8,spec=.2,noise=.00003,scale=900); w,h,t=.230,.290,.014
    for x in(-1,1): rbox('v',(t,.018,h),.0006,f,(x*(w-t)/2,0,0),ry=.0010)
    for z in(-1,1): rbox('h',(w-2*t+.0004,.0178,t),.0004,f,(0,0,z*(h-t)/2),ry=.0010)
    rbox('p',(w-2*t+.002,.002,h-2*t+.002),.0004,p,(0,-.0015,0)); return ((0,0,0),.345,0)
def clock():
    d=paint('dial',rough=.6,spec=.3); k=dark(.3); s=solid('sec',(.90,.20,.05),.4); R=.140
    disc([(0,.0),(R-.008,.0)],d); disc([(R-.0085,-.004),(R-.0085,.014)]+arc(R-.0055,.014,.003,180,90,6)+arc(R-.002,.0105,.0065,90,0,10)+[(R+.0045,-.012),(R-.004,-.014)],k)
    for i in range(12):
        a=math.radians(i*30); L=.014 if i%3==0 else .008; rbox('i',(.0032 if i%3==0 else .0018,.0008,L),.0003,k,((R-.021+(.014-L)/2)*math.sin(a),-.0006,(R-.021+(.014-L)/2)*math.cos(a)),(0,a,0),seg=2)
    def hand(a,L,w,y,m,tail=.018): a=math.radians(a); rbox('h',(w,.0012,L+tail),w*.45,m,((L-tail)/2*math.sin(a),y,(L-tail)/2*math.cos(a)),(0,a,0),seg=3)
    hand(305,.062,.0052,-.004,k); hand(60,.096,.0038,-.0058,k); hand(168,.104,.0014,-.0074,s,.028); disc([(0,.010),(.0052,.010),(.0058,.0092),(.0058,0)],k,80)
    return ((0,0,0),.330,2)
def poster():
    p=paint('paper',rough=.7,spec=.25); wd=solid('oak',(.55,.35,.18),.55); w,h=.300,.420
    cloth('p',p,lambda v:(np.full_like(v,w/2),)*2,-h/2,h/2,lambda U,V,X,Z:.0030*np.sin(V*np.pi)*(1+.35*np.cos(U*2.2))+.0012*np.sin(V*np.pi*2+U),t=.0004)
    for z in(-1,1): 
        for y in(-.0060,.0060): rbox('bar',(w+.014,.0085,.017),.0015,wd,(0,y,z*(h/2-.004)),ry=.0010)
    c=solid('cord',(.08,.07,.06),.8); tube('c',np.array([(-w*.36,0,h/2+.004),(-.02,0,h/2+.055),(0,0,h/2+.062),(.02,0,h/2+.055),(w*.36,0,h/2+.004)]),.0011,c)
    return ((0,0,.022),.560,0)
def penstand():
    b=paint('pow',rough=.45,noise=.0001,scale=2600); R,H=.041,.102; wd=solid('oak',(.55,.35,.18),.55)
    lathe('p',[(0,.006),(R-.002,.006)]+arc(R-.0015,.0075,.0015,-90,0,6)+[(R,H-.0012)]+arc(R-.0010,H-.001,.0010,0,180,8)+[(R-.0022,.012),(0,.011)],b,220); lathe('b',[(0,0),(R-.002,0)]+arc(R-.0012,.0012,.0012,-90,0,6)+[(R,.0052),(R-.001,.006)],wd,220)
    def rod(x,y,L,r,rx,ry,m,tip=None):
        o=lathe('r',[(0,-L/2),(r*.7,-L/2),(r,-L/2+.001),(r,L/2-.012),(r*.98,L/2-.001),(0,L/2)],m,48); o.location=(x,y,.012+L/2); o.rotation_euler=(math.radians(rx),math.radians(ry),0)
        if tip: q=lathe('t',[(r*.99,L/2-.013),(r*.4,L/2+.004),(0,L/2+.008)],tip,40); q.location=o.location; q.rotation_euler=o.rotation_euler
    rod(-.014,.004,.150,.0040,3,-9,dark(.25)); rod(.006,.012,.158,.0037,-3,3,solid('ye',(.90,.52,.05),.45),solid('wood',(.72,.52,.32),.7)); rod(.020,.002,.140,.0045,2,11,steel())
    return ((0,0,.085),.215,7)
def phonestand():
    b=paint('al',rough=.34,spec=.5,coat=.15); k=solid('rub',(.02,.02,.022),.9)
    def plate():
        o=rbox('pl',(.078,.0045,.118),.009,b,ry=.0011); h=rbox('cut',(.020,.03,.011),.0054,b,(0,0,-.045)); m=o.modifiers.new('h','BOOLEAN'); m.object=h; m.operation='DIFFERENCE'; o.modifiers.move(len(o.modifiers)-1,1); h.hide_render=True
    parent(new_objects(plate),(-19,0,0),(0,.010,.070))
    for x in(-1,1): 
        rbox('lip',(.016,.018,.0045),.0016,b,(x*.026,-.0175,.0155),ry=.001); rbox('lp',(.016,.0045,.013),.002,b,(x*.026,-.0265,.0200),ry=.001); rbox('pad',(.013,.0012,.009),.001,k,(x*.026,-.0238,.0215))
    rbox('base',(.084,.092,.0050),.002,b,(0,.006,.0028),ry=.0012); rbox('ft',(.078,.086,.0014),.001,k,(0,.006,.0004)); rbox('neck',(.040,.005,.045),.002,b,(0,.030,.026),(math.radians(14),0,0),ry=.001)
    return ((0,0,.064),.172,8)
def powerbank():
    b=paint('rub',rough=.5,spec=.4,noise=.00005,scale=2600); k=dark(.3)
    rbox('p',(.069,.0155,.144),.0095,b,ry=.0045,seg=10); 
    for i in range(4): rbox('l',(.0030,.0003,.0030),.0014,solid('led%d'%i,(.70,.82,1.) if i<3 else (.35,.36,.38),.4),(-.0245+i*.0058,-.00775,-.061),seg=2)
    rbox('port',(.0135,.0065,.0008),.0003,k,(-.012,0,.0720)); rbox('port',(.0090,.0034,.0008),.0003,k,(.012,0,.0720)); rbox('btn',(.0016,.0052,.014),.0007,k,(.0346,0,.040)); return ((0,0,0),.190,3)
def usb():
    b=paint('lac',rough=.25,coat=.4); s=steel(); k=dark(.4)
    rbox('b',(.046,.0085,.0200),.0030,b,(-.010,0,0),ry=.0012); rbox('m',(.0135,.0046,.0122),.0006,s,(.0192,0,0),ry=.0005); rbox('c',(.0022,.0088,.0204),.002,s,(.0127,0,0),ry=.0006)
    for z in(-.0030,.0030): rbox('h',(.0024,.0002,.0024),.0003,k,(.0205,-.00235,z),seg=2)
    torus(.0030,.0007,s,(-.0348,0,0),(90,0,0)); torus(.0085,.0008,s,(-.0432,0,0),(80,8,0)); return ((-.012,0,0),.092,5)
def charger():
    b=paint('top',rough=.45,spec=.45,noise=.00003,scale=2600); s=steel(); k=dark(.6); R=.050
    disc([(0,.0050),(R-.0032,.0050)]+arc(R-.0032,.0042,.0008,90,10,5)+[(R-.0024,.0030)],b); disc([(R-.0024,.0038),(R-.0014,.0046)]+arc(R-.0014,.0032,.0014,90,0,6)+[(R,-.0030),(R-.0012,-.0045),(0,-.0045)],s)
    tube('w',np.array([(0,.0005,-R+.002),(0,.0005,-R-.012),(.004,.0005,-R-.022),(.018,.0005,-R-.030),(.040,.0005,-R-.034)]),.0018,k); rbox('st',(.0070,.0052,.010),.0015,k,(0,.0005,-R-.004)); return ((0,0,-.008),.142,8)
def trophy():
    b=paint('ac',rough=.14,coat=.7); k=solid('base',(.018,.018,.02),.18,0,.6); s=solid('gold',(.80,.56,.24),.22,1); R=.052; z=.108
    rbox('base',(.100,.052,.028),.0015,k,(0,0,.014),ry=.0018); rbox('base2',(.084,.040,.004),.001,s,(0,0,.030),ry=.0008); rbox('st',(.022,.010,.030),.002,s,(0,.001,.044),ry=.001)
    disc([(0,.0045),(R-.0022,.0045),(R-.0016,.0038),(R-.0016,.002)],b,240,(0,0,z)); disc([(R-.0018,.003),(R-.0010,.0062)]+arc(R+.0016,.0050,.0020,130,10,8)+[(R+.0044,-.0045),(R+.002,-.0066),(0,-.0066)],s,240,(0,0,z))
    return ((0,0,.082),.205,4)
# ---------- small
def idcard():
    b=paint('card',rough=.35,coat=.3); k=dark(.4); s=steel(); st=solid('strap',(.05,.05,.06),.85)
    rbox('h',(.0690,.0036,.1010),.0050,k,(0,.0008,-.004),ry=.0008); rbox('c',(.0600,.0010,.0890),.0030,b,(0,-.0014,-.0065),ry=.0002); rbox('slot',(.015,.0006,.0036),.0016,solid('sl',(.5,.5,.51),.6),(0,-.0012,.0415),seg=3)
    rbox('clip',(.0100,.0032,.012),.002,s,(0,-.001,.0475),ry=.0008); torus(.0050,.0009,s,(0,-.001,.0570),(90,0,0)); rbox('cr',(.0190,.0042,.0090),.0015,s,(0,0,.0650),ry=.0008)
    for x in(-1,1): ribbon('s',[(x*.002,x*.0014,.066),(x*.0050,x*.0014,.085),(x*.0200,x*.001,.120),(x*.0330,0,.165)],.0150,st,t=.0008)
    return ((0,0,.018),.158,2)
def magnet():
    b=paint('gl',rough=.10,coat=1); k=dark(.8); rbox('b',(.0850,.0022,.0600),.0050,b,(0,-.001,0),ry=.0008); rbox('k',(.0842,.0016,.0592),.0048,k,(0,.0009,0)); return ((0,0,0),.112,3)
def opener():
    b=paint('en',rough=.28,coat=.4); s=steel()
    def plate(name,w,h,d,mat,y):
        o=rbox(name,(w,d,h),.008,mat,(0,y,0),ry=.0007); c=rbox('cut',(.027,.05,.021),.009,mat,(0,0,.024)); m=o.modifiers.new('h','BOOLEAN'); m.object=c; m.operation='DIFFERENCE'; o.modifiers.move(len(o.modifiers)-1,1); c.hide_render=True
    plate('s',.0420,.0880,.0034,s,0); 
    rbox('f',(.0350,.0010,.0440),.0045,b,(0,-.0018,-.0165),ry=.0003); rbox('tab',(.009,.0034,.0070),.0015,s,(0,0,.0162),ry=.0006)
    return ((0,0,0),.112,3)
def luggagetag():
    b=paint('pu',rough=.5,spec=.35,noise=.00014,scale=1500); k=solid('st',(.045,.04,.04),.6); s=steel(); k0=k
    o=rbox('t',(.0660,.0042,.1080),.0080,b,(0,0,-.010),ry=.0012); torus(.0050,.0011,s,(0,-.0024,.0345),(90,0,0)); disc([(0,.0004),(.0045,.0004)],dark(.9),60,(0,-.0020,.0345))
    d=.0036; P=[]
    for z in(-1,1): 
        rbox('st',(.0540,.0004,.0006),.0002,k,(0,-.0022,-.010+z*.0495),seg=2)
    for x in(-1,1): rbox('st',(.0006,.0004,.0860),.0002,k,(x*.0290,-.0022,-.010),seg=2)
    T=np.linspace(-.5*np.pi+.25,1.5*np.pi-.25,40); ribbon('l',[(0,-.0030,.0330)]+[(.0150*math.cos(q)*(1 if 1 else 1),-.004+.007*k/39,.0700+.0300*math.sin(q)) for k,q in enumerate(T[::-1])]+[(0,.0032,.0340)],.0085,k0,t=.0016); rbox('bk',(.0150,.0052,.0100),.002,s,(-.0150,-.001,.0700),(0,0,0),ry=.0008)
    return ((0,0,.018),.195,2)
def sticker():
    b=paint('vi',rough=.22,coat=.5); s=.080; n=200; pap=solid('back',(.80,.78,.73),.8)
    def one(name,mat,curl,loc,rot):
        u=np.linspace(-1,1,n); U,V=np.meshgrid(u,u); k=5.; m=np.maximum(np.abs(U),np.abs(V)); L=(np.abs(U)**k+np.abs(V)**k)**(1/k); q=np.where(L>0,m/np.maximum(L,1e-9),1); X=U*q*s/2; Z=V*q*s/2
        d=np.clip((X-Z)/s-.52+0,0,1); Y=-curl*d**2; o=surf(name,np.stack([X-d*curl*.10,Y,Z+d*curl*.10],-1),mat,solid_t=.0004); o.location=loc; o.rotation_euler=(0,math.radians(rot),0)
    one('a',b,0,(.007,.0016,-.006),13); one('b',b,0,(-.006,.0008,-.004),-9); one('c',b,.22,(0,0,0),0); return ((0,0,-.002),.116,0)
def patch():
    b=paint('tw',rough=.95,spec=.1,sheen=.2,noise=.0002,scale=1700); R=.040
    disc([(0,.0016),(R-.002,.0016),(R-.001,.001)],b); a=np.linspace(0,2*np.pi,2400,endpoint=False); t=np.linspace(0,2*np.pi,20,endpoint=False); A,T=np.meshgrid(a,t); r=.0024+.00022*np.cos(A*230+T*1.0)+.00007*np.cos(A*690)
    V=np.stack([(R+r*np.cos(T))*np.cos(A),-.0008-r*np.sin(T)*.8,(R+r*np.cos(T))*np.sin(A)],-1); V=np.concatenate([V,V[:1]]); surf('e',V,b,True); return ((0,0,0),.106,0)
# ---------- bags
def zipline(P,mat,teeth,r=.0032):
    tube('z',np.array(P),r,mat); P,_=loop_smooth(np.array(P,float),200,False,2); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; t=np.arange(0,d[-1],.0030); Q=np.c_[[np.interp(t,d,P[:,k]) for k in range(3)]].T; g=np.gradient(Q,axis=0)
    V=[];F=[]
    for i,(q,e) in enumerate(zip(Q,g)):
        e=e/np.linalg.norm(e); n=np.cross(e,(0,-1,0)); b=len(V); V+=[q+e*a*.0010+n*c*.0019+np.array((0,-1,0))*(r+.0002+h*.0007) for a in(-1,1) for c in(-1,1) for h in(-1,1)]; F+=[tuple(b+k for k in f) for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    me=bpy.data.meshes.new('t'); me.from_pydata([tuple(map(float,v)) for v in V],[],F); me.materials.append(teeth); o=bpy.data.objects.new('t',me); bpy.context.collection.objects.link(o)
def pillow(name,mat,w,h,d,k=6,loc=(0,0,0),wr=0,seed=2,n=300,e=.42,shift=0):
    u=np.linspace(-1,1,n); U,V=np.meshgrid(u,u); m=np.maximum(np.abs(U),np.abs(V)); L=(np.abs(U)**k+np.abs(V)**k)**(1/k); q=np.where(L>0,m/np.maximum(L,1e-9),1); X=U*q*w/2; Z=V*q*h/2; f=np.clip((1-U**2)*(1-V**2),0,1)**e; N=noise((n,n),(26,14),wr,seed)+noise((n,n),(8,8),wr*.25,seed+1)
    for s in(-1,1): surf(name,np.stack([X+loc[0],s*(d/2*f)+(N*f**.5 if s<0 else 0)+loc[1],Z+loc[2]],-1),mat)
    return lambda x,z:-(d/2*np.clip((1-(x/w*2)**2)*(1-(z/h*2)**2),0,1)**e)+loc[1]
def cushion():
    b=paint('lin',rough=.95,spec=.1,sheen=.2,noise=.0003,scale=1500); n=340; u=np.linspace(-1,1,n); U,V=np.meshgrid(u,u); s=.400
    X=U*s/2*(1-.055*(1-V**2)*np.abs(U)**3); X*=1; Z=V*s/2*(1-.055*(1-U**2)*np.abs(V)**3); f=np.clip((1-U**2)*(1-V**2),0,1)**.5; r=np.hypot(U,V)+1e-6; th=np.arctan2(V,U)
    cr=sum(np.exp(-((th-a)/.10)**2)*np.clip((r-.75)/.5,0,1)*np.clip(1.38-r,0,1) for a in np.radians([45,-45,135,-135])); W=noise((n,n),(40,30),.0016,4)+noise((n,n),(12,12),.0004,9)
    for q in(-1,1): surf('c',np.stack([X,q*(.062*f-.010*cr)+W*f**.5,Z],-1),b)
    P=np.r_[[(X[0,i],0,Z[0,i]) for i in range(0,n,6)],[(X[i,-1],0,Z[i,-1]) for i in range(0,n,6)],[(X[-1,i],0,Z[-1,i]) for i in range(n-1,-1,-6)],[(X[i,0],0,Z[i,0]) for i in range(n-1,-1,-6)]]; P=np.r_[P,P[:2]]; tube('pipe',P,.0032,b); return ((0,0,0),.470,2)
def sleeve():
    b=paint('neo',rough=.9,spec=.15,sheen=.15,noise=.00022,scale=1500); k=dark(.7); s=steel(); y=pillow('s',b,.360,.262,.030,12,wr=.0006,e=.30)
    P=[(x,-.0075+.0,.1195-.0022*(abs(x)/.165)**8*2) for x in np.linspace(-.166,.166,40)]; P=[(p[0],y(p[0],p[2])-.0012,p[2]) for p in P]; zipline(P,k,s,.0030); q=P[4]; rbox('sl',(.0110,.0050,.0080),.002,s,(q[0],q[1]-.0040,q[2]),ry=.001); rbox('pl',(.0060,.0018,.0260),.0025,s,(q[0],q[1]-.0062,q[2]-.017),(0,math.radians(6),0),ry=.0006)
    for z in(-.1235,): tube('st',np.array([(x,y(x,z)-.0003,z) for x in np.linspace(-.160,.160,60)]),.0007,b)
    return ((0,0,0),.420,2)
def pouch():
    b=paint('can',rough=.95,spec=.1,sheen=.15,noise=.00034,scale=1700); k=solid('tape',(.55,.40,.24),.8); s=solid('gold',(.78,.58,.28),.3,1); y=pillow('p',b,.230,.155,.034,9,wr=.0010,e=.36)
    P=[(x,y(x,.0640)-.0010,.0640) for x in np.linspace(-.104,.104,40)]; zipline(P,k,s,.0032); q=P[-4]; rbox('sl',(.0110,.0050,.0080),.002,s,(q[0],q[1]-.0040,q[2]),ry=.001); rbox('pl',(.0055,.0018,.0240),.0025,s,(q[0]+.001,q[1]-.0062,q[2]-.016),(0,math.radians(-7),0),ry=.0006)
    return ((0,0,0),.270,3)
def drawstring():
    b=paint('ny',rough=.75,spec=.25,sheen=.15,noise=.00015,scale=2000); k=solid('cord',(.05,.05,.055),.8); h=.420; r=(330,420); w=.170
    out=lambda v:(lambda t:(t,t))(w*(1-.50*np.clip((v-.80)/.2,0,1)**1.6)*(1-.02*np.sin(v*np.pi)))
    N=noise(r,(80,12),.0034,3); N2=noise(r,(26,9),.0012,5)
    def d(U,V,X,Z):
        ed=(1-np.abs(U)**6); g=np.clip((V-.45)/.55,0,1)**2.2; pl=.0075*np.cos(U*34+1.8*np.sin(U*7))*g*(1-.35*np.exp(-((V-.945)/.012)**2)); return .036*ed*(1-(1-V)**8)*(1-.55*np.clip((V-.4)/.6,0,1)**2.4)+ed*(N*(.4+.6*V)+N2)+pl*ed-.008*np.exp(-((V-.945)/.011)**2)
    X,Y,Z=cloth('f',b,out,-h/2,h/2,d,r,.0012,back=.012); i=int(.945*r[0]); tube('c',np.c_[X[i],Y[i]-.0005,Z[i]][8:-8:4],.0026,k)
    zt=Z[i,0]
    for s in(-1,1):
        x=X[i,8 if s<0 else -9]; tube('cd',np.array([(x,-.002,zt),(s*.128,-.004,zt-.012),(s*.176,-.006,zt-.120),(s*.186,-.006,zt-.260),(s*.170,-.004,-h/2+.030)]),.0027,k); torus(.0062,.0016,steel(),(s*.158,-.012,-h/2+.022),(90,0,0)); 
    return ((0,0,-.005),.520,1)
def backpack():
    b=paint('poly',rough=.8,spec=.2,sheen=.15,noise=.00022,scale=1700); k=dark(.7); s=steel(); n=360; w,h,D=.300,.430,.100
    u=np.linspace(-1,1,n); U,V=np.meshgrid(u,u)
    def body(w,h,dp,z,yb,k1=4.5,top=.0,wr=.0015,seed=3,e=.26):
        m=np.maximum(np.abs(U),np.abs(V)); L=(np.abs(U)**k1+np.abs(V)**k1)**(1/k1); q=np.where(L>0,m/np.maximum(L,1e-9),1); X=U*q*w/2; Z=V*q*h/2; X=X*(1-top*np.clip(Z/h*2,0,1)**2); f=np.clip((1-U**4)*(1-V**4),0,1)**e; N=(noise((n,n),(30,30),wr,seed)+noise((n,n),(10,10),wr*.3,seed+4))*f; Y=yb-dp*f-N; surf('b',np.stack([X,Y,Z+z],-1),b); return X,Y,Z+z
    X,Y,Z=body(w,h,D,0,.02,top=.14); 
    for ks in(-1,):
        t=np.linspace(-1.0,1.0,80)
    # main zip follows the arch
    a=np.linspace(-.16*np.pi,1.16*np.pi,120); P=[]
    for t in a:
        c,s_=math.cos(t),math.sin(t); m=.93/max(abs(c),abs(s_)); i=int((s_*m+1)/2*(n-1)); j=int((c*m+1)/2*(n-1)); P.append((X[i,j],Y[i,j]-.0005,Z[i,j]))
    zipline(P,k,s,.0036)
    Xp,Yp,Zp=body(.245,.205,.034,-.088,-.068,k1=6,wr=.0011,seed=8); j=np.linspace(int(n*.04),int(n*.96),50).astype(int); i=int(n*.90); zipline(np.c_[Xp[i,j],Yp[i,j]-.0008,Zp[i,j]],k,s,.0032)
    for (q,dx) in((P[22],-.004),(tuple(np.array([Xp[i,j[5]],Yp[i,j[5]],Zp[i,j[5]]])),.002)): rbox('sl',(.0110,.0060,.0085),.002,s,(q[0],q[1]-.005,q[2]),ry=.001); rbox('pl',(.0060,.0022,.0300),.0025,s,(q[0]+dx*.4,q[1]-.008,q[2]-.019),(0,math.radians(5),0),ry=.0007)
    ribbon('h',[(-.030,0,.200),(-.032,0,.232),(-.018,0,.252),(.018,0,.252),(.032,0,.232),(.030,0,.200)],.022,b,t=.004)
    for x in(-1,1): ribbon('st',[(x*.090,.030,.185),(x*.130,.045,.200),(x*.146,.050,.120),(x*.152,.050,-.020),(x*.140,.040,-.150),(x*.105,.03,-.190)],.040,b,t=.009)
    return ((0,0,.012),.540,3)
# ---------- wearables
def apron():
    b=paint('dr',rough=.95,spec=.1,sheen=.2,noise=.0003,scale=1700); k=solid('tie',(.045,.045,.05),.85); r=(420,330); z0,z1=-.43,.38; zb=.06; H=z1-z0
    def out(v):
        z=z0+H*v; t=np.clip((z-zb)/(z1-.02-zb),0,1); w=.128+(.330-.128)*(1-np.sin(t*np.pi/2)**.72); w=np.where(z<zb,.330-.004*np.cos(z*9),w); return w,w
    N=noise(r,(110,11),.0052,6); N2=noise(r,(40,26),.0022,8)
    def d(U,V,X,Z): lo=np.clip((zb+.12-Z)/.45,0,1); return .030*(1-np.abs(U)**3)+lo*(N+.006*np.cos(X*52+.6*np.sin(X*11)))*.95+N2*(.35+lo)
    X,Y,Z=cloth('a',b,out,z0,z1,d,r,.0018)
    from scipy.interpolate import RegularGridInterpolator as RI
    f=RI((np.linspace(z0,z1,r[0]),np.linspace(-1,1,r[1])),Y,bounds_error=False,fill_value=None); ow=lambda z:np.interp(z,np.linspace(z0,z1,400),out(np.linspace(0,1,400))[0]); at=lambda x,z,o=.0024:(x,float(f((z,x/ow(z))))-o,z)
    # hems
    for q in(.0,): 
        for s in(-1,1): tube('e',np.array([at(s*ow(z)*.999,z,.0) for z in np.linspace(z0+.002,z1-.002,140)]),.0021,b); tube('st',np.array([at(s*(ow(z)-.013),z,.0011) for z in np.linspace(z0+.013,z1-.013,140)]),.0006,b)
    for z in(z0+.001,z1-.001): tube('e',np.array([at(x,z,0) for x in np.linspace(-ow(z),ow(z),60)]),.0021,b)
    pw,pt,pb=.150,-.055,-.235; uu=np.linspace(-1,1,90); vv=np.linspace(0,1,70); PV=np.array([[at(x*pw,pb+(pt-pb)*v,.0042+.0030*v**3) for x in uu] for v in vv]); surf('po',PV,b,solid_t=.0022); tube('ps',PV[-5]-np.array((0,.0014,0)),.0006,b); tube('pm',PV[:,45]-np.array((0,.0014,0)),.0006,b)
    for e in(PV[:,0],PV[:,-1],PV[0]): tube('pe',e,.0013,b)
    ribbon('n',[at(-.105,z1-.012),(-.112,-.03,z1+.03),(-.085,-.01,z1+.120),(0,.0,z1+.170),(.085,-.01,z1+.120),(.112,-.03,z1+.03),at(.105,z1-.012)],.024,k,t=.0022)
    for s in(-1,1): ribbon('t',[at(s*.318,zb-.008),(s*.360,-.004,zb-.030),(s*.392,-.002,zb-.120),(s*.384,-.004,zb-.270)],.022,k,t=.0020); 
    return ((0,0,.055),1.06,1)
def bucket():
    b=paint('tw',rough=.92,spec=.15,sheen=.2,noise=.0002,scale=2000); n=900; a=np.linspace(-np.pi,np.pi,n,endpoint=False)
    C=np.array([(0,.092),(.060,.0915),(.0745,.0890),(.0790,.0835),(.0815,.070),(.0880,.030),(.0915,.004),(.0925,0),(.0945,-.0035),(.108,-.022),(.130,-.047),(.1375,-.056)]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]
    from scipy.interpolate import PchipInterpolator as PI
    t=np.linspace(0,d[-1],420); R=PI(d,C[:,0])(t); Z=PI(d,C[:,1])(t); A,T=np.meshgrid(a,t); RR=np.repeat(R[:,None],n,1); ZZ=np.repeat(Z[:,None],n,1); br=np.clip((T-d[7])/(d[-1]-d[7]),0,1); wob=.0065*np.cos(A*2+.4)+.0030*np.cos(A*3+1); ZZ=ZZ+br**1.3*wob; W=noise((420,n),(18,30),.0008,5); RR=RR+W*np.clip(T/.05,0,1)
    st=np.zeros_like(T); 
    for q in np.arange(d[7]+.006,d[-1]-.003,.0072): st-=.00042*np.exp(-((T-q)/.0006)**2)*(np.cos(A*300)>-.4)
    for q in(d[3]+.002,d[3]-.003): st-=.0004*np.exp(-((T-q)/.0006)**2)
    st-=.0009*np.exp(-((T-d[7])/.0009)**2); st-=.0009*np.exp(-((T-d[2]-.004)/.0009)**2)
    for s0 in(-np.pi/2,np.pi/2): st-=.0009*np.exp(-((A-s0)*.09/.0010)**2)*(T>d[3])
    ZZ=ZZ+st*np.clip(br*4,0,1); RR=RR+st*(1-np.clip(br*4,0,1)); V=np.stack([RR*.94*np.sin(A),-RR*1.06*np.cos(A),ZZ],-1); surf('b',V,b,True,solid_t=.0022); e=V[-1]; tube('e',np.r_[e[::4],e[:5:4]],.0019,b)
    for x in(-1,1):
        for z in(.046,): q=x*1.20; torus(.0032,.0010,steel(),(.0845*.94*math.sin(q),-.0865*1.06*math.cos(q),z),(90,0,math.degrees(q)),40)
    return ((0,-.02,.012),.330,9)
def beanie():
    b=paint('kn',rough=.98,spec=.05,sheen=.35,noise=.0003,scale=900); n=1600; a=np.linspace(-np.pi,np.pi,n,endpoint=False); m=360; ph=np.linspace(0,1,m); A,Pp=np.meshgrid(a,ph); N=78
    H=.196; z=H*np.sin(Pp*np.pi/2)**.80; r=np.cos(Pp*np.pi/2)**.52*.088*(1+.10*np.sin(Pp*np.pi)*.6); rr=np.abs(np.cos(A*N/2))**.7; kn=np.cos(z/.0042*2*np.pi+np.sign(np.sin(A*N))*1.1)
    fade=np.clip(r/.05,0,1); W=noise((m,n),(26,60),.0016,3); R=r+(.0026*rr+.00045*kn*rr)*fade+W*fade; tilt=.012*np.clip(z/H,0,1)**2
    surf('d',np.stack([R*.98*np.sin(A)+tilt,-R*1.08*np.cos(A)+tilt,z-.002],-1),b,True)
    q=np.linspace(0,1,150); A,Q=np.meshgrid(a,q); zc=-.004+.072*Q; prof=.0058*(1-(2*Q-1)**8)**.5; rc=.0905+.003*np.sin(Q*np.pi); rr=np.abs(np.cos(A*N/2+.7))**.7; kn=np.cos(zc/.0042*2*np.pi+np.sign(np.sin(A*N+1.4))*1.1); W=noise((150,n),(14,60),.0009,7); R=rc+prof+(.0026*rr+.00045*kn*rr)*np.minimum(1,prof/.004)+W
    surf('c',np.stack([R*.98*np.sin(A),-R*1.08*np.cos(A),zc+.0015*np.cos(A*2)],-1),b,True); return ((.004,0,.094),.262,4)
def umbrella():
    b=paint('ny',rough=.6,spec=.3,sheen=.1,noise=.00012,scale=1500); s=steel(); k=dark(.35); N=8; n=720; m=150; a=np.linspace(-np.pi,np.pi,n,endpoint=False)+np.pi/N; t=np.linspace(.004,1,m); A,T=np.meshgrid(a,t); R0=.500
    g=(A*N/(2*np.pi)+.5)%1; g=np.abs(g*2-1); e=1-g**2
    ch=np.cos(np.pi/N)/np.cos((((A+np.pi/N)%(2*np.pi/N))-np.pi/N)); R=R0*np.sin(T*1.22)/np.sin(1.22)*(1-.035*e*T**6)*(ch*.8+.2); Z=.255*(np.cos(T*1.22)-np.cos(1.22))/(1-np.cos(1.22)); Z=Z+.020*e*T**8-.016*e*np.sin(T*np.pi)**1.0; R=R*(1-.0*e)
    W=noise((m,n),(18,18),.0012,3)*e; surf('c',np.stack([R*np.sin(A),-R*np.cos(A),Z+W],-1),b,True,solid_t=.0007)
    for i in range(N):
        x=2*np.pi*i/N+np.pi/N; x=x; p=np.array([(math.sin(x)*R0*math.sin(u*1.22)/math.sin(1.22),-math.cos(x)*R0*math.sin(u*1.22)/math.sin(1.22),.255*(math.cos(u*1.22)-math.cos(1.22))/(1-math.cos(1.22))-.005) for u in np.linspace(.03,1,30)]); tube('r',p,.0019,s); q=p[-1]; bpy.ops.mesh.primitive_uv_sphere_add(radius=.0048,location=q); bpy.context.object.data.materials.append(k)
        j=p[14]; tube('st',np.array([(0,0,.010),(j[0]*.5,j[1]*.5,.01+(j[2]-.01)*.55),j]),.0015,s)
    lathe('fe',[(0,.312),(.0024,.310),(.0042,.285),(.0085,.262),(.0150,.256),(.0155,.252)],k,60); tube('sh',np.array([(0,0,-.500),(0,0,.0),(0,0,.27)]),.0052,s)
    tube('h',np.array([(0,0,-.420),(0,0,-.520)]+[(.034-.034*math.cos(x),0,-.540-.036*math.sin(x)) for x in np.linspace(0,math.pi,14)]+[(.068,0,-.520)]),.0112,k); return ((0,0,-.135),1.12,12)
# ---------- kit
def kit():
    b=paint('box',rough=.55,spec=.35,noise=.00005,scale=1500); k=dark(.35); s=steel(); w=white(); acc=solid('acc',(.86,.18,.05),.5); nb=solid('nb',(.035,.05,.10),.6); pg=solid('pages',(.90,.88,.82),.9); tis=solid('tis',(.82,.80,.76),.9)
    rbox('lid',(.360,.040,.300),.003,b,(0,.085,.150),(math.radians(-5),0,0),ry=.0018)
    # low tray in front
    W,D,H=.360,.150,.058
    rbox('f',(W,.003,H),.001,b,(0,-.075,H/2),ry=.0008); rbox('bk',(W,.003,H),.001,b,(0,.052,H/2),ry=.0008); rbox('fl',(W,.126,.003),.001,b,(0,-.012,.0015))
    for x in(-1,1): rbox('sd',(.003,.126,H),.001,b,(x*(W/2-.0015),-.012,H/2),ry=.0008)
    rng=np.random.default_rng(4)
    for i in range(420):
        x,y=rng.uniform(-.168,.168),rng.uniform(-.068,.045); o=rbox('p',(.030,.0004,.0030),.0002,tis,(x,y,.050+rng.uniform(-.006,.007)),tuple(rng.uniform(-1.2,1.2,3)),seg=1) if i<240 else None
    R=.031; o=[lathe('bt',[(0,0),(R,0)]+[(R,.150)]+arc(R-.013,.150,.013,0,62,12)+[(.0195,.168),(.0195,.172)],k,160),lathe('bl',[(0,.172),(.0205,.172),(.0212,.174),(.0212,.194),(.019,.196),(0,.196)],s,160)]
    for q in o: q.location=(-.128,-.020,.004)
    def mg():
        R,Hh=.040,.088; lathe('m',[(0,.003),(.03,.003)]+arc(R-.006,.009,.006,-90,0)+[(R,Hh-.002)]+arc(R-.0017,Hh-.0017,.0017,0,180)+[(R-.0036,.012),(0,.006)],w,160); t=np.linspace(-1.4,1.4,40); h=tube('h',np.c_[R-.0085+.028*np.cos(t)**.75,np.zeros(40),.046+.026*np.sin(t)],.0050,w)
    parent(new_objects(mg),(0,0,-35),(-.040,-.020,.020))
    def nt(): rbox('a',(.100,.012,.150),.005,pg); rbox('c',(.103,.0022,.153),.005,nb,(0,-.0068,0)); rbox('d',(.103,.0022,.153),.005,nb,(0,.0068,0)); rbox('e',(.0045,.0170,.1545),.0004,acc,(.038,0,0))
    parent(new_objects(nt),(-8,4,0),(.070,.010,.090))
    o=lathe('pn',[(0,0),(.001,0),(.004,.010),(.0046,.012),(.0046,.120),(.004,.128),(0,.130)],acc,60); o.location=(.142,-.030,.012); o.rotation_euler=(math.radians(-6),math.radians(7),0)
    return ((0,0,.146),.430,8)
N={f.__name__:f for f in(enamel,sipper,flask,spiral,deskcal,infinity,mousepad,frame,clock,poster,penstand,phonestand,powerbank,usb,charger,trophy,idcard,magnet,opener,luggagetag,sticker,patch,cushion,sleeve,pouch,drawstring,backpack,apron,bucket,beanie,umbrella,kit)}
if __name__=='__main__':
    for n in (list(N) if sys.argv[1:]==['all'] else sys.argv[1:]):
        try:
            reset(); c,w,el=N[n](); s,cam=setup(RES,SPP,world=.25); light_goods(c,w); aim(cam,c,w,1,el); passes(n+'-front'); compose(n+'-front'); test(n+'-front',['#FAFAFA','#2563EB','#1B1B1D']); print('done',n,flush=True)
        except Exception as e: import traceback; traceback.print_exc(); print('FAIL',n,e,flush=True)
