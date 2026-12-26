# Usage: git clone --depth 1 https://github.com/madjin/vrm-samples /tmp/vrm-samples ; python3 build.py
# Sonny, from two public-domain (CC0) VRoid models: Vivi's body and face, HairSample_Female's pigtails and shoes. Repainted from Coco's drawing.
import json,struct,math,io,sys
import numpy as np, cv2
from PIL import Image
import os
HERE=os.path.dirname(os.path.abspath(__file__)); D=os.environ.get('VROID','/tmp/vrm-samples/vroid/beta')+'/'; TX=os.environ.get('SONNY_TX','/tmp/sonny-tx')+'/'
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class M:
    def __init__(s,n):
        b=open(D+n+'.vrm','rb').read(); k=struct.unpack('<I',b[12:16])[0]; s.j=json.loads(b[20:20+k]); s.b=b[28+k:]
        s.W={}; s.P={}
        def go(i,o,p):
            x=s.j['nodes'][i]; w=np.array(o)+x.get('translation',[0,0,0]); s.W[x['name']]=w; s.P[x['name']]=p; [go(c,w,x['name']) for c in x.get('children',[])]
        [go(r,[0,0,0],None) for r in s.j['scenes'][0]['nodes']]
        s.skin={x['mesh']:s.j['skins'][x['skin']]['joints'] for x in s.j['nodes'] if 'skin' in x}
    def a(s,i):
        A=s.j['accessors'][i]; n=NC[A['type']]; t=CT[A['componentType']]
        if 'bufferView' not in A: o=np.zeros((A['count'],n),t)
        else:
            v=s.j['bufferViews'][A['bufferView']]; o0=v.get('byteOffset',0)+A.get('byteOffset',0); st=v.get('byteStride'); sz=np.dtype(t).itemsize*n
            o=np.frombuffer(s.b,np.uint8,(st or sz)*(A['count']-1)+sz,o0); o=np.lib.stride_tricks.as_strided(o,(A['count'],sz),(st or sz,1)).copy().view(t).reshape(-1,n)
        return o
    def prims(s,mesh):
        for mi,m in enumerate(s.j['meshes']):
            if not m['name'].startswith(mesh): continue
            for p in m['primitives']:
                at=p['attributes']; jn=[s.j['nodes'][q]['name'] for q in s.skin[mi]]
                yield dict(mat=s.j['materials'][p['material']]['name'],i=s.a(p['indices']).ravel().astype(int),p=s.a(at['POSITION']).astype(float),n=s.a(at['NORMAL']).astype(float),u=s.a(at['TEXCOORD_0']).astype(float),jn=np.array(jn)[s.a(at['JOINTS_0'])],w=s.a(at['WEIGHTS_0']).astype(float),t=[s.a(t['POSITION']).astype(float) for t in p.get('targets',[])])
def compact(q,keep=None):
    f=q['i'].reshape(-1,3); f=f if keep is None else f[keep]; us,inv=np.unique(f,return_inverse=True); q=dict(q); q['i']=inv.ravel()
    for k in('p','n','u','jn','w'): q[k]=q[k][us]
    q['t']=[t[us] for t in q['t']]; return q
def join(L):
    o=dict(L[0]); n=0; I=[]
    for q in L: I.append(q['i']+n); n+=len(q['p'])
    o['i']=np.concatenate(I)
    for k in('p','n','u','jn','w'): o[k]=np.concatenate([q[k] for q in L])
    o['t']=[np.concatenate([q['t'][k] for q in L]) for k in range(len(L[0]['t']))]; return o
V,H=M('Vivi'),M('HairSample_Female'); parts={}
for nm,q in(('Vivi',V),('HairSample_Female',H)):   # unpack each model's paint layers
    os.makedirs(TX+nm,exist_ok=True)
    for i,im in enumerate(q.j['images']): v=q.j['bufferViews'][im['bufferView']]; o=v.get('byteOffset',0); Image.open(io.BytesIO(q.b[o:o+v['byteLength']])).save(f'{TX}{nm}/{i}.png')
