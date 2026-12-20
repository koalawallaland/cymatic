// Sonny: her real drawing, cut into parts that bend. A flat puppet that lives inside the 3D room.
import * as T from 'three';
import {ART} from './art.js?v=2';
const W=840,H=982;
export const MOODS={Happy:{eye:1,smile:1},Excited:{eye:1.06,smile:1.5,open:.5,bounce:1,blush:.5},Giggle:{eye:'joy',smile:1.5,open:.4,bounce:.6,blush:.6},Wink:{eye:1,wink:1,smile:1.5},Surprised:{eye:1.13,smile:-.2,open:.4,narrow:1},Shy:{eye:.8,smile:.7,tilt:.07,down:.8,blush:1},Caring:{eye:.92,smile:.55,tilt:.06,down:.35},Sleepy:{eye:'rest',smile:.4,tilt:.09,down:1.1},Listen:{eye:1.05,smile:.8,tilt:-.07}};
const VS=`uniform float kind,unit;uniform vec4 box;uniform vec3 ang,bod,tail;varying vec2 vUv;
vec2 rot(vec2 p,vec2 c,float r){float s=sin(r),k=cos(r);p-=c;return vec2(p.x*k-p.y*s,p.x*s+p.y*k)+c;}
vec2 head(vec2 p){vec2 q=(p-vec2(418.,270.))/185.;float z=sqrt(max(0.,1.-.8*q.x*q.x-.55*q.y*q.y));
 p+=vec2(ang.x*(z*17.+3.),ang.y*(z*11.+2.));return rot(p,vec2(418.,445.),ang.z)+vec2(bod.x*.6,bod.y);}
void main(){vUv=vec2(uv.x,uv.y);vec2 p=box.xy+vec2(uv.x,1.-uv.y)*box.zw;
 if(kind<.5){float up=1.-p.y/982.;p.x+=bod.x*up+(p.x-418.)*bod.z*up*.012;p.y+=bod.y*smoothstep(0.,.45,up);}
 else if(kind<1.5)p=head(p);
 else{vec2 at=vec2(tail.z,262.);float t=max(0.,(p.y-at.y)/600.);vec2 d=head(at)-at;p+=d;p=rot(p,at+d,tail.x*min(t*3.,1.));p.x+=tail.y*t*t;p.y-=abs(tail.y)*t*t*.12;}
 gl_Position=projectionMatrix*modelViewMatrix*vec4((p.x-420.)*unit,(982.-p.y)*unit,0.,1.);}`;
const FS=`varying vec2 vUv;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vUv);if(gl_FragColor.a<.004)discard;}`;
const LINE='#4a2a22';
const EYES=[{x:298,y:258,w:94,h:78,base:312,a:[309,301],b:[381,299]},{x:452,y:264,w:86,h:80,base:318,a:[527,307],b:[462,305]}];

