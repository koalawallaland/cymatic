# Step 1 of the KARPA patch: mends the koala's cut-off ear and cuts out KT's opal wing. Run in a scratch folder.
import cv2,numpy as np
R=str(__import__('pathlib').Path(__file__).resolve().parents[2])+'/'
a=cv2.imread(R+'koe/art/koala-noise.png',-1).astype(np.float32)
H,W=a.shape[:2]; a[...,:3]*=a[...,3:]/255
# repair the right ear, cut off by the canvas edge, from the left ear
m=a[:,::-1]; best=None
for ax in range(1150,1215):           # mirrored x = ax - x
    for dy in range(-14,15):
        xs=np.arange(850,896); src=ax-xs
        L=np.roll(a,dy,0)[20:340][:,src]; d=np.abs(L-a[20:340][:,xs]).mean()
        if best is None or d<best[0]: best=(d,ax,dy)
d,ax,dy=best; print(best)
NW=1010; o=np.zeros((H,NW,4),np.float32); o[:,:W]=a
xs=np.arange(NW); src=ax-xs; mir=np.zeros_like(o); ok=(src>=0)&(src<W); mir[:,ok]=np.roll(a,dy,0)[:,src[ok]]
w=np.clip((xs-862)/26,0,1)[None,:,None]; top=np.arange(H)[:,None,None]<345
o=np.where(top,o*(1-w)+mir*w,o)
# opal wings from KT's own avatar art
b=cv2.imread(R+'studio/art/kt-opal-open.webp',-1); x0,y0,x1,y1=388,32,540,236; c=b[y0:y1,x0:x1]; rgb=c[...,:3].copy(); al=c[...,3]
hsv=cv2.cvtColor(rgb,cv2.COLOR_BGR2HSV); lab=cv2.cvtColor(rgb,cv2.COLOR_BGR2LAB).astype(int)
gm=np.full(al.shape,cv2.GC_PR_BGD,np.uint8); gm[(hsv[...,1]<45)&(hsv[...,2]>120)]=cv2.GC_FGD; gm[(lab[...,1]>139)&(lab[...,2]>138)]=cv2.GC_BGD; gm[al<20]=cv2.GC_BGD
cv2.grabCut(rgb,gm,None,np.zeros((1,65)),np.zeros((1,65)),5,cv2.GC_INIT_WITH_MASK)
k=((gm==1)|(gm==3)).astype(np.uint8); n,l,s,_=cv2.connectedComponentsWithStats(k); k=(l==1+np.argmax(s[1:,4])).astype(np.uint8)*255
k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((5,5))); k=np.minimum(k,al)
k=cv2.GaussianBlur(k,(0,0),.8); w4=np.dstack([rgb,k]); w4=cv2.resize(w4,None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC)
cv2.imwrite('wing.png',w4)
al=np.clip(o[...,3:],1e-3,255); u=np.dstack([np.clip(o[...,:3]*255/al,0,255),o[...,3]]).astype(np.uint8); cv2.imwrite('koala.png',u)
# paws, to lay over what it holds
p=np.zeros((H,NW),np.uint8)
for q in([(420,470),(450,452),(495,446),(530,453),(552,474),(558,497),(556,522),(543,548),(520,566),(497,571),(460,560),(430,520)],[(752,470),(735,456),(690,450),(650,454),(622,470),(614,490),(620,515),(618,530),(630,548),(650,552),(660,572),(690,578),(730,560),(750,520)]): cv2.fillPoly(p,[np.array(q)],255)
p=cv2.GaussianBlur(p,(0,0),1); pw=u.copy(); pw[...,3]=np.minimum(p,u[...,3]); cv2.imwrite('paws.png',pw)
bg=np.full((H,NW+520,3),(120,60,70),np.uint8)
def put(i,x,y):
    h,w=i.shape[:2]; z=i[...,3:]/255.; bg[y:y+h,x:x+w]=(bg[y:y+h,x:x+w]*(1-z)+i[...,:3]*z)
put(u,0,0); put(w4[:660],NW+20,0); cv2.imwrite('chk.png',bg)