for q in V.prims('Face'): parts.setdefault(q['mat'].split('_00_')[1] if '_00_' in q['mat'] else q['mat'],[]).append(compact(q))
F={k:join(v) for k,v in parts.items()}; print({k:len(v['p']) for k,v in F.items()})
names=[s.split('Fcl_')[-1] for s in next(m for m in V.j['meshes'] if m['primitives'][0].get('targets'))['extras']['targetNames']] if 'extras' in next(m for m in V.j['meshes'] if m['primitives'][0].get('targets')) else [s.split('Fcl_')[-1] for s in next(m for m in V.j['meshes'] if m['primitives'][0].get('targets'))['primitives'][0]['extras']['targetNames']]
for q in F.values(): q['jn']=np.full(q['jn'].shape,'J_Bip_C_Head',object); q['w'][:]=0; q['w'][:,0]=1
hq=F['Face']['p']-V.W['J_Bip_C_Head']; kz=np.clip((.092-np.abs(hq[:,0]))/.018,0,1)*(hq[:,2]>0); F['Face']['p'][:,2]-=hq[:,2]*kz*.45   # the back of her head stays under her hair
body=[];tops=None
for q in V.prims('Body'):
    if 'Body_00' in q['mat']: body.append(compact(q))
    elif 'Tops' in q['mat'] or 'Onepiece' in q['mat']:
        c=q['u'][q['i'].reshape(-1,3)].mean(1); tops=compact(q,~(((c[:,0]<.257)|(c[:,0]>.743))&(c[:,1]<.518)|(c[:,1]<.268)))
    elif 'Shoes' in q['mat']: shoes=compact(q)
body=join(body)
# hair: moved from her old head to the smaller one; pigtails lengthened; ears left out
h0,h1=H.W['J_Bip_C_Head'],V.W['J_Bip_C_Head']; S=.965; hair=[]
for q in H.prims('Hair'):
    if q['mat'].endswith('HAIR_02'): continue
    q=compact(q); hair.append(q)
hair=join(hair); hp=(hair['p']-h0)*S
TIE=np.array([.098,.155,.02]); LONG=1.75
ax=np.abs(hair['p'][:,0]-0); 
f=hair['i'].reshape(-1,3)
# connected strands: a strand is pigtail if most of it is outside the head
import scipy.sparse as sp; from scipy.sparse.csgraph import connected_components as cc
n=len(hp); g=sp.coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(n,n)); _,lab=cc(g,False); tail=np.zeros(n,bool)
for l in np.unique(lab):
    m=lab==l; x=hp[m]
    if np.abs(x[:,0]).mean()>.112 and np.ptp(x[:,1])>.1: tail|=m
ears=np.zeros(n,bool)
for l in np.unique(lab):
    m=lab==l; x=hp[m]; c=x.mean(0)
    if '-v' in sys.argv: print('piece',m.sum(),c.round(3),x.min(0).round(3),x.max(0).round(3),'TAIL' if tail[m].any() else '')
    if x[:,1].max()>.23: ears|=m
print('ears',ears.sum()); EAR=ears
print('face pos',F['Face']['p'].min(0),F['Face']['p'].max(0),set(F['Face']['jn'][F['Face']['w']>0]),set(F['EyeIris']['jn'][F['EyeIris']['w']>0]))
print('tail verts',tail.sum(),'of',n,'x',hp[tail].min(0),hp[tail].max(0)); 
# pigtails re-laid along the line in Coco's drawing: tied at eye level, waving out, thinning to wispy ends
top=hp[tail][:,1].max(); d=np.clip(top-hp[:,1],0,None)*tail; t=np.clip(d/d.max(),0,1); sd=np.sign(hp[:,0])
TT=np.linspace(0,1,8); CX=np.array([.110,.128,.140,.158,.192,.214,.200,.176]); CY=np.array([.086,.030,-.022,-.078,-.146,-.216,-.288,-.366]); CZ=np.array([.018,.026,.032,.034,.028,.018,.014,.022]); WD=np.array([.62,1.0,.98,.92,.90,.82,.60,.28])
from scipy.interpolate import CubicSpline
cxs,cys,czs,wds=[CubicSpline(TT,c) for c in(CX,CY,CZ,WD)]
rng=np.random.RandomState(7); new=hp.copy()
for q in(-1,1):
    side=tail&(sd==q); bins=np.linspace(0,1,15); mid=(bins[1:]+bins[:-1])/2; cen=np.array([[hp[side&(np.abs(t-m)<.07)][:,k].mean() for k in(0,2)] for m in mid])
    for l in np.unique(lab[side]):
        m=(lab==l)&side; tm=t[m]; off=np.c_[hp[m,0]-np.interp(tm,mid,cen[:,0]),hp[m,2]-np.interp(tm,mid,cen[:,1])]
        ln=rng.uniform(.80,1.06); ph=rng.uniform(-1,1); am=rng.uniform(.004,.013); fan=rng.uniform(-1,1,2)*[.026,.016]; T_=np.clip(tm*ln,0,1.08); w_=wds(np.minimum(T_,1))
        new[m,0]=q*cxs(np.minimum(T_,1))+off[:,0]*w_+am*np.sin(tm*6.5+ph*1.6)*tm+fan[0]*tm**2.2
        new[m,1]=cys(np.minimum(T_,1))-np.clip(T_-1,0,1)*.2
        cu=np.clip((tm-.70)/.30,0,1); fl_=(1 if fan[0]>-.008 else -1); new[m,0]+=q*fl_*cu**2*rng.uniform(.020,.050); new[m,1]+=cu**2.6*rng.uniform(.010,.045)
        new[m,2]=czs(np.minimum(T_,1))+off[:,1]*w_+am*np.cos(tm*5.5+ph*2)*tm+fan[1]*tm**2
