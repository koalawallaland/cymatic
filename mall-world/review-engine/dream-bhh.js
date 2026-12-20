// A bounded external destination, separate from the fictional dream hotel.
// World placement is fictional (east of KT's lobby, clear of the Zeptoverse); local route geometry is real-scale, north-up OSM.
import * as T from 'three';
export const BHH = Object.freeze({key:'beverlyhillshotel',label:'Beverly Hills Hotel · Sunset Arrival',x:1600,z:0,yaw:Math.PI/2,
  // Arrive on the valet drive with the canopy ahead (OSM drive point 49 m in), not out on Sunset.
  spawn:[1600-49,-5]});
const ROOT=new URL('../assets/beverly-hills-hotel/',import.meta.url);
export const containsBHH=p=>p.x>=BHH.x-203&&p.x<=BHH.x+41&&p.z>=-95&&p.z<=66;
export function mountBHH(scene,world){
  let ready;
  const arrival=new T.Group();arrival.name='Beverly Hills Hotel / Sunset';arrival.position.set(BHH.x,0,BHH.z);scene.add(arrival);
  const pad=world.box(BHH.x-81,-.25,BHH.z-14,245,.35,164,world.walnut);
  // A small kerbside plaque beside the drive, out of the walking line.
  world.sign('9641 SUNSET BOULEVARD',BHH.x-62,1.1,-9.5,Math.PI/2,2.6);
  world.sign('MAP DATA © OPENSTREETMAP CONTRIBUTORS',BHH.x-62,.72,-9.5,Math.PI/2,2.6);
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
      arrival.add(asset.scene);pad.visible=false;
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
