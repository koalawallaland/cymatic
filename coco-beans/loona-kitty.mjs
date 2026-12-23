// Original feline interpretation of a familiar wheeled pet robot.
// Reference: KEYi Technology's Loona Petbot (white molded shell, LCD face,
// articulated ears and wheeled limbs). Geometry and screen art are ours;
// no product scans, textures, logos, electronics or manufacturer affiliation.
// Shared by the Screen Playmate and Playdate. Colours remain Coco's choice.
import * as THREE from 'three';

export const ROBO_COLORS={
  lavender:{body:0xc4b0ff,trim:0xfff8fd,glow:0x6ff0dc,cheek:0xff8fc8},
  mint:{body:0x8fe3c6,trim:0xfffdf8,glow:0xff8fc8,cheek:0xff9fd0},
  pink:{body:0xffa6cc,trim:0xfff8fb,glow:0x7fe3ff,cheek:0xff6fb0},
  sky:{body:0x9fd0ff,trim:0xfbfdff,glow:0xffd76a,cheek:0xff9fc6}
};
function rounded(w,h,r){
  const x=w/2,y=h/2,s=new THREE.Shape();
  s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
  s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);
  s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  return s;
}
function solid(shape,depth,bevel=.014){
  return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,
    bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:16,steps:1}).translate(0,0,-depth/2);
}
function block(w,h,d,r,b=.014){return solid(rounded(w,h,r),d,b)}
function mesh(parent,geo,mat,x=0,y=0,z=0,name=''){
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.name=name;parent.add(m);return m;
}
function catEar(){
  const q=new THREE.Shape();q.moveTo(-.089,0);q.quadraticCurveTo(-.11,.025,-.082,.09);
  q.lineTo(-.018,.205);q.quadraticCurveTo(0,.235,.024,.202);
  q.lineTo(.092,.083);q.quadraticCurveTo(.112,.015,.078,0);q.closePath();return q;
}
function line(parent,pts,r,material){
  const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
  return mesh(parent,new THREE.TubeGeometry(c,20,r,8,false),material);
}
export function roboKitty(col=ROBO_COLORS.lavender){
  const g=new THREE.Group();g.name='robot-cat';
  const plastic=(c,r=.29)=>new THREE.MeshPhysicalMaterial({color:c,roughness:r,metalness:0,clearcoat:.65,clearcoatRoughness:.23});
  const light=c=>new THREE.MeshStandardMaterial({color:0x17111e,emissive:c,emissiveIntensity:.9,roughness:.36});
  const white=plastic(col.trim),accent=plastic(col.body),seam=plastic(0xa2a4b4,.53),
    rubber=plastic(0x41434c,.85),hub=plastic(0xe2e2e8,.36),joint=plastic(0x727581,.5),
    black=plastic(0x10131a,.18),border=plastic(0x242832,.27);
  const eyeLight=light(0xffd56d),pink=light(col.cheek),signals=light(col.glow);
  const sphere=(r)=>new THREE.SphereGeometry(r,28,18);

  // Low, horizontal molded chassis. The wheels are the silhouette, not a hover ring.
  mesh(g,block(.445,.222,.49,.10,.025),white,0,.224,-.055,'chassis');
  mesh(g,block(.416,.045,.44,.021,.009),accent,0,.337,-.055,'body-accent');
  mesh(g,block(.315,.113,.31,.055,.012),seam,0,.116,-.07,'undercarriage');
  // A little front sensor and an inset status strip stay visible below the face.
  mesh(g,block(.26,.142,.058,.044,.01),border,0,.239,.222,'chest-inset');
  mesh(g,block(.19,.015,.008,.007,.003),signals,0,.159,.265,'ring');
  mesh(g,block(.125,.021,.012,.01,.003),seam,0,.305,.26,'front-seam');

  for(const side of [-1,1]){
    for(const [z,r,w] of [[.139,.109,.082],[-.237,.15,.094]]){
      // Molded white curved suspension arm, round hub with separate rubber tyre.
      const strut=mesh(g,sphere(.12),white,side*.218,.211,z, 'wheel-arm');
      strut.scale.set(.62,1.14,1.12);strut.rotation.x=z>0?-.22:.19;
      const wheel=new THREE.Group();wheel.name='wheel';wheel.position.set(side*.27,r,z);g.add(wheel);
      mesh(wheel,new THREE.CylinderGeometry(r,r,w,36).rotateZ(Math.PI/2),rubber);
      mesh(wheel,new THREE.TorusGeometry(r*.88,.007,8,36).rotateY(Math.PI/2),joint,side*w*.48,0,0);
      mesh(wheel,new THREE.CylinderGeometry(r*.74,r*.74,.021,32).rotateZ(Math.PI/2),hub,side*(w*.5+.004),0,0,'wheel-hub');
      mesh(wheel,new THREE.CylinderGeometry(r*.44,r*.44,.026,28).rotateZ(Math.PI/2),white,side*(w*.5+.014),0,0);
      mesh(wheel,new THREE.CylinderGeometry(r*.13,r*.13,.028,20).rotateZ(Math.PI/2),accent,side*(w*.5+.017),0,0);
      for(let i=0;i<6;i++){
        const th=i*Math.PI/3;
        mesh(wheel,new THREE.CylinderGeometry(.0045,.0045,.005,8).rotateZ(Math.PI/2),seam,
          side*(w*.5+.016),r*.59*Math.cos(th),r*.59*Math.sin(th));
      }
    }
  }
  // Small neck joint, connected to the rounded rectangular head.
  mesh(g,new THREE.CylinderGeometry(.103,.13,.16,28),joint,0,.391,.044,'neck');
  const neckCollar=mesh(g,sphere(.13),white,0,.439,.044);neckCollar.scale.set(1,.43,1);
  const head=new THREE.Group();head.name='head';head.position.set(0,.591,.092);g.add(head);
  mesh(head,block(.484,.376,.194,.115,.021),white,0,0,0,'head-shell');
  mesh(head,block(.455,.344,.032,.101,.011),border,0,.007,.116,'screen-bezel');
  mesh(head,block(.425,.315,.019,.09,.007),black,0,.013,.145,'face-screen');
  // Warm rounded digital eyes, not plastic eyeballs. Tiny muzzle glyphs keep it cat-like.
  for(const side of [-1,1]){
    const eye=new THREE.Group();eye.position.set(side*.102,.052,.166);eye.name='eye';head.add(eye);
    const pupil=mesh(eye,new THREE.ShapeGeometry(rounded(.075,.108,.033)),eyeLight);
    pupil.rotation.z=-side*.08;
    mesh(eye,new THREE.CircleGeometry(.009,16),new THREE.MeshBasicMaterial({color:0xfff4c1}),-.012,.025,.001);
    // Whisker pixels and small blush, on the display itself.
    const cheek=mesh(head,new THREE.ShapeGeometry(rounded(.036,.014,.006)),pink,side*.145,-.042,.167);
    cheek.rotation.z=side*.08;
    for(let j=0;j<2;j++){
      const whisker=mesh(head,new THREE.ShapeGeometry(rounded(.044,.006,.002)),eyeLight,side*.159,-.068-j*.018,.167);
      whisker.rotation.z=side*(j===0?.09:-.13);
    }
    // Rounded, articulated triangular ears instead of the physical robot's long ears.
    const ear=new THREE.Group();ear.name='ear';ear.position.set(side*.207,.139,-.012);ear.rotation.z=-side*.22;ear.userData.rest=ear.rotation.z;head.add(ear);
    mesh(ear,new THREE.CylinderGeometry(.052,.052,.041,24).rotateZ(Math.PI/2),joint,side*.021,0,0);
    mesh(ear,solid(catEar(),.06,.012),white,0,.015,0);
    const inset=mesh(ear,solid(catEar(),.007,.003),accent,0,.038,.044);inset.scale.set(.67,.74,1);
    const led=mesh(ear,sphere(.016),signals,0,.185,.044,'eartip');led.scale.set(1,1.1,.45);
  }
  const noseShape=new THREE.Shape();noseShape.moveTo(-.019,.009);noseShape.quadraticCurveTo(0,.017,.019,.009);
  noseShape.quadraticCurveTo(.02,.002,0,-.014);noseShape.quadraticCurveTo(-.02,.002,-.019,.009);
  mesh(head,new THREE.ShapeGeometry(noseShape),pink,0,-.035,.168,'nose');
  for(const side of [-1,1])line(head,[[0,-.05,.169],[side*.012,-.07,.169],[side*.027,-.072,.169],[side*.038,-.057,.169]],.0034,eyeLight);
  // Camera-like dot below the display: decoration only, not a camera permission.
  mesh(head,sphere(.024),border,0,-.185,.108,'sensor-bezel').scale.set(1.25,.74,.55);
  mesh(head,sphere(.012),black,0,-.185,.124,'sensor-dot').scale.set(1,.86,.55);
  mesh(head,sphere(.0037),signals,-.004,-.182,.136).scale.z=.45;

  // Feline curled tail with colour at the tip, no imitation of the manufacturer's artwork.
  const tail=new THREE.Group();tail.name='tail';tail.position.set(0,.24,-.318);g.add(tail);
  line(tail,[[0,0,0],[.04,.075,-.06],[.09,.19,-.105],[.075,.29,-.106],[.015,.34,-.05]],.024,white);
  mesh(tail,sphere(.027),accent,.015,.34,-.05,'star').scale.set(.85,1.12,.85);
  return g;
}
export function kittyParts(g){
  const parts={eyes:[],tips:[],ears:[],wheels:[]};
  g.traverse(o=>{if(o.name==='eye')parts.eyes.push(o);if(o.name==='eartip')parts.tips.push(o);
    if(o.name==='ear')parts.ears.push(o);if(o.name==='wheel')parts.wheels.push(o)});
  for(const n of ['tail','star','nose','ring','head'])parts[n]=g.getObjectByName(n);
  return parts;
}
export function animateKitty(parts,t,dt,travel=0){
  parts.tail.rotation.z=Math.sin(t*2.5)*.22;
  parts.head.rotation.z=Math.sin(t*1.3)*.045;
  parts.nose.material.emissiveIntensity=.8+Math.sin(t*4)*.2;
  parts.ring.material.emissiveIntensity=.8+Math.sin(t*5)*.15;
  for(const tip of parts.tips)tip.material.emissiveIntensity=.8+Math.sin(t*3+1)*.2;
  const blink=(t%4)>3.85;
  for(const eye of parts.eyes)eye.scale.y=blink?.12:1;
  for(let i=0;i<parts.ears.length;i++){
    const ear=parts.ears[i];ear.rotation.z=ear.userData.rest+Math.sin(t*2.3+i*1.6)*.07;
  }
  // Travel is actual frame-to-frame displacement, so wheels move only when she does.
  for(const wheel of parts.wheels)wheel.rotation.x+=travel/(wheel.position.y||.12);
}