hp=new
# the hair that was combed up to the old, higher tie now runs down to the new one
sm=lambda x,a,b:(lambda v:v*v*(3-2*v))(np.clip((x-a)/(b-a),0,1))
c_=~tail; k_=c_*sm(np.abs(hp[:,0]),.066,.108)*sm(hp[:,2],-.02,.03)*sm(hp[:,1],.07,.15); hp[:,1]-=k_*.062; hp[:,0]*=1-.10*k_; hp[:,2]-=k_*.006
bk=c_&(hp[:,2]>.02); hp[bk,2]-=(hp[bk,2]-.02)*.15   # less of a bun at the back
hair['p']=hp+h1
jn=np.full((n,4),'J_Bip_C_Head',object); w=np.zeros((n,4)); w[:,0]=1
for i in np.where(tail)[0]:
    s='L' if hp[i,0]<0 else 'R'; x=t[i]*3; a=int(min(x,2)); fr=min(x-a,1); jn[i,0]=f'Tail{s}{a}' ; jn[i,1]=f'Tail{s}{min(a+1,2)}'; w[i,0]=1-fr; w[i,1]=fr
hair['jn']=jn; hair['w']=w; TAILF=tail[f].all(1); pig=compact(hair,TAILF); hair=compact(hair,~EAR[f].any(1)&~TAILF)
tx={}
for s,q in(('L',-1),('R',1)):
    m=tail&(hp[:,0]*q>0)
    for a in range(3): mm=m&(np.abs(t-a/3)<.06); tx[f'Tail{s}{a}']=hp[mm].mean(0)+h1
print({k:v.round(3) for k,v in tx.items()})
# bows, puffy, tied where the pigtails start
def surf(fn,nu,nv,uv0=(.0,.0),uv1=(1,1)):
    U,Vv=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij'); P=np.array(fn(U.ravel(),Vv.ravel())).T; I=[]
    for a in range(nu-1):
        for b in range(nv-1): c=a*nv+b; I+=[c,c+nv,c+1,c+1,c+nv,c+nv+1]
    return P,np.array(I),np.c_[U.ravel(),Vv.ravel()]
def bow(sz):
    Q=[];
    for sg in(-1,1):
        def loop(u,v,sg=sg):
            a=v*2*math.pi; r=np.sin(np.clip(u,0,1)*math.pi*.62+.12); hh=(.10+.62*r**1.3)*(1-.35*np.clip(u-.8,0,1)/.2); th=(.10+.26*np.sin(u*math.pi*.9)); e=np.clip((u-.86)/.14,0,1); q=1-e**2.2
            return sg*(.05+1.02*u+.05*np.cos(a)*r),(hh*np.sin(a))*q+.16*u*u,(th*np.cos(a)*(1+.18*np.cos(3*a)))*q
        Q.append(surf(loop,14,18))
        def tl(u,v,sg=sg):
            wd=.13+.30*u; z=.10*np.sin(u*4)+.03; notch=.16*(1-abs(2*v-1))*(u>.99)
            return sg*(.10+.50*u)+(v-.5)*wd*1.5,-.12-1.25*u+notch+sg*(v-.5)*wd*.5,z+.10-.1*(2*v-1)**2
        P,I,Uu=surf(tl,10,5); Q.append((P,I,Uu)); Q.append((P-[0,0,.03],I[::-1],Uu))
    def kn(u,v): a=u*2*math.pi;b=v*math.pi; return .17*np.sin(b)*np.cos(a),.21*np.cos(b),.03+.21*np.sin(b)*np.sin(a)
    Q.append(surf(kn,14,9)); P=[];I=[];Uv=[];c=0
    for p,i,u in Q: P.append(p);I.append(i+c);Uv.append(u);c+=len(p)
    return np.concatenate(P)*sz,np.concatenate(I),np.concatenate(Uv)
