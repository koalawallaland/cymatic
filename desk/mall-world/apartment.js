// Shared by the live and beta condos. The grid, bench, music and keyboard
// textures are rendered from the corresponding components in home.html.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function furnishApartment({ scene, world, cx }) {
  const group = new T.Group();
  group.name = 'Koalawallaland desk and coffee corner';
  group.position.x = cx;
  scene.add(group);
  const loader = new T.TextureLoader();
  function texture(file, repeatX = 1, repeatY = 1) {
    const map = loader.load(new URL(file, import.meta.url).href);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(repeatX, repeatY);
    map.anisotropy = 4;
    return map;
  }
  function piece(geometry, material, x, y, z, parent = group) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const finish = (color, options) => new T.MeshStandardMaterial({ color, ...options });
  const plum = finish('#423548'), pink = finish('#ef94bc'), ivory = finish('#fff3df');
  const brass = finish('#cea065', { metalness: .38, roughness: .35 });
  const silver = finish('#a99eb9', { metalness: .45, roughness: .35 });
  const box = (x,y,z,w,h,d,m) => piece(new T.BoxGeometry(w,h,d),m,x,y,z);
  const rounded = (x,y,z,w,h,d,r,m) => piece(new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z);
  const cylinder = (x,y,z,top,bottom,h,m) => piece(new T.CylinderGeometry(top,bottom,h,20),m,x,y,z);
  const facing = (x,y,z,w,h,m) => {
    const face = piece(new T.PlaneGeometry(w,h),m,x,y,z);
    face.rotation.y = Math.PI;
    return face;
  };
  const powered = [];
  function display(file) {
    const m = new T.MeshBasicMaterial({ map: texture(file), toneMapped: false });
    powered.push(m);
    return m;
  }

  // The grid occupies the back wall. Separate screen meshes let the power
  // event switch off all three displays without taking out the battery lamp.
  const grid = display('grid.png');
  facing(4.94,1.86,4.947,3.98,2.2,grid);
  box(4.94,1.86,4.968,4.03,2.25,.035,plum);
  function monitor(file,x,y,z,w,h,yaw = 0) {
    const frame = rounded(x,y,z,w+.045,h+.045,.065,.025,plum);
    frame.rotation.y = yaw;
    const screen = facing(x-.034*Math.sin(yaw),y,z-.034*Math.cos(yaw),w,h,display(file));
    screen.rotation.y += yaw;
    screen.name = file;
    const bottom = y-h/2;
    box(x,(bottom+.75)/2,z+.055,.055,bottom-.75,.07,silver);
    rounded(x,.767,z-.02,.4,.032,.24,.015,silver);
  }
  monitor('bench.png',4.82,1.32,4.63,1.22,.93);
  monitor('music.png',3.65,1.28,4.55,.95,.86,-.2);
  monitor('../../cat-poster.webp',5.85,1.99,4.74,.87,.54,.14);

  // Pastel mat, HHKB and three of the original pin designs.
  const mat = finish('#ffffff',{ map:texture('../../mall-world-beta/roblox-assets/tex-desktop.png',6,3) });
  rounded(4.83,.754,4.14,1.32,.008,.65,.004,mat);
  rounded(4.81,.784,4.13,.82,.05,.27,.02,ivory);
  const keys = piece(new T.PlaneGeometry(.81,.252),new T.MeshBasicMaterial({map:texture('keyboard.png'),toneMapped:false}),4.81,.811,4.13);
  keys.rotation.set(-Math.PI/2,0,Math.PI);
  rounded(4.27,.79,4.1,.1,.065,.16,.032,pink);
  const designs = ['lash-eye', 'round-eye', 'diamond'];
  for (let i=0; i<designs.length; i++) {
    const pin = new T.MeshBasicMaterial({ map:texture('../../doodles/'+designs[i]+'.webp'), transparent:true, alphaTest:.15, toneMapped:false });
    facing(5.5-i*.155,.641,3.683,.13,.13,pin);
  }
  rounded(4.85,.64,3.81,1.56,.16,.24,.025,plum);
  rounded(4.85,.645,3.68,.36,.026,.028,.01,brass);
  // The original desk’s stack of books, next to the seismograph.
  const books = new T.MeshBasicMaterial({map:texture('../books.webp'),transparent:true,alphaTest:.12,toneMapped:false});
  facing(1.88,1.13,4.79,.42,.74,books);
  const shade = finish('#ffe1ac',{emissive:'#ffc070',emissiveIntensity:.55});
  cylinder(6.45,.78,4.49,.17,.19,.05,brass);
  cylinder(6.45,1.08,4.49,.024,.055,.6,ivory);
  cylinder(6.45,1.49,4.49,.15,.18,.4,shade);

  // The wingback occupies the old chair position, outside the walking route.
  const velvet = finish('#bc94dd',{roughness:1});
  const seat = new T.Group();
  seat.name = 'Lilac wingback';
  seat.position.set(2.75,0,3.26);
  seat.rotation.y = -.55;
  group.add(seat);
  const cushion = (x,y,z,w,h,d) => piece(new RoundedBoxGeometry(w,h,d,3,.085),velvet,x,y,z,seat);
  cushion(0,.46,0,.74,.17,.64);
  cushion(0,.82,-.27,.65,.7,.17).rotation.x = -.12;
  cushion(0,1.15,-.31,.69,.23,.22);
  piece(new T.CylinderGeometry(.04,.045,.38,12),silver,0,.2,0,seat);
  for (const side of [-1,1]) {
    cushion(side*.33,.79,-.19,.15,.53,.25).rotation.z = -side*.12;
    cushion(side*.425,.59,.04,.2,.1,.46);
  }
  for (let i=0;i<5;i++) {
    const angle = i*Math.PI*2/5;
    const leg = piece(new T.BoxGeometry(.045,.045,.34),silver,.17*Math.sin(angle),.086,.17*Math.cos(angle),seat);
    leg.rotation.y = angle;
    piece(new T.SphereGeometry(.052,10,8),plum,.32*Math.sin(angle),.052,.32*Math.cos(angle),seat);
  }

  // Carry the desk's coffee equipment and patterned wall into the spawn view.
  const paper = finish('#ffffff',{map:texture('../../mall-world-beta/roblox-assets/tex-wallpaper.png',9,2.8)});
  box(-3.38,1.96,-4.983,6.78,2.07,.025,paper);
  box(-3.38,1.93,-4.83,6.74,.065,.33,plum);
  box(-3.38,1.89,-4.665,6.74,.018,.014,brass);
  const framed = (x,y,w,h,file) => {
    box(x,y,-4.934,w+.09,h+.09,.06,brass);
    box(x,y,-4.894,w+.05,h+.05,.025,ivory);
    piece(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(file),transparent:true,alphaTest:.1,toneMapped:false}),x,y,-4.875);
  };
  framed(-1.08,2.46,.71,.84,'../../mall-world-beta/roblox-assets/koala-angel.png');
  framed(.56,2.03,.68,.86,'../../mall-world/art/cat-poster.png');
  for (const x of [-2.66,-2.37,-2.08,-.46]) {
    cylinder(x,2.115,-4.794,.115,.115,.3,x< -2.4?pink:ivory);
    cylinder(x,2.276,-4.794,.119,.12,.028,brass);
  }
  for(let i=0;i<8;i++) {
    const x=-6.3+i*.825;
    box(x,.47,-4.087,.808,.82,.02,i%2?ivory:finish('#f2d9df'));
    box(x,.755,-4.063,.22,.025,.035,brass);
  }
  // The original honeycomb carpet as a bound kitchen runner.
  const runner = finish('#ffffff',{map:texture('../../mall-world-beta/roblox-assets/tex-carpet.png',4,1)});
  box(-2.96,.006,-3.3,5.74,.012,1.25,plum);
  piece(new T.PlaneGeometry(5.63,1.15),runner,-2.96,.014,-3.3).rotation.x=-Math.PI/2;

  // Soft contact at floor level without a shadow-map pass for each lamp.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(48,48,0,48,48,48);
  fade.addColorStop(0,'rgba(41,18,39,.5)');
  fade.addColorStop(1,'rgba(41,18,39,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0,0,96,96);
  const shadow = new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false});
  for (const [x,z,w,d] of [[1.3,-4.35,2.2,1.8],[2.75,3.26,1.9,1.55],[4.25,4.1,6.4,2.9]]) {
    piece(new T.PlaneGeometry(w,d),shadow,x,.003,z).rotation.x=-Math.PI/2;
  }
  // Keep the original planter footprint for the camera and walking collision.
  world.box(cx+1.3,.37,-4.35,.85,.74,.85,ivory,true);
  box(1.3,.75,-4.35,.88,.052,.88,brass);
  box(1.3,.78,-4.35,.78,.018,.78,plum);
  const leaves = new T.InstancedMesh(new T.SphereGeometry(1,10,6),finish('#ffffff'),22);
  const blade = new T.Object3D();
  for (let i=0; i<leaves.count; i++) {
    const angle=i*2.4, tilt=.25+(i%7)*.147, length=.9+(i%5)*.16;
    blade.rotation.set(0,angle,tilt,'YXZ');
    blade.scale.set(.12,length/2,.048);
    blade.position.set(0,length/2,0).applyQuaternion(blade.quaternion);
    blade.updateMatrix();
    leaves.setMatrixAt(i,blade.matrix);
    leaves.setColorAt(i,new T.Color(['#53764d','#638b68','#8aa866','#427361'][i%4]));
  }
  leaves.position.set(1.3,.77,-4.35);
  group.add(leaves);

  // A matte pink gooseneck and dripper, with the same moving mug as the task.
  cylinder(-1.2,.969,-4.5,.215,.225,.045,plum);
  const kettle = new T.Group(); kettle.position.set(-1.2,1.17,-4.5); group.add(kettle);
  const kettleParts = [];
  kettleParts.push(cylinder(-1.2,1.17,-4.5,.105,.192,.37,pink));
  kettleParts.push(cylinder(-1.2,1.365,-4.5,.114,.11,.028,brass));
  kettleParts.push(cylinder(-1.2,1.402,-4.5,.04,.04,.045,plum));
  const spout = new T.CatmullRomCurve3([[-1.33,1.07],[-1.46,1.12],[-1.5,1.34],[-1.61,1.4]].map(([x,y])=>new T.Vector3(x,y,-4.5)));
  kettleParts.push(piece(new T.TubeGeometry(spout,16,.019,8,false),pink,0,0,0));
  kettleParts.push(piece(new T.TorusGeometry(.126,.022,8,20),brass,-1.04,1.19,-4.5));
  for (const part of kettleParts) { part.position.sub(kettle.position); kettle.add(part); }
  cylinder(-1.83,1.045,-4.5,.088,.125,.2,ivory);
  cylinder(-1.83,1.154,-4.5,.12,.12,.019,brass);
  cylinder(-1.83,1.255,-4.5,.15,.047,.19,pink);
  cylinder(-1.83,1.352,-4.5,.137,.137,.005,plum);
  const mug = new T.Group();
  mug.position.set(cx-1.55,1.016,-4.24);
  scene.add(mug);
  piece(new T.CylinderGeometry(.074,.064,.14,18),pink,0,0,0,mug);
  piece(new T.TorusGeometry(.042,.011,8,16),pink,.072,0,0,mug);
  piece(new T.CircleGeometry(.065,20),plum,0,.071,0,mug).rotation.x=-Math.PI/2;

  return {
    mug, kettle,
    setPower(on) {
      for (const m of powered) m.color.setScalar(on ? 1 : m===grid ? .055 : 0);
      shade.emissiveIntensity = on ? .55 : 0;
    },
  };
}
