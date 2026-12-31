import sys,os; HERE=os.path.dirname(os.path.abspath(__file__))+'/'; sys.path.insert(0,HERE)
from cloth import *
which=sys.argv[1]; m=lambda p:(-p[0],p[1])
def tee_segs(neck,step=.011,cw=.262,L=.70,sl=(.405,-.215),sh=(.305,-.318),pit=(.262,-.245)):
    # shoulder line from neck point to sleeve end, clockwise from left hem
    np_=(.088,.0); tip=(.215,-.040)
    m=lambda p:(-p[0],p[1])
    top=np.r_[[np_],bez((.10,-.004),(.15,-.018),(.18,-.022),tip,10),bez(tip,(.27,-.065),(.34,-.14),sl,16)]
    return {
     'neck':bez(m(np_),(-.075,-neck),(.075,-neck),np_,40),
     'topR':top,'cuffR':[sl,sh],'underR':np.r_[bez(sh,(.285,-.29),(.262,-.27),(pit[0],-.30),10)][:],
     'sideR':[(pit[0],-.30),(cw*.985,-.5),(cw,-L)],
     'hem':bez((cw,-L),(.1,-L-.008),(-.1,-L-.008),(-cw,-L),30),
     'sideL':[(-cw,-L),(-cw*.985,-.5),(-pit[0],-.30)],
     'underL':bez((-pit[0],-.30),(-.262,-.27),(-.285,-.29),m(sh),10),
     'cuffL':[m(sh),m(sl)],'topL':[m(p) for p in top[::-1]]}
Y=lambda y,dz=.012:(lambda P:np.c_[P[:,0],np.full(len(P),y),P[:,1]+dz])
SE=('topR','underR','sideR','sideL','underL','topL')
def long_segs(neck,L=.715,cw=.278):
    n=(.092,0); tip=(.225,-.045); so=(.549,-.533); si=(.461,-.597); pit=(.282,-.372)
    top=np.r_[[n],bez((.105,-.004),(.15,-.018),(.19,-.024),tip,10),bez(tip,(.29,-.105),(.42,-.33),so,30)]
    und=np.r_[bez(si,(.385,-.50),(.300,-.385),(pit[0],-.405),26)]
    s={'neck':bez(m(n),(-.078,-neck),(.078,-neck),n,40),'topR':top,'cuffR':[so,si],'underR':und,
     'sideR':[(pit[0],-.405),(cw,-.52),(cw,-L+.07),(cw*.90,-L)],'hem':bez((cw*.90,-L),(.1,-L-.006),(-.1,-L-.006),(-cw*.90,-L),30)}
    s['sideL']=[m(p) for p in s['sideR'][::-1]]; s['underL']=[m(p) for p in und[::-1]]; s['cuffL']=[m(si),m(so)]; s['topL']=[m(p) for p in top[::-1]]
    return s
def short_segs(neck,cw,L,sl,sh,pit,tip):
    n=(.088,0); py=pit[1]-.055
    top=np.r_[[n],bez((.10,-.004),(.15,-.018),(.18,-.022),tip,10),bez(tip,(tip[0]+.055,tip[1]-.025),(sl[0]-.065,sl[1]+.075),sl,16)]
    und=np.r_[bez(sh,(pit[0]+.023,sh[1]+.028),(pit[0],pit[1]-.025),(pit[0],py),10)]
    s={'neck':bez(m(n),(-.075,-neck),(.075,-neck),n,40),'topR':top,'cuffR':[sl,sh],'underR':und,'sideR':[(pit[0],py),(cw*.992,(py-L)/2),(cw,-L)],'hem':bez((cw,-L),(.1,-L-.008),(-.1,-L-.008),(-cw,-L),30)}
    s['sideL']=[m(p) for p in s['sideR'][::-1]]; s['underL']=[m(p) for p in und[::-1]]; s['cuffL']=[m(sh),m(sl)]; s['topL']=[m(p) for p in top[::-1]]; return s
SHORT={'oversized':dict(cw=.305,L=.735,sl=(.450,-.262),sh=(.342,-.372),pit=(.305,-.300),tip=(.250,-.052)),'kids':dict(cw=.252,L=.575,sl=(.372,-.185),sh=(.288,-.283),pit=(.252,-.225),tip=(.212,-.040))}
reset()
if which in SHORT:
    body(); st=.0115; f=panel(short_segs(.120,**SHORT[which]),st,1); b=panel(short_segs(.035,**SHORT[which]),st,2)
    S=[(('f',f[2][k]),('b',b[2][k])) for k in SE]
    r=sew({'f':f,'b':b},S,{'f':Y(-.17),'b':Y(.17)},frames=66,bend=.45 if which=='oversized' else .25,stiff=14,mass=.18)
    P={'f':f,'b':b}