def norms(P,I):
    f=I.reshape(-1,3); fn=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]); N=np.zeros_like(P); [np.add.at(N,f[:,k],fn) for k in range(3)]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
B=[]
for s,q in(('L',-1),('R',1)):
    P,I,U=bow(.086); a=q*.62; # face front, turned out a little (VRoid faces -z)
    P=P*[1,1,-1]; I=I.reshape(-1,3)[:,::-1].ravel(); c,sn=math.cos(a),math.sin(a); R=np.array([[c,0,sn],[0,1,0],[-sn,0,c]]); r=q*-.12; Z=np.array([[math.cos(r),-math.sin(r),0],[math.sin(r),math.cos(r),0],[0,0,1]])
    P=P@Z.T@R.T; at=h1+np.array([q*.128,.092,-.030]); P=P+at; N=norms(P,I); 
    B.append(dict(i=I,p=P,n=N,u=U,jn=np.full((len(P),4),'J_Bip_C_Head',object),w=np.tile([1.,0,0,0],(len(P),1)),t=[],mat='bow'))
bows=join(B)
# the little flyaway hair on top
def fly(pts,w):
    c=CubicSpline(np.linspace(0,1,len(pts)),np.array(pts)); P=[];I=[];U=[]; N_=16
    for i in range(N_):
        x=i/(N_-1); g=c(x,1); g/=np.linalg.norm(g); a_=np.cross(g,[0,0,1.]); a_/=np.linalg.norm(a_)+1e-9; b_=np.cross(g,a_); rr=w*(1-x**2.2)+.0002
        for k_ in range(6): an=k_/5*2*math.pi; P.append(c(x)+(a_*math.cos(an)+b_*.5*math.sin(an))*rr); U.append([.3+.05*k_/5,.35+.3*x])
    for i in range(N_-1):
        for k_ in range(5): z=i*6+k_; I+=[z,z+6,z+1,z+1,z+6,z+7]
    P=np.array(P)+h1; I=np.array(I); return dict(i=I,p=P,n=norms(P,I),u=np.array(U),jn=np.full((len(P),4),'J_Bip_C_Head',object),w=np.tile([1.,0,0,0],(len(P),1)),t=[],mat='hair')
hair=join([hair,fly([[-.004,.203,-.03],[.004,.216,-.036],[.026,.226,-.042],[.050,.221,-.048],[.062,.207,-.052]],.0030),fly([[.0,.204,-.02],[-.008,.213,-.026],[-.022,.215,-.032],[-.032,.208,-.036]],.0020)])
HS=1.24; piv=V.W['J_Bip_C_Head']+np.array([0,-.004,0])
def big(p): return (p-piv)*HS+piv
for q in list(F.values()): q['p']=big(q['p']); q['t']=[t*HS for t in q['t']]
hair['p']=big(hair['p']); pig['p']=big(pig['p']); bows['p']=big(bows['p']); tx={k:big(v) for k,v in tx.items()}
bq=body['p']-V.W['J_Bip_C_Head']; kq=np.clip(bq[:,1]/.03,0,1)*(bq[:,2]>0); body['p'][:,2]-=bq[:,2]*kq*.45; hz=(body['p'][:,1]>piv[1]+.012); body['p'][hz]=big(body['p'][hz])
# ---------- paint ----------
def rgba(p): return np.array(Image.open(p).convert('RGBA')).astype(np.float32)
def ramp(l,stops):
    xs=[s[0] for s in stops]; return np.stack([np.interp(l,xs,[s[1][c] for s in stops]) for c in range(3)],-1)
