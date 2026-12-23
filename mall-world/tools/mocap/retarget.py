"""Retarget CMU motion capture (BVH, Bruce Hahne's conversion; free for any use, mocap.cs.cmu.edu) onto a glTF skeleton.
Loops are found by matching poses, straightened to walk along +z, and closed with a short cross-blend. Writes JSON for bake.mjs."""
import numpy as np, json, sys, re
def qm(a,b):
    a,b=np.asarray(a),np.asarray(b); x1,y1,z1,w1=np.moveaxis(a,-1,0); x2,y2,z2,w2=np.moveaxis(b,-1,0)
    return np.stack([w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2],-1)
qc=lambda q:q*np.array([-1,-1,-1,1.])
def rot(q,v): v=np.asarray(v,float); p=np.concatenate([v,np.zeros(v.shape[:-1]+(1,))],-1); return qm(qm(q,p),qc(q))[...,:3]
def axq(ax,deg): r=np.radians(deg)/2; o=np.zeros(np.shape(deg)+(4,)); o[...,ax]=np.sin(r); o[...,3]=np.cos(r); return o
def between(a,b): a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); q=np.append(np.cross(a,b),1+a@b); return q/np.linalg.norm(q)
def slerp(a,b,t): b=np.where((a*b).sum(-1,keepdims=True)<0,-b,b); q=a*(1-t)+b*t; return q/np.linalg.norm(q,axis=-1,keepdims=True)
def bvh(path):
    L=open(path,encoding='latin1').read().replace('\r','').split('\n'); J=[];st=[];i=0
    while not L[i].strip().startswith('MOTION'):
        t=L[i].split(); i+=1
        if not t: continue
        if t[0] in('ROOT','JOINT'): J.append(dict(n=t[1],p=st[-1] if st else -1,ch=[])); cur=len(J)-1
        elif t[0]=='End': cur=None
        elif t[0]=='{': st.append(cur)
        elif t[0]=='}': st.pop()
        elif t[0]=='OFFSET' and st[-1] is not None: J[st[-1]]['o']=np.array(t[1:],float)
        elif t[0]=='CHANNELS': J[st[-1]]['ch']=t[2:]
    D=np.array([x.split() for x in L[i+3:] if x.strip()],float); G={};P={};c=0
    for k,j in enumerate(J):
        q=np.tile([0,0,0,1.],(len(D),1)); pos=np.tile(j['o'],(len(D),1))
        for ch in j['ch']:
            v=D[:,c]; c+=1; a='XYZ'.index(ch[0])
            if 'position' in ch: pos[:,a]=v if j['p']<0 else pos[:,a]+v*0
            else: q=qm(q,axq(a,v))
        if j['p']<0: G[j['n']],P[j['n']]=q,pos
        else: pn=J[j['p']]['n']; G[j['n']]=qm(G[pn],q); P[j['n']]=P[pn]+rot(G[pn],pos)
    return G,P
# target bone -> (source joint for rotation, source joint pair for its rest direction, target child for its rest direction)
MAP={'pelvis':('Hips',None),'chest':('Spine1',None),'head':('Head',None)}
for s,S in(('L','Left'),('R','Right')): MAP.update({'shoulder'+s:(S+'Arm',(S+'Arm',S+'ForeArm')),'elbow'+s:(S+'ForeArm',(S+'ForeArm',S+'Hand')),'wrist'+s:(S+'Hand',(S+'ForeArm',S+'Hand')),'hip'+s:(S+'UpLeg',(S+'UpLeg',S+'Leg')),'knee'+s:(S+'Leg',(S+'Leg',S+'Foot')),'ankle'+s:(S+'Foot',None),'clav'+s:(S+'Shoulder',None),'toe'+s:(S+'ToeBase',None)})
MAP.update({'lower':('LowerBack',None),'spine':('Spine',None),'spine2':('Spine1',None),'neck':('Neck1',None)})
def pose(G,P,rig,f):
    """World rotations of the target bones at source frames f, and the hip path in leg lengths."""
    W={}
    for b,r in rig.items():
        src,d=MAP[r['role']]; g=qm(G[src][f],qc(G[src][0]))
        rest=np.array(r['q'],float)
        if d and r.get('dir') is not None: rest=qm(between(np.array(r['dir'],float),P[d[1]][0]-P[d[0]][0]),rest)
        W[b]=qm(g,np.tile(rest,(len(f),1)))
    leg=np.linalg.norm(P['LeftUpLeg'][0]-P['LeftLeg'][0])+np.linalg.norm(P['LeftLeg'][0]-P['LeftFoot'][0])
    return W,P['Hips'][f]/leg,leg