elif which=='longsleeve':
    body(54,True); st=.0125; f=panel(long_segs(.118,L=.70,cw=.268),st,1); b=panel(long_segs(.035,L=.70,cw=.268),st,2); P={'f':f,'b':b}
    S=[(('f',f[2][k]),('b',b[2][k])) for k in SE]; YY=lambda sg:(lambda P:np.c_[P[:,0],sg*(.062+(.15-.062)*(1-np.clip((np.abs(P[:,0])-.17)/.13,0,1))),P[:,1]+.012])
    r=sew(P,S,{'f':YY(-1),'b':YY(1)},frames=72,bend=.6,stiff=15,mass=.2,sew_force=4)
elif which in('tee','polo'):
    body(); st=.0115; f=panel(tee_segs(.120 if which=='tee' else .105),st,1); b=panel(tee_segs(.035),st,2)
    S=[(('f',f[2][k]),('b',b[2][k])) for k in SE]
    r=sew({'f':f,'b':b},S,{'f':Y(-.17),'b':Y(.17)},frames=66,bend=.25,stiff=14,mass=.16)
    P={'f':f,'b':b}
else:
    body(54,True,which=='hoodie'); st=.0125; f=panel(long_segs(.115),st,1); b=panel(long_segs(.035),st,2)
    P={'f':f,'b':b}; S=[(('f',f[2][k]),('b',b[2][k])) for k in SE]; YY=lambda sg:(lambda P:np.c_[P[:,0],sg*(.062+(.15-.062)*(1-np.clip((np.abs(P[:,0])-.17)/.13,0,1))),P[:,1]+.012]); pl={'f':YY(-1),'b':YY(1)}
    if which=='hoodie':
        # hood side panel in (depth y, height z); neck edge at the bottom, face opening at the front
        def seg(n_f,n_b):
            return {'nf':bez((-.125,-.055),(-.09,-.03),(-.04,.0),(0,.005),20),'nb':bez((0,.005),(.03,.008),(.06,.0),(.095,.0),20),
              'back':np.r_[bez((.095,0),(.150,.09),(.150,.225),(.06,.275),30),bez((.06,.275),(.0,.300),(-.08,.295),(-.140,.275),20)[1:]],'face':[(-.140,.275),(-.152,.12),(-.125,-.055)]}
        hr=panel(seg(0,0),st,3); hl=panel(seg(0,0),st,4)
        def fit(i,n): i=np.array(i); return [int(x) for x in i[np.round(np.linspace(0,len(i)-1,n)).astype(int)]]
        nf=f[2]['neck']; nb=b[2]['neck']; h=len(nf)//2; hb=len(nb)//2
        # neck runs from the left neck point to the right one
        for hh,F_,B_ in (('hr',nf[h:],nb[hb:]),('hl',nf[:h+1][::-1],nb[:hb+1][::-1])):
            p={'hr':hr,'hl':hl}[hh][2]
            S+=[((hh,fit(p['nf'],len(F_))),('f',list(F_))),((hh,fit(p['nb'][::-1],len(B_))),('b',list(B_)))]
        S+=[(('hr',hr[2]['back']),('hl',hl[2]['back']))]
        P.update(hr=hr,hl=hl)
        pl['hr']=lambda P:np.c_[np.full(len(P),.115),P[:,0],P[:,1]+.03]; pl['hl']=lambda P:np.c_[np.full(len(P),-.115),P[:,0],P[:,1]+.03]
    r=sew(P,S,pl,frames=72,bend=1.6 if which=='hoodie' else 1.2,stiff=16,mass=.28,sew_force=4)
X,F,uv,pid,E=r
np.savez(which+'.npz',X=X,F=F,uv=uv,pid=pid,E=np.array(E),**{f'{k}_{n}':np.array(v) for k,p in P.items() for n,v in p[2].items()},sizes=np.array([len(p[0]) for p in P.values()]),names=np.array(list(P)))

import os; sys.stdout.flush(); os._exit(0)