hexc=lambda h:[int(h[i:i+2],16) for i in(1,3,5)]
hr=rgba(TX+'HairSample_Female/23.png'); l=hr[...,:3].mean(-1); l=(l-l.min())/np.ptp(l); T_hair=ramp(np.clip(l,0,1),[(0,hexc('#38241d')),(.45,hexc('#57382b')),(.75,hexc('#75503c')),(1,hexc('#a87a58'))])
dr=rgba(TX+'HairSample_Female/17.png')[...,:3]; l=dr@[.3,.59,.11]; T_dress=ramp(l,[(90,hexc('#5f97b4')),(170,hexc('#74abc3')),(215,hexc('#92c6d6')),(240,hexc('#a9d6e0')),(255,hexc('#b9e0e6'))]); T_dress=cv2.bilateralFilter(T_dress.astype(np.uint8),9,40,9).astype(np.float32)
# the smiling sun, cut from Coco's drawing
bd=np.array(Image.open(HERE+'/body-art.webp').convert('RGBA')).astype(np.float32); sun=bd[590:812,312:534]; yy,xx=np.mgrid[:222,:222]; m=((sun[...,0]-sun[...,2])>28).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5))); nn,la,st,_=cv2.connectedComponentsWithStats(m); m=(la==1+np.argmax(st[1:,4])).astype(np.uint8); fl=np.zeros((224,224),np.uint8); mm=m.copy(); cv2.floodFill(mm,fl,(0,0),1); m=(m|(1-mm)).astype(np.float32); m=cv2.GaussianBlur(m,(3,3),0)
SC=300; s2=cv2.resize(sun[...,:3],(SC,SC),interpolation=cv2.INTER_CUBIC); SW,SH=246,306; s2=cv2.resize(sun[...,:3],(SW,SH),interpolation=cv2.INTER_CUBIC); m2=cv2.resize(m,(SW,SH))[...,None]; cx,cy=1024,792; y0,x0=cy-SH//2,cx-SW//2; T_dress[y0:y0+SH,x0:x0+SW]=T_dress[y0:y0+SH,x0:x0+SW]*(1-m2)+np.clip(s2*1.04,0,255)*m2
# round neckline and armholes trim
A_dress=np.full((2048,2048),255,np.float32); neck=np.zeros((2048,2048),np.uint8)
cv2.ellipse(neck,(1024,540),(108,95),0,0,360,255,-1); neck[:570,560:1490]=np.maximum(neck[:570,560:1490],0)
neck[:538,526:1522]=1; neck[:572,526:700]=1; neck[:572,1350:1522]=1; A_dress[neck>0]=0; edge=cv2.dilate(neck,np.ones((13,13)))-neck; T_dress[edge>0]=hexc('#6fa6bd')
for c in(560,1488): cv2.ellipse(neck,(c,530),(70,34),0,0,360,255,-1)
T_dress=np.dstack([T_dress,A_dress])
sk=rgba(TX+'HairSample_Female/15.png')[...,:3]; k=np.array(hexc('#f9e0cc'),np.float32)/np.array([245,205,182],np.float32); T_skin=np.clip(sk*k,0,255); base=np.array(hexc('#f8dcc8'),np.float32); T_skin=T_skin*.35+base*.65
suit=np.zeros((2048,2048),np.uint8); bf=body['i'].reshape(-1,3); bc=body['p'][bf].mean(1); tm=(np.abs(bc[:,0])<.125)&(bc[:,1]>.60)&(bc[:,1]<1.03)|(np.abs(bc[:,0])<.075)&(bc[:,1]>.6)&(bc[:,1]<1.045)
for q in body['u'][bf[tm]]: cv2.fillConvexPoly(suit,(q%1.0001*2048).astype(np.int32),1); cv2.polylines(suit,[(q%1.0001*2048).astype(np.int32)],True,1,5)
T_skin[suit>0]=hexc('#7fb4c8')
fc=rgba(TX+'Vivi/11.png')[...,:3]; T_face=np.clip(fc*np.array(hexc('#fbe3d1'),np.float32)/np.array([247,219,200],np.float32),0,255); lum=np.linalg.norm(T_face-base,axis=-1,keepdims=True); T_face=T_face*.72+base*.28
def iris():
    o=np.zeros((512,1024,4),np.float32); Y,X=np.mgrid[:512,:1024].astype(np.float32)
    for cx in(258,766):
        dx,dy=(X-cx)/114,(Y-261)/129; r=np.hypot(dx,dy); v=(dy+1)/2; c=ramp(v,[(0,hexc('#3b3029')),(.22,hexc('#54442f')),(.40,hexc('#a8821f')),(.55,hexc('#e3b827')),(.8,hexc('#fbe65a')),(1,hexc('#fff3a0'))]); rim=np.clip((r-.86)/.1,0,1)[...,None]; c=c*(1-rim)+np.array(hexc('#4d3a1e'))*rim
        p=np.clip((1-np.hypot(dx/.34,(dy+.02)/.42))*7,0,1)[...,None]; c=c*(1-p)+np.array(hexc('#5a3d12'))*p; p2=np.clip((1-np.hypot(dx/.2,(dy+.06)/.28))*6,0,1)[...,None]; c=c*(1-p2)+np.array(hexc('#2e1e0c'))*p2
        a=np.clip((1.0-r)*40,0,1); o[...,:3]=np.where(a[...,None]>0,c,o[...,:3]); o[...,3]=np.maximum(o[...,3],a*255)
    return o