def clip(path,rig,mode,start=None,end=None,secs=None,fps=30,period=(.7,1.6),center=0,still=0,stay=0,arms=1,swing=None):
    G,P=bvh(path); n=len(P['Hips']); step=4 if fps==30 else 2; F=np.arange(1+20 if start is None else start,(n-10) if end is None else end,1)
    hips=P['Hips']; 
    if mode=='cycle':
        rel=np.concatenate([rot(qc(yawq(G['Hips'][F])),P[j][F]-hips[F]) for j in('LeftFoot','RightFoot','LeftHand','RightHand','LeftLeg','RightLeg','Head')],-1); leg=np.linalg.norm(P['LeftUpLeg'][0]-P['LeftLeg'][0])*2
        best=(9e9,0,0)
        for a in range(0,len(F)-int(period[0]*120),3):
            for L in range(int(period[0]*120),min(int(period[1]*120),len(F)-a-6),2):
                b=a+L; e=np.abs(rel[a]-rel[b]).mean()+np.abs((rel[a+4]-rel[a])-(rel[b+4]-rel[b])).mean()*3
                h=hips[F[b]]-hips[F[a]]; mid=hips[F[a+L//2]]-hips[F[a]]; bend=abs(h[0]*mid[2]-h[2]*mid[0])/(np.linalg.norm(h[[0,2]])+1e-6); e+=bend*.15
                if np.linalg.norm(h[[0,2]])<leg*.5: continue
                if e<best[0]: best=(e,F[a],F[b])
        e,a,b=best; f=np.linspace(a,b,int(round((b-a)/step))+1).round().astype(int); print(path.split('/')[-1],'loop',a,b,round((b-a)/120,2),'s err',round(e/leg,3))
    elif mode=='loop' and start is None:
        n_=int(secs*120); y=np.unwrap(2*np.arctan2(*[yawq(G['Hips'])[:,i] for i in(1,3)])); foot=P['LeftFoot']+P['RightFoot']; best=(9e9,0)
        for a in range(120,n-n_-60,30):
            w=slice(a,a+n_); e=np.ptp(y[w])*1.2+np.ptp(foot[w],0).sum()/20+abs(np.ptp(rot(G['Head'][w],np.tile([0,0,1.],(n_,1)))[:,0]))*.15
            if e<best[0]: best=(e,a)
        a=best[1]; b=a+n_; f=np.arange(a,b+1,step); print(path.split('/')[-1],'calm window',a,round(best[0],3))
    else: a=F[0]; b=F[-1] if secs is None else min(F[-1],a+int(secs*120)); f=np.arange(a,b+1,step)
    W,H,leg=pose(G,P,rig,f)
    if mode=='cycle': d=H[-1]-H[0]; yaw=np.arctan2(d[0],d[2])
    else: v=rot(G['Hips'][f],np.tile([0,0,1.],(len(f),1))).mean(0); yaw=np.arctan2(v[0],v[2]); d=np.zeros(3)
    un=np.array([0,np.sin(-yaw/2),0,np.cos(-yaw/2)]); W={k:qm(np.tile(un,(len(f),1)),q) for k,q in W.items()}; H=rot(np.tile(un,(len(f),1)),H-H[0]+[0,H[0][1],0]); d=rot(un,d); m=len(f)
    if mode=='cycle':
        k=np.linspace(0,1,m)[:,None]; H=H-k*np.array([d[0],0,d[2]]); drift=H[-1]-H[0]; H=H-k*drift   # in place, and the ends meet
        for b_,q in W.items():   # spread what is left of the mismatch over the loop
            e=qm(q[0],qc(q[-1])); e=e if e[3]>0 else -e; W[b_]=qm(slerp(np.tile([0,0,0,1.],(m,1)),np.tile(e,(m,1)),k),q)
    elif mode=='loop':   # an idle: cross-blend the last half second into the start
        z=min(45,m//3); w=np.linspace(0,1,z)[:,None]; w=w*w*(3-2*w)
        for b_,q in W.items(): q=q.copy(); q[m-z:]=slerp(q[m-z:],q[:z],w); W[b_]=np.concatenate([q[z:],q[z:z+1]])
        h=H.copy(); h[m-z:]=h[m-z:]*(1-w)+h[:z]*w; H=np.concatenate([h[z:],h[z:z+1]]); m=len(H)
    if mode=='cycle':   # start every gait on the left heel, so walk and run can blend in step
        ph=int(np.argmax(rot(qm(W['HipL'] if 'HipL' in W else W['LeftUpLeg'],qc(np.tile(np.array((rig.get('HipL') or rig['LeftUpLeg'])['q'],float),(m,1)))),np.tile([0,-1.,0],(m,1)))[:-1,2])); r=lambda v:np.concatenate([v[ph:-1],v[:ph+1]]); W={k:r(q) for k,q in W.items()}; H=r(H)
    if center:   # someone who walked looking sideways now looks ahead
        for b_,rg in rig.items():
            if rg['role'] in('pelvis','chest','head','spine','spine2','neck'):
                qq=qm(W[b_],np.tile(qc(np.array(rg['q'],float)),(m,1))); v=rot(qq,np.tile([0,0,1.],(m,1))).mean(0); yw=-np.arctan2(v[0],v[2])*center/2; W[b_]=qm(np.tile([0,np.sin(yw),0,np.cos(yw)],(m,1)),W[b_])
    for b_,rg in rig.items():   # steadier head: part of the way back to level
        if still and rg['role']=='head': W[b_]=slerp(W[b_],np.tile(np.array(rg['q'],float),(m,1)),still)
    H[:,0]-=H[:,0].mean(); H[:,2]-=H[:,2].mean()
    # plant the feet: the lowest the ankle ever gets in the clip is where it is when she stands
    low=[]; rest_=[]
    for sd in 'LR':
        t=[b for b,r in rig.items() if r['role']=='hip'+sd][0]; k_=[b for b,r in rig.items() if r['role']=='knee'+sd][0]; v=np.zeros((m,3)); v0=0
        for b_ in (t,k_): dv=np.array(rig[b_]['dir'],float); v+=rot(qm(W[b_],np.tile(qc(np.array(rig[b_]['q'],float)),(m,1))),np.tile(dv,(m,1))); v0+=dv[1]
        low.append(v[:,1]-v0)
    L_=sum(np.linalg.norm(np.array(r['dir'],float)) for r in rig.values() if r['role'] in('hipL','kneeL')); gap=((H[:,1]-P['Hips'][0][1]/leg)*L_+np.minimum(*low)).min(); H[:,1]-=gap/L_; print('  feet moved by %.3f m'%-gap)
    if stay: H[:,[0,2]]=0   # on the spot: the game moves him
    # local rotations
    out={}
    for b_,r in rig.items():
        p=r['parent']; q=qm(qc(W[p]),W[b_]) if p in W else qm(np.tile(qc(np.array(r['pq'],float)),(m,1)),W[b_])
        for i in range(1,m):
            if (q[i]*q[i-1]).sum()<0: q[i]=-q[i]
        if arms!=1 and r['role'][:-1] in('shoulder','elbow'):   # a bigger arm swing about the same middle, so it reads through a jacket
            mean=q.mean(0); mean/=np.linalg.norm(mean); dq=qm(q,np.tile(qc(mean),(m,1))); dq=np.where(dq[:,3:]<0,-dq,dq); an=np.arccos(np.clip(dq[:,3:],-1,1)); sn=np.sin(an); ax=np.where(sn>1e-6,dq[:,:3]/np.maximum(sn,1e-6),0); g_=1+(arms-1)*(1 if r['role'].startswith('shoulder') else .5); q=qm(np.concatenate([ax*np.sin(an*g_),np.cos(an*g_)],-1),np.tile(mean,(m,1)))
        out[b_]=q.round(5).tolist()
    if swing: out.update(swung(rig,np.linspace(0,1,m),**swing))
    T=(np.arange(m)*(step/120)).round(4).tolist()
    return dict(times=T,rot=out,hip=H.round(5).tolist(),stride=float(np.hypot(d[0],d[2])),restHip=float(P['Hips'][0][1]/leg))
def swung(rig,ph,mid,amp,bend,fold,out,tuck=0,at=.1,lag=.05,flick=6):
    """Hand-shaped arms for a captured gait, in degrees, for someone in a big jacket: the capture's own arms sit inside it.
    Each arm swings against its leg about `mid` by `amp` (forward is +), held `out` from her side; the elbow bends `bend`,
    `fold` more as the arm comes forward, and the elbow and wrist follow a little late (`lag`, in strides)."""
    o={}; R=np.radians; w=lambda t:(lambda a:np.cos(a)+.06*np.cos(3*a))(2*np.pi*t)/1.06; n=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
    for s,sd,k in(('L',1,-1),('R',-1,.94)):   # the left foot leads the clip, so the left arm starts behind; her right swings a touch less
        b={r['role']:(name,np.array(r['dir'],float)) for name,r in rig.items() if r['role'][:-1] in('shoulder','elbow','wrist') and r['role'][-1]==s}
        p=R(mid+amp*k*w(ph-at)); q=R(bend+fold*k*w(ph-at-lag)); u=n(np.stack([np.full_like(p,sd*np.tan(R(out))),-np.cos(p),np.sin(p)],-1))
        hinge=n(np.cross(u,np.stack([np.full_like(p,-sd*np.sin(R(tuck))),0*p,np.full_like(p,np.cos(R(tuck)))],-1))); fore=n(u*np.cos(q)[:,None]+np.cross(hinge,u)*np.sin(q)[:,None])
        A=np.array([between(b['shoulder'+s][1],d) for d in u]); rest=rot(A,np.tile(b['elbow'+s][1],(len(p),1))); B=np.array([between(x,y) for x,y in zip(rest,fore)])   # the forearm turns from where the upper arm leaves it, so the sleeve does not wring
        o[b['shoulder'+s][0]]=A; o[b['elbow'+s][0]]=qm(qc(A),qm(B,A)); o[b['wrist'+s][0]]=axq(0,-flick*k*w(ph-at-2*lag))
    for q in o.values():
        for i in range(1,len(q)):
            if (q[i]*q[i-1]).sum()<0: q[i]=-q[i]
    return {b:q.round(5).tolist() for b,q in o.items()}
def yawq(q): v=rot(q,np.tile([0,0,1.],(len(q),1))); a=np.arctan2(v[:,0],v[:,2])/2; z=np.zeros_like(a); return np.stack([z,np.sin(a),z,np.cos(a)],-1)
if __name__=='__main__':
    rig=json.load(open(sys.argv[1])); clips=json.load(open(sys.argv[2])); json.dump({k:clip('/tmp/mocap/'+v.pop('src')+'.bvh',rig,**v) for k,v in clips.items()},open(sys.argv[3],'w'))
