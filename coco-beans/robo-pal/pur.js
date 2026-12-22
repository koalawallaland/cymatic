// Coordinates in design units, with the soles on y=0.
export function makePal(T,{faceTexture}){
 const root=new T.Group(), parts=root.userData.parts={};
 root.scale.setScalar(.002);
 function joint(parent,name,x,y,z=0){
  const p=new T.Group();parent.add(p);p.position.set(x,y,z);parts[name]=p;return p
 }
 const mat=(color,metalness=.18)=>new T.MeshStandardMaterial({color,metalness,roughness:.37});
 const pearl=mat(0xe5e6eb),steel=mat(0x999fa9,.4),black=mat(0x292833),rose=mat(0xbf6854),gold=mat(0xd6a44e),mint=mat(0x92ffac);
 mint.emissive.setHex(0x63ff92);mint.emissiveIntensity=.45;
 function mesh(p,geo,m,x,y,z=0){
  const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);p.add(obj);return obj
 }
 function oval(p,m,x,y,z,w,h,d){
  const obj=mesh(p,new T.SphereGeometry(1,16,12),m,x,y,z);obj.scale.set(w,h,d);return obj
 }
 const tube=(p,m,x,y,z,a,b,h)=>mesh(p,new T.CylinderGeometry(a,b,h,24),m,x,y,z);
 function plate(p,m,x,y,z,w,h,d,r){
  const s=new T.Shape(),a=w/2,b=h/2;
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
  const bevel=Math.min(2,d*.24);
  return mesh(p,new T.ExtrudeGeometry(s,{depth:d-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:6}),m,x,y,z-d/2+bevel)
 }
 function wire(p,m,pts,r){
  const path=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)));
  return mesh(p,new T.TubeGeometry(path,18,r,8),m,0,0)
 }
 const head=joint(root,'head',0,450);
 tube(root,black,0,445,0,11,12,38);
 plate(head,steel,0,66,0,146,128,82,20);
 plate(head,pearl,0,66,26,149,130,42,18);
 plate(head,black,0,66,48,136,115,6,14);
 const screen=mat(0xffffff,0);screen.map=faceTexture;screen.emissiveMap=faceTexture;screen.emissive.setHex(0xffffff);screen.emissiveIntensity=.45;
 const panel=plate(head,screen,0,66,52,132,111,3,13);
 const {uv,position}=panel.geometry.attributes;
 for(let i=0;i<uv.count;i++)uv.setXY(i,position.getX(i)/134+.5,position.getY(i)/113+.5);
 parts.face=panel;
 const chest=plate(root,pearl,0,405,0,105,55,77,13);
 chest.rotation.x=-.12;
 plate(root,steel,0,395,41,39,19,3,3);
 plate(root,pearl,0,395,43,35,16,2,2);
 parts.heart=plate(root,mint,0,388,45,9,2,2,1);
 const label=document.createElement('canvas');label.width=512;label.height=112;
 const ctx=label.getContext('2d');ctx.fillStyle='#e5e6eb';ctx.fillRect(0,0,512,112);ctx.font='bold 98px monospace';ctx.textAlign='center';ctx.fillStyle='#252633';ctx.fillText('PUR 03',256,91);
 const ink=mat(0xffffff);ink.map=new T.CanvasTexture(label);ink.map.colorSpace=T.SRGBColorSpace;
 mesh(root,new T.PlaneGeometry(87,18),ink,0,419,40).rotation.x=-.12;
 tube(root,black,0,345,0,26,35,75);
 for(let i=0;i<5;i++)oval(root,black,0,319+i*13,0,39-i*2,8,33-i*1.5);
 oval(root,rose,0,286,0,56,36,41);oval(root,pearl,0,300,0,55,22,42);
 for(const s of [-1,1]){
  const side=s<0?'L':'R';
  const ear=joint(head,'ear'+side,s*44,129,14);
  for(const [m,z,k] of [[steel,0,1],[mint,10,.79]]){
   const shape=new T.Shape();shape.moveTo(-20,0);shape.quadraticCurveTo(-23,6,-5,41);shape.quadraticCurveTo(0,50,5,41);shape.quadraticCurveTo(23,6,20,0);shape.closePath();
   mesh(ear,new T.ExtrudeGeometry(shape,{depth:9,bevelSize:2,bevelThickness:2,bevelSegments:3}),m,0,z?4:0,z).scale.set(k,k,1)
  }
  plate(head,gold,s*89,31,26,32,38,7,4);
  for(let i=-1;i<=1;i++)wire(head,black,[[s*76,31+i*5,31],[s*88,34+i*10,31],[s*102,30+i*13,31]],1.5);
  const arm=joint(root,'arm'+side,s*61,412);
  oval(arm,pearl,0,0,0,18,18,18);tube(arm,black,0,-48,0,9,9,90);
  const fore=joint(arm,'fore'+side,0,-92);
  tube(fore,rose,0,0,0,18,19,6);tube(fore,pearl,0,-34,0,18,24,64);
  tube(fore,steel,0,-85,0,24,19,40);tube(fore,rose,0,-107,0,19,16,6);
  plate(fore,pearl,0,-121,0,26,22,13,5);
  for(let j=-1.5;j<=1.5;j++){
   const len=29-Math.abs(j)*4;
   tube(fore,steel,j*6,-132-len/2,0,2.5,2.2,len);
   oval(fore,pearl,j*6,-132-len,0,2.6,4,2.6)
  }
  oval(fore,steel,-s*15,-124,3,4,11,5).rotation.z=-s*.48;
  const leg=joint(root,'leg'+side,s*39,261);
  oval(leg,pearl,0,-43,0,38,79,39);
  tube(leg,pearl,0,-80,0,35,25,57);
  oval(leg,steel,s*15,-9,19,37,39,21);oval(leg,pearl,s*16,-9,24,31,33,20);
  oval(leg,black,0,-114,0,22,20,20);
  const knee=joint(leg,"knee"+side,0,-114);
  tube(knee,pearl,s*5,-63,0,20,25,104).rotation.z=s*.087;
  oval(knee,pearl,s*2,-18,0,20,15,20);
  tube(knee,rose,s*10,-117,0,25,24,6);
  oval(knee,steel,s*10,-130,6,25,16,31);
  for(let j=-1;j<=1;j++)oval(knee,pearl,s*10+j*12,-138,27,7,9,13)
 }
 const tail=joint(root,'tail',0,289,-35);
 wire(tail,black,[[0,0,0],[-90,4,-31],[-165,-43,-44],[-216,-61,-35]],5);
 plate(tail,black,-217,-61,-35,24,14,13,3).rotation.z=.3;
 return root
}