T_iris=iris()
def hl():
    o=np.zeros((512,1024,4),np.uint8); o[...,:3]=255
    for cx in(258,766): cv2.ellipse(o,(cx-38,205),(30,34),0,0,360,(255,255,255,255),-1,cv2.LINE_AA); cv2.circle(o,(cx+46,318),13,(255,250,220,255),-1,cv2.LINE_AA)
    return o
def tint(p,c): a=rgba(p); g=a[...,:3].mean(-1,keepdims=True)/255; a[...,:3]=np.array(hexc(c))*(.75+.5*g*0); return a
sh=rgba(TX+'HairSample_Female/18.png')[...,:3]; l=sh@[.3,.59,.11]; T_shoe=ramp(l,[(80,hexc('#aebccd')),(170,hexc('#dbe3ec')),(225,hexc('#f6f8fb')),(255,hexc('#ffffff'))])
lace=T_shoe.astype(np.uint8).copy()
for i,y in enumerate((246,272,298)): cv2.line(lace,(212,y),(300,y+10),(176,188,204),11,cv2.LINE_AA); cv2.line(lace,(212,y),(300,y+10),(255,255,255),7,cv2.LINE_AA); cv2.line(lace,(300,y),(212,y+10),(176,188,204),11,cv2.LINE_AA); cv2.line(lace,(300,y),(212,y+10),(255,255,255),7,cv2.LINE_AA)
cv2.line(lace,(0,478),(512,478),(242,198,78),5); T_shoe=lace
def paint_y(q,N):   # height of the model at every pixel of its paint layer
    Yy=np.full((N,N),np.nan,np.float32)
    for t_ in q['i'].reshape(-1,3):
        uv=q['u'][t_]%1.0001*N; y_=q['p'][t_,1]; lo=np.maximum(np.floor(uv.min(0)-2),0).astype(int); hi=np.minimum(np.ceil(uv.max(0)+2),N-1).astype(int); gx,gy=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); (x0,y0),(x1,y1),(x2,y2)=uv; dn=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
        if abs(dn)<1e-9: continue
        a_=((y1-y2)*(gx-x2)+(x2-x1)*(gy-y2))/dn; b_=((y2-y0)*(gx-x2)+(x0-x2)*(gy-y2))/dn; c2=1-a_-b_; e_=3/max(np.sqrt(abs(dn)),1); ok=(a_>-e_)&(b_>-e_)&(c2>-e_); v=a_*y_[0]+b_*y_[1]+c2*y_[2]; sub=Yy[lo[1]:hi[1]+1,lo[0]:hi[0]+1]; sub[ok]=v[ok]
    return Yy
T_shoe=cv2.resize(T_shoe,(1024,1024),interpolation=cv2.INTER_CUBIC).astype(np.float32); Ys=np.nan_to_num(paint_y(shoes,1024),nan=0); print('shoe top',Ys.max())
CUT=.092; k3=np.clip((Ys-CUT)/.0012,0,1)[...,None]; rib=(.5+.5*np.sin(Ys*1500))[...,None]; T_shoe=T_shoe*(1-k3)+(np.array([222,232,243.])*(1-rib)+np.array([240,245,251.])*rib)*k3
ln=np.clip(1-np.abs(Ys-CUT)/.0022,0,1)[...,None]; T_shoe=T_shoe*(1-ln)+np.array([150,164,184.])*ln
bw=np.zeros((256,256,3),np.float32); Y,X=np.mgrid[:256,:256]/255.; bw[:]=ramp(np.clip(.35+.65*Y,0,1),[(0,hexc('#c98f22')),(.4,hexc('#e9b635')),(1,hexc('#ffdc62'))])
ew=rgba(TX+'Vivi/4.png'); ew[...,:3]=ew[...,:3]*.45+255*.55*np.array([1,.985,.97])
tex=dict(skin=T_skin,dress=T_dress,shoe=T_shoe,hair=T_hair,face=T_face,tail=T_hair*np.array([.74,.70,.72]),iris=T_iris,hl=hl(),white=ew,mouth=rgba(TX+'Vivi/0.png'),line=tint(TX+'HairSample_Female/5.png','#3a2620'),lash=tint(TX+'HairSample_Female/7.png','#3a2620'),brow=tint(TX+'HairSample_Female/8.png','#4a3026'),bow=bw)
# flatter soles, like tennis shoes
low=lambda y: np.where(y<.056,y*.42,y-.056*.58)
for q in [body,tops,shoes,hair,pig,bows]+list(F.values()): q['p'][:,1]=low(q['p'][:,1])
for W_ in (V.W,tx):
    for k_ in W_: W_[k_]=np.array([W_[k_][0],float(low(W_[k_][1])),W_[k_][2]])