export async function createSonny({still=false}={}){
 const art={};await Promise.all(Object.entries(ART).map(async([k,s])=>{const i=new Image;i.src=s;await i.decode();art[k]=i}));
 const root=new T.Group,shared={ang:{value:new T.Vector3},bod:{value:new T.Vector3}},geo=new T.PlaneGeometry(1,1,28,28),unit=1.2/H;
 const face=document.createElement('canvas');face.width=1120;face.height=940;const f=face.getContext('2d');
 const tex=img=>{const t=img instanceof HTMLCanvasElement?new T.CanvasTexture(img):new T.Texture(img);t.colorSpace=T.NoColorSpace;t.premultiplyAlpha=true;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.needsUpdate=true;return t};
 const part=(img,box,kind,order)=>{const m=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{...shared,t:{value:tex(img)},kind:{value:kind},unit:{value:unit},box:{value:new T.Vector4(...box)},tail:{value:new T.Vector3}}}));m.frustumCulled=false;m.renderOrder=order;root.add(m);return m};
 const tl=part(art.tailL,[0,0,W,H],2,10),tr=part(art.tailR,[0,0,W,H],2,11);part(art.body,[0,0,W,H+12],0,12);const fm=part(face,[150,0,560,470],1,13);

 const stroke=(w,c=LINE)=>{f.lineWidth=w;f.strokeStyle=c;f.lineCap=f.lineJoin='round';f.stroke()};
 function closed(e,up){const[ax,ay]=e.a,[bx,by]=e.b,s=Math.sign(ax-bx),m=(ax+bx)/2,d=up?-25:17,y=up?9:4;
  f.beginPath();f.moveTo(ax,ay+y);f.quadraticCurveTo(m,ay+y+d*1.25,bx,by+y+1);f.quadraticCurveTo(m,ay+y+d*1.25-(up?7:-7),ax,ay+y);f.fillStyle=LINE;f.fill();stroke(1.6);
  f.beginPath();f.moveTo(ax,ay+y);f.lineTo(ax+s*6,ay+y+(up?1:-4));f.moveTo(ax-s*7,ay+y+(up?-6:5));f.lineTo(ax-s*1,ay+y+(up?-9:6));stroke(2.2)}
 function mouth(s){const x=418.5,y=s.smile<0?391:387,o=s.mouth,w=(27-8*s.round)*(1-.12*o)*(s.smile>1?1.08:1)*(s.narrow?1-.45*Math.min(1,o*2):1),c=s.smile*5.5;f.save();f.translate(x,y);
  if(o<.06){f.beginPath();f.moveTo(-w,0);f.quadraticCurveTo(0,c*1.9,w,0);stroke(1.7,'#8a5243');for(const k of[-1,1]){f.beginPath();f.moveTo(k*w,-.6);f.lineTo(k*(w-4.5),c*.28);stroke(2.5)}}
  else{const h=5+o*27,top=s.narrow?-h*.35:Math.max(-2,c*.55),path=()=>{f.beginPath();f.moveTo(-w,0);f.quadraticCurveTo(0,top*2,w,0);f.bezierCurveTo(w*.92,h*1.15,-w*.92,h*1.15,-w,0);f.closePath()};path();
   f.fillStyle='#93383a';f.fill();f.save();f.clip();f.fillStyle='#ee8f86';f.beginPath();f.ellipse(0,h*1.02,w*.62,h*.42,0,0,7);f.fill();
   if(!s.narrow&&o>.16){f.fillStyle='#fffaf2';f.beginPath();f.moveTo(-w*.8,-4);f.lineTo(w*.8,-4);f.lineTo(w*.66,top*.8+2.6);f.quadraticCurveTo(0,top+4.6,-w*.66,top*.8+2.6);f.fill()}f.restore();path();stroke(1.9,'#6d342c')}
  f.restore()}
 // Her gaming headset: cream band with little cat ears, sunny cups, a mic by her cheek.
 function headset(glow){const band=(w,c)=>{f.beginPath();f.ellipse(420,262,171,222,0,Math.PI*1.03,Math.PI*1.97);f.lineCap='butt';f.lineWidth=w;f.strokeStyle=c;f.stroke()};
  for(const s of[-1,1]){f.save();f.translate(420+s*92,78);f.rotate(s*.42);for(const[k,c,l]of[[1,'#ffd35c',1],[.55,'#ff9fb0',0]]){f.beginPath();f.moveTo(-27*k,10);f.quadraticCurveTo(-13*k,-30*k,0,-44*k+(1-k)*-6);f.quadraticCurveTo(13*k,-30*k,27*k,10);f.closePath();f.fillStyle=c;f.fill();if(l)stroke(2.6)}f.restore()}
  for(const s of[-1,1])for(const[w,c]of[[13,LINE],[8,'#ffd35c']]){f.beginPath();f.moveTo(420+s*169,236);f.lineTo(420+s*162,282);f.lineCap='butt';f.lineWidth=w;f.strokeStyle=c;f.stroke()}band(20,LINE);band(15,'#fff3d6');f.save();f.globalAlpha=.5;f.beginPath();f.ellipse(420,259,167,219,0,Math.PI*1.2,Math.PI*1.5);f.lineWidth=3.5;f.strokeStyle='#fff';f.stroke();f.restore();
  for(const s of[-1,1]){const x=420+s*161;f.save();f.translate(x,312);f.rotate(s*-.05);
   f.beginPath();f.roundRect(s>0?-22:-2,-34,24,68,11);f.fillStyle='#e58c6f';f.fill();stroke(2.4);
   const g=f.createLinearGradient(0,-42,0,42);g.addColorStop(0,'#ffe184');g.addColorStop(1,'#f3ad3c');f.beginPath();f.roundRect(s>0?-8:-16,-42,24,84,12);f.fillStyle=g;f.fill();stroke(2.6);
   f.beginPath();f.roundRect(s>0?0:-8,-25,8,50,4);f.fillStyle=`rgba(255,255,255,${.55+.45*glow})`;f.fill();f.restore()}
  f.beginPath();f.moveTo(255,348);f.bezierCurveTo(262,398,300,418,349,412);stroke(8);stroke(4.4,'#fff3d6');f.beginPath();f.ellipse(355,411,13,8.5,-.15,0,7);f.fillStyle='#ff8f8f';f.fill();stroke(2.4)}
 function drawFace(s){f.setTransform(1,0,0,1,0,0);f.clearRect(0,0,1120,940);f.drawImage(art.head,0,0);f.setTransform(2,0,0,2,-300,0);
  if(s.blush>.02)for(const x of[338,508]){f.save();f.translate(x,344);f.scale(1,.55);const g=f.createRadialGradient(0,0,2,0,0,36);g.addColorStop(0,`rgba(240,110,90,${.34*s.blush})`);g.addColorStop(1,'rgba(240,110,90,0)');f.fillStyle=g;f.fillRect(-40,-40,80,80);f.restore()}
  EYES.forEach((e,i)=>{const shape=i===1&&s.wink?'joy':s.shape,o=s.open*(1-s.blink);if(shape==='joy')closed(e,true);else if(shape==='rest'||o<.22)closed(e,false);else f.drawImage(art.eyes,(e.x-150)*2,e.y*2,e.w*2,e.h*2,e.x,e.base-(e.base-e.y)*o,e.w,e.h*o)});
  mouth(s);headset(s.glow)}

 const S={ax:0,ay:0,roll:0,bx:0,by:0,eye:1,blush:0,smile:1,hop:0},tails=[{a:0,v:0,b:0,w:0},{a:0,v:0,b:0,w:0}],look={x:0,y:0,t:-9};
 let mood='Happy',level=0,round=0,next=2,blinkT=-1,px=0,was='';const ease=(k,to,r)=>S[k]+=(to-S[k])*r,mv=still?0:1;
 return{root,mood:m=>{if(MOODS[m])mood=m},get moodName(){return mood},hop(){S.hop=1},lookAt(x,y,t){look.x=Math.max(-1,Math.min(1,x));look.y=Math.max(-1,Math.min(1,y));look.t=t},
  // heard: [0..1 loudness, 0..1 roundness], talking: is she speaking
  update(t,dt,heard,talking){const m=MOODS[mood],r=1-Math.exp(-dt*7),slow=1-Math.exp(-dt*3.5),[l,rd]=heard;
   level+=(l-level)*(1-Math.exp(-dt*(l>level?34:19)));round+=(rd-round)*r;const at=t-look.t<3;
   ease('ax',at?look.x:mv*(Math.sin(t*.55)*.38+Math.sin(t*.23+1)*.25),slow);ease('ay',(at?look.y*.8:mv*Math.sin(t*.41)*.25)+(m.down||0)*.55-level*.3,slow);
   ease('roll',(m.tilt||0)+mv*Math.sin(t*.7)*.02+S.ax*.03+level*.016*Math.sin(t*5),slow);S.hop*=Math.exp(-dt*2.2);
   ease('bx',mv*Math.sin(t*.55-.3)*7+S.ax*5,slow);S.by=mv*(Math.sin(t*1.75)*2.6-((m.bounce||0)*(talking?.5:.25)+S.hop)*Math.abs(Math.sin(t*5.2))*11)-level*3+4;
   ease('eye',typeof m.eye==='number'?m.eye:1,r);ease('blush',m.blush||0,r);ease('smile',m.smile,r);
   if(t>next){blinkT=t;next=t+2+Math.random()*3.4}const b=(t-blinkT)/.2,blink=b<1&&b>0?Math.sin(b*Math.PI)**.6:0;
   const hx=S.ax*20+S.bx*.6-S.roll*230,push=(hx-px)/Math.max(dt,.004);px=hx;
   tails.forEach((q,i)=>{const go=mv*(Math.sin(t*1.1+i*.9)*.018+Math.sin(t*2.3+i*2)*.006)-S.roll*.45;q.v+=((go-q.a)*46-q.v*4.2-push*.0065)*dt;q.a+=q.v*dt;q.w+=((-q.a*150-q.v*14-q.b)*40-q.w*6)*dt;q.b+=q.w*dt;q.a=Math.max(-.2,Math.min(.2,q.a));q.b=Math.max(-60,Math.min(60,q.b))});
   const mo=Math.round(Math.max(level,talking?0:(m.open||0))*24)/24,st={shape:m.eye,open:Math.round(S.eye*40)/40,blink:Math.round(blink*8)/8,wink:m.wink,smile:Math.round(S.smile*10)/10,blush:Math.round(S.blush*10)/10,mouth:mo,round:m.narrow&&!talking?1:Math.round(round*6)/6*Math.min(1,level*4),narrow:m.narrow&&!talking,glow:Math.round(level*5)/5},key=JSON.stringify(st);
   if(key!==was){was=key;drawFace(st);fm.material.uniforms.t.value.needsUpdate=true}
   shared.ang.value.set(S.ax,S.ay,S.roll);shared.bod.value.set(S.bx,S.by,Math.sin(t*1.75));tl.material.uniforms.tail.value.set(-tails[0].a,tails[0].b,240);tr.material.uniforms.tail.value.set(-tails[1].a,tails[1].b,596)}}}
