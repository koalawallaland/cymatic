// A bounded external destination, separate from the fictional dream hotel.
// World placement is fictional (east of KT's lobby, clear of the Zeptoverse); local route geometry is real-scale, north-up OSM.
import * as T from 'three';
export const BHH = Object.freeze({key:'beverlyhillshotel',label:'Beverly Hills Hotel · Sunset Arrival',x:1600,z:0,yaw:Math.PI/2,
  // Arrive on the valet drive with the canopy ahead (OSM drive point 49 m in), not out on Sunset.
  spawn:[1600-49,-5]});
const ROOT=new URL('../assets/beverly-hills-hotel/',import.meta.url);
// The whole model, roads included (x 1365–1642, z −96–164), so the place label holds everywhere on it.
export const containsBHH=p=>p.x>=BHH.x-236&&p.x<=BHH.x+42&&p.z>=-97&&p.z<=165;
// Surface grain in the street's manner (dream-street.js): speckled stucco, patched asphalt, lit lawn. Light grey maps,
// so each material keeps its own colour; box-projected UVs because the model's vertices are world-scale with no UVs.
let seed=9641;const R=()=>(seed=seed*16807%2147483647)/2147483647;
function grain(base,dark,light,n,size,extra){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,256,256);
  for(const [col,a,k] of [['#000',dark,n],['#fff',light,n*.8]]){g.fillStyle=col;for(let i=0;i<k;i++){g.globalAlpha=R()*a;g.fillRect(R()*256,R()*256,R()*size+.4,R()*size+.4);}}
  g.globalAlpha=1;extra?.(g);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function boxUV(geo,tile){
  const p=geo.attributes.position,n=geo.attributes.normal,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
    const [u,v]=ay>=ax&&ay>=az?[p.getX(i),p.getZ(i)]:ax>=az?[p.getZ(i),p.getY(i)]:[p.getX(i),p.getY(i)];
    uv[i*2]=u/tile;uv[i*2+1]=v/tile;
  }
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
}
function dress(root){
  const stucco=grain('#e9e4e2',.07,.08,16000,2,g=>{for(let i=0;i<10;i++){const x=R()*256,gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'rgba(70,40,40,.06)');gr.addColorStop(1,'rgba(70,40,40,0)');g.fillStyle=gr;g.fillRect(x,0,12+R()*40,256);}});
  const asphalt=grain('#d0d0d4',.22,.12,26000,1.8,g=>{for(let i=0;i<7;i++){const x=R()*256,y=R()*256,r=18+R()*40,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(0,0,0,.07)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}});
  const lawn=grain('#c9d6c2',.25,.2,9000,3.5);
  const looks={'Rose stucco':[stucco,3],'Champagne trim':[stucco,2],'Slate asphalt':[asphalt,5],'Valet charcoal':[asphalt,4],'Night garden':[lawn,5],'Palm bark':[stucco,.8]};
  root.traverse(o=>{
    const look=o.isMesh&&looks[o.material.name];if(!look)return;
    boxUV(o.geometry,look[1]);o.material.map=look[0];
    if(o.material.name==='Night garden')o.material.color.set('#3d5a3e');   // warmer, lighter lawn under the dusk sky
    o.material.needsUpdate=true;
  });
}
export function mountBHH(scene,world){
  let ready;
  const arrival=new T.Group();arrival.name='Beverly Hills Hotel / Sunset';arrival.position.set(BHH.x,0,BHH.z);scene.add(arrival);
  const pad=world.box(BHH.x-81,-.25,BHH.z-14,245,.35,164,world.walnut);
  // A small kerbside plaque beside the drive, out of the walking line.
  world.sign('9641 SUNSET BOULEVARD',BHH.x-62,1.45,-9.5,Math.PI/2,5);
  world.sign('MAP © OPENSTREETMAP CONTRIBUTORS',BHH.x-62,.82,-9.5,Math.PI/2,5);
  const credit=scene.children.at(-1);
  // Coarse collision follows the footprint edge; the building is deliberately not enterable yet.
  function boundary(points){
    for(let i=1;i<points.length;i++){
      const [ax,ay]=points[i-1],[bx,by]=points[i],n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/.82));
      for(let k=0;k<=n;k++){
        const x=BHH.x+ax+(bx-ax)*k/n,z=BHH.z-(ay+(by-ay)*k/n);
        world.colliders.push({minX:x-.48,maxX:x+.48,minZ:z-.48,maxZ:z+.48});
      }
    }
  }
  function load(){
    return ready ??= (async()=>{
      const [{GLTFLoader},data]=await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'),
        fetch(new URL('site-data.json?v=arrival1',ROOT)).then(r=>{if(!r.ok)throw Error('Hotel map not available');return r.json();}),
      ]);
      const asset=await new GLTFLoader().loadAsync(new URL('beverly-hills-hotel-arrival.glb?v=arrival1',ROOT).href);
      dress(asset.scene);arrival.add(asset.scene);pad.visible=false;
      boundary(data.ways['hotel-shell'].points);
      const [x,y]=data.staging.threshold;
      // No expensive moving lights: the dark arrival's stationary glow is on only at this destination.
      const light=new T.PointLight('#ffc18b',190,25,2);
      light.position.set(BHH.x+x+2,3.2,BHH.z-y+4);scene.add(light);
      credit.userData.source='https://www.openstreetmap.org/copyright';
      arrival.userData.ready=true;
      return true;
    })().catch(error=>{
      // Avoid unsafe movement into invisible geometry on failed asset load; teleport back via Atlas.
      ready=undefined;
      console.warn('Hotel arrival blockout did not load',error);
      return false;
    });
  }
  return {load,arrival};
}