# ---------- put it together, turned to face +z ----------
REN={'J_Bip_C_Hips':'Pelvis','J_Bip_C_Spine':'Spine','J_Bip_C_Chest':'Spine1','J_Bip_C_UpperChest':'Chest','J_Bip_C_Neck':'Neck','J_Bip_C_Head':'Head'}
for a,b in(('L','R'),('R','L')):   # VRoid's J_Bip_L sits at -x facing -z; after turning round it is at +x, which is KT's L
    b=a; REN.update({f'J_Bip_{a}_Shoulder':'Clav'+b,f'J_Bip_{a}_UpperArm':'Shoulder'+b,f'J_Bip_{a}_LowerArm':'Elbow'+b,f'J_Bip_{a}_Hand':'Wrist'+b,f'J_Bip_{a}_UpperLeg':'Hip'+b,f'J_Bip_{a}_LowerLeg':'Knee'+b,f'J_Bip_{a}_Foot':'Ankle'+b,f'J_Bip_{a}_ToeBase':'Toe'+b})
W=dict(V.W); W.update(tx); Pn=dict(V.P)
for s in'LR':
    for a in range(3): Pn[f'Tail{s}{a}']=f'Tail{s}{a-1}' if a else 'J_Bip_C_Head'
used=set()
order=[('Body',body,'skin'),('Dress',tops,'dress'),('Shoes',shoes,'shoe'),('Hair',hair,'hair'),('Pigtails',pig,'tail'),('Bows',bows,'bow')]
fm={'Face':'face','EyeWhite':'white','FaceMouth':'mouth','FaceEyeline':'line','FaceEyelash':'lash','FaceBrow':'brow','EyeIris':'iris','EyeHighlight':'hl'}
for _,q,_ in order: used|=set(q['jn'][q['w']>0].ravel())
def anc(n):
    while n: 
        yield n; n=Pn.get(n)
keep=[]
for n in sorted(used)+['J_Bip_C_Head']:
    for a in anc(n):
        if a not in keep and a.startswith(('J_','Tail')): keep.append(a)
