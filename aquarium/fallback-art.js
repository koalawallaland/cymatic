// An original illustrated sanctuary for browsers without hardware WebGL.
// Animated fish and water are drawn by ui.js over this scene.
const rand=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const path=(ctx,pts,fill)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();};
function ellipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function arch(ctx,x,base,r,spring,fill){ctx.beginPath();ctx.moveTo(x-r,base);ctx.lineTo(x-r,spring);ctx.arc(x,spring,r,Math.PI,0);ctx.lineTo(x+r,base);ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
export function renderSanctuaryBackdrop(ctx,w,h){
 const cx=w/2,vanish=h*.36,scale=Math.min(w/850,h/660),u=Math.max(.52,scale);
 const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#101d22');bg.addColorStop(.48,'#314d45');bg.addColorStop(1,'#122b2a');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 // Arched, chipped masonry wall. Low contrast marks preserve the silhouette.
 const wall=ctx.createLinearGradient(0,h*.07,0,vanish);wall.addColorStop(0,'#33443f');wall.addColorStop(.7,'#536358');wall.addColorStop(1,'#273d38');ctx.fillStyle=wall;ctx.fillRect(0,0,w,vanish);
 const bh=44*u,bw=88*u;for(let yy=-bh;yy<vanish;yy+=bh){const row=Math.floor(yy/bh);for(let xx=-bw+(row%2)*bw/2;xx<w;xx+=bw){ctx.fillStyle=['#60716624','#263e3b34','#a2ad8420','#324b3e28'][Math.floor(rand(row*81+xx)*4)];ctx.fillRect(xx+2,yy+2,bw-4,bh-4);ctx.strokeStyle='#172a28a0';ctx.lineWidth=1.4;ctx.strokeRect(xx,yy,bw,bh);}}
 const ar=Math.min(w*.22,h*.195),spring=h*.235,base=vanish+h*.023;
 const drawWindow=(x,r,sp,base,side=false)=>{
  arch(ctx,x,base,r+16*u,sp,'#273e39');arch(ctx,x,base,r+12*u,sp,'#a4a78b');arch(ctx,x,base,r+5*u,sp,'#536956');arch(ctx,x,base,r,sp,'#182e33');
  ctx.save();ctx.beginPath();ctx.moveTo(x-r,base);ctx.lineTo(x-r,sp);ctx.arc(x,sp,r,Math.PI,0);ctx.lineTo(x+r,base);ctx.closePath();ctx.clip();
  const sky=ctx.createLinearGradient(0,sp-r,0,base);sky.addColorStop(0,'#123e44');sky.addColorStop(.6,'#49847c');sky.addColorStop(1,'#b0ba90');ctx.fillStyle=sky;ctx.fillRect(x-r,sp-r,r*2,base-sp+r);
  if(!side){const moon=ctx.createRadialGradient(x,sp-r*.31,r*.04,x,sp-r*.31,r*.88);moon.addColorStop(0,'#fff4c4ed');moon.addColorStop(.39,'#f9eabbba');moon.addColorStop(1,'#f9eabb00');ctx.fillStyle=moon;ctx.fillRect(x-r,sp-r,r*2,r*2);ellipse(ctx,x,sp-r*.28,r*.37,r*.37,'#f7e5ad');}
  for(let i=0;i<22;i++){const xx=x+(rand(i*31+x)-.5)*2*r,yy=sp-r+rand(i*9+x)*r*1.35;ellipse(ctx,xx,yy,Math.max(.5,rand(i*3)*1.15*u),Math.max(.5,rand(i*3)*1.15*u),'#f2edcba1');}
  for(let layer=0;layer<3;layer++){const pts=[[x-r,base]];for(let i=0;i<9;i++)pts.push([x-r+i*r/4,base-(.22+rand(i+layer*42+x)*.45)*r+(layer*.13*r)]);pts.push([x+r,base]);path(ctx,pts,['#456b60','#2f5750','#173e3b'][layer]);}
  for(let i=0;i<9;i++){const xx=x-r+(i+.4)*r*.25,height=r*(.55+rand(i*2+x)*.62),yy=base-height;ctx.fillStyle='#152f2fe0';ctx.fillRect(xx-1.3*u,yy,2.6*u,height);for(let j=0;j<4;j++)path(ctx,[[xx,yy+j*height*.14],[xx-5*u-j*3.5*u,yy+height*(.36+j*.13)],[xx+5*u+j*3.5*u,yy+height*(.36+j*.13)]],'#193b37');}
  ctx.restore();
  for(let i=0;i<=12;i++){const a=Math.PI+i*Math.PI/12;ctx.strokeStyle='#344a428d';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x+(r+5*u)*Math.cos(a),sp+(r+5*u)*Math.sin(a));ctx.lineTo(x+(r+13*u)*Math.cos(a),sp+(r+13*u)*Math.sin(a));ctx.stroke();}
  ctx.fillStyle='#8d9a7c';ctx.fillRect(x-r-20*u,base,r*2+40*u,7*u);ctx.fillStyle='#415c50';ctx.fillRect(x-r-19*u,base+7*u,r*2+38*u,4*u);
 };
 drawWindow(cx,ar,spring,base,false);
 if(w>500){for(const s of [-1,1]){const x=cx+s*(ar+Math.max(65*u,w*.15));drawWindow(x,ar*.46,spring+ar*.08,base,true);
  // Light trickling through a stone sluice.
  const stream=ctx.createLinearGradient(x-13*u,0,x+13*u,0);stream.addColorStop(0,'#85ecd700');stream.addColorStop(.35,'#9ef0d780');stream.addColorStop(.75,'#b9ecdfa5');stream.addColorStop(1,'#66abbd00');ctx.fillStyle=stream;ctx.fillRect(x-14*u,spring-ar*.2,28*u,base-spring+ar*.2);}}
 // Perspective floor, individually shaded flagstones and etched path.
 const floor=ctx.createLinearGradient(0,base,0,h);floor.addColorStop(0,'#53675b');floor.addColorStop(.55,'#304a43');floor.addColorStop(1,'#162d2d');ctx.fillStyle=floor;ctx.fillRect(0,base+10*u,w,h-base);
 const vp=[cx,base+6*u];for(let i=-5;i<=5;i++){ctx.strokeStyle='#152b29a5';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(vp[0]+i*22*u,vp[1]);ctx.lineTo(cx+i*w*.17,h);ctx.stroke();}
 for(let i=0;i<9;i++){const y=base+10*u+(h-base)*Math.pow(i/9,1.8);ctx.fillStyle='#203b36a0';ctx.fillRect(0,y,w,Math.max(1,(y-base)*.007));}
 for(let i=0;i<85;i++){const x=rand(i*4)*w,y=base+8+rand(i*91)*(h-base);ctx.fillStyle='#a7b98c16';ctx.fillRect(x,y,2+rand(i)*19*u,1.4);}
 // Side pillars with weathered capstones.
 for(const s of [-1,1]){const x=s<0?0:w-80*u;const grad=ctx.createLinearGradient(x,0,x+80*u,0);grad.addColorStop(0,'#213632');grad.addColorStop(.38,'#82937b');grad.addColorStop(.68,'#5a715f');grad.addColorStop(1,'#1d3731');ctx.fillStyle=grad;ctx.fillRect(x,0,80*u,h*.63);for(let i=1;i<8;i++){ctx.fillStyle='#192f2c75';ctx.fillRect(x,i*h*.08,80*u,3*u);}ctx.fillStyle='#89977d';ctx.fillRect(x-4*u,h*.12,88*u,14*u);ctx.fillRect(x-9*u,h*.62,98*u,16*u);}
 // Hand-drawn foliage clusters and ivy, seeded and still to avoid visual noise.
 for(const s of [-1,1])for(let i=0;i<8;i++){const x=s<0?rand(i*3+5)*w*.14:w-rand(i*3+5)*w*.14,top=-5,span=h*(.13+rand(i*4)*.25);ctx.strokeStyle='#314d34';ctx.lineWidth=2.0*u;ctx.beginPath();ctx.moveTo(x,top);for(let j=0;j<9;j++){const yy=top+span*j/8,xx=x+Math.sin(j*.65+i)*12*u;ctx.lineTo(xx,yy);}ctx.stroke();
 for(let j=1;j<9;j++){const yy=top+span*j/8,xx=x+Math.sin(j*.65+i)*12*u;ctx.save();ctx.translate(xx,yy);ctx.rotate((j%2?-.75:.75)+Math.sin(i)*.2);ctx.fillStyle=['#658351','#476c46','#93a76b','#365b41'][j%4];ctx.beginPath();ctx.ellipse(0,8*u,5*u,13*u,0,0,Math.PI*2);ctx.fill();ctx.restore();}}
 // Foreground moss, luminous crystals in sculpted faceted silhouettes.
 for(const s of [-1,1]){const x=cx+s*w*.39,y=h*.67;ellipse(ctx,x,y,50*u,12*u,'#263f32');for(let k=0;k<5;k++){const xx=x+(k-2)*13*u,ht=(36+rand(k*3+8)*43)*u,wd=11*u;path(ctx,[[xx-wd,y],[xx-wd*.8,y-ht*.61],[xx,y-ht],[xx+wd*.75,y-ht*.58],[xx+wd,y]],'#468e7b');path(ctx,[[xx,y-ht],[xx,y],[xx-wd,y],[xx-wd*.8,y-ht*.61]],'#8ac9ad');path(ctx,[[xx,y-ht],[xx+wd*.75,y-ht*.58],[xx+wd,y],[xx,y]],'#396f79');ctx.strokeStyle='#a4e5c87a';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(xx,y-ht);ctx.lineTo(xx,y);ctx.stroke();}
 for(let k=0;k<9;k++){ctx.save();ctx.translate(x+(rand(k*3+s)-.5)*100*u,y+10*u);ctx.rotate((rand(k*6)-.5)*1.8);ctx.fillStyle=['#526e45','#759052','#345e41'][k%3];ctx.beginPath();ctx.ellipse(0,-12*u,7*u,18*u,0,0,Math.PI*2);ctx.fill();ctx.restore();}}
 const vignette=ctx.createRadialGradient(cx,h*.42,Math.min(w,h)*.17,cx,h*.42,Math.max(w,h)*.67);vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#071b20af');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
}