keep.sort(key=lambda n:len(list(anc(n)))); ix={n:i for i,n in enumerate(keep)}; print('bones',len(keep))
G={'asset':{'version':'2.0','generator':'sonny build','extras':{'source':'VRoid Project CC0 sample models (Vivi, HairSample_Female), repainted from Coco\'s drawing of Sonny'}},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[],'meshes':[],'materials':[],'textures':[],'images':[],'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'accessors':[],'bufferViews':[],'skins':[],'extensionsUsed':['EXT_texture_webp'],'extensionsRequired':['EXT_texture_webp']}; buf=bytearray()
def bv(b,tg=None):
    while len(buf)%4: buf.append(0)
    v={'buffer':0,'byteOffset':len(buf),'byteLength':len(b)}; 
    if tg: v['target']=tg
    buf.extend(b); G['bufferViews'].append(v); return len(G['bufferViews'])-1
def ac(a,ty,tg=None,mm=False):
    a=np.ascontiguousarray(a); c={np.dtype(np.float32):5126,np.dtype(np.uint16):5123,np.dtype(np.uint8):5121}[a.dtype]; A={'bufferView':bv(a.tobytes(),tg),'componentType':c,'count':len(a),'type':ty}
    if mm: A['min']=a.min(0).tolist();A['max']=a.max(0).tolist()
    G['accessors'].append(A); return len(G['accessors'])-1
def sparse(a):
    nz=np.where(np.abs(a).max(1)>1e-6)[0]; A={'componentType':5126,'count':len(a),'type':'VEC3','min':a.min(0).tolist(),'max':a.max(0).tolist()}
    if len(nz): A['sparse']={'count':len(nz),'indices':{'bufferView':bv(nz.astype(np.uint16).tobytes()),'componentType':5123},'values':{'bufferView':bv(a[nz].astype(np.float32).tobytes())}}
    G['accessors'].append(A); return len(G['accessors'])-1
F3=lambda a:(a*[-1,1,-1]).astype(np.float32)
size=dict(skin=1024,dress=2048,shoe=1024,hair=512,tail=512,face=1024,iris=512,hl=256,white=256,mouth=256,line=1024,lash=1024,brow=512,bow=128)
for k,t in tex.items():
    im=Image.fromarray(np.clip(t,0,255).astype(np.uint8)); z=size[k]; im=im.resize((z,max(1,int(z*im.height/im.width))),Image.LANCZOS); o=io.BytesIO(); im.save(o,'WEBP',quality=90); G['images'].append({'name':k,'mimeType':'image/webp','bufferView':bv(o.getvalue())}); i=len(G['images'])-1
    G['textures'].append({'sampler':0,'extensions':{'EXT_texture_webp':{'source':i}}}); m={'name':'Sonny_'+k,'doubleSided':k in('dress','hair','tail','bow','lash','line'),'pbrMetallicRoughness':{'baseColorTexture':{'index':i},'metallicFactor':0,'roughnessFactor':1}}
    if k=='dress': m.update(alphaMode='MASK',alphaCutoff=.5)
    elif k in('iris','hl','line','lash','brow'): m.update(alphaMode='BLEND')
    G['materials'].append(m)
ti={k:i for i,k in enumerate(tex)}
FS={'blink':['EYE_Close'],'blinkLeft':['EYE_Close_L'],'blinkRight':['EYE_Close_R'],'joy':['EYE_Joy'],'wide':['EYE_Surprised'],'smile':['MTH_Fun'],'grin':['MTH_Joy'],'sad':['MTH_Sorrow'],'aa':['MTH_A'],'ih':['MTH_I'],'ou':['MTH_U'],'ee':['MTH_E'],'oh':['MTH_O'],'browUp':['BRW_Surprised'],'browSad':['BRW_Sorrow'],'browHappy':['BRW_Joy'],'browAngry':['BRW_Angry']}
def prim(q,mt,tg=False):
    wj=np.zeros((len(q['p']),4),np.uint8); ww=q['w'].copy()
    for n in set(q['jn'].ravel()): wj[q['jn']==n]=ix.get(n,0)
    ww/=np.maximum(ww.sum(1,keepdims=True),1e-9); wj[ww==0]=0
    P={'attributes':{'POSITION':ac(F3(q['p']),'VEC3',34962,True),'NORMAL':ac(F3(q['n']),'VEC3',34962),'TEXCOORD_0':ac(q['u'].astype(np.float32),'VEC2',34962),'JOINTS_0':ac(wj,'VEC4',34962),'WEIGHTS_0':ac(ww.astype(np.float32),'VEC4',34962)},'indices':ac(q['i'].astype(np.uint16),'SCALAR',34963),'material':ti[mt]}
    if tg: P['targets']=[{'POSITION':sparse(F3(sum(q['t'][names.index(z)] for z in v)))} for v in FS.values()]
    return P
nodes=G['nodes']; nodes.append({'name':'Sonny','children':[]})
J0=1
for n in keep:
    w=F3(W[n]); p=Pn.get(n); pw=F3(W[p]) if p in ix else np.zeros(3); nodes.append({'name':REN.get(n,n),'translation':(w-pw).astype(float).round(6).tolist()}); i=len(nodes)-1; (nodes[ix[p]+J0] if p in ix else nodes[0]).setdefault('children',[]).append(i)
ibm=np.tile(np.eye(4,dtype=np.float32).T,(len(keep),1,1)); 
for i,n in enumerate(keep): ibm[i,3,:3]=-F3(W[n])
G['skins'].append({'joints':[i+J0 for i in range(len(keep))],'inverseBindMatrices':ac(ibm.reshape(-1,16),'MAT4'),'skeleton':J0})
def mesh(nm,pr,ex=None):
    m={'name':nm,'primitives':pr}; 
    if ex: m['extras']={'targetNames':ex}; m['weights']=[0]*len(ex)
    G['meshes'].append(m); nodes.append({'name':nm,'mesh':len(G['meshes'])-1,'skin':0}); nodes[0]['children'].append(len(nodes)-1)
for nm,q,t in order: mesh(nm,[prim(q,t)])
mesh('Face',[prim(F[a],b,True) for a,b in fm.items() ],list(FS))
G['buffers']=[{'byteLength':len(buf)}]; js=json.dumps(G,separators=(',',':')).encode(); js+=b' '*(-len(js)%4); buf+=b'\0'*(-len(buf)%4)
out=HERE+'/../../models/sonny.glb'; open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf); print('KB',(28+len(js)+len(buf))//1024,'tris',sum(len(q['i'])//3 for _,q,_ in order)+sum(len(q['i'])//3 for q in F.values()))
