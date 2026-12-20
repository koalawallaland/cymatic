// The same visual asset for the finished virtual bench kit and arcade scout.
const asset = new URL('../models/props/drone.glb', import.meta.url).href;
export async function loadScout(T, span) {
  const {GLTFLoader} = await import('three/addons/loaders/GLTFLoader.js');
  const gltf = await new GLTFLoader().loadAsync(asset);
  const model = gltf.scene, root = new T.Group();
  const bounds = new T.Box3().setFromObject(model);
  const center = bounds.getCenter(new T.Vector3());
  const size = bounds.getSize(new T.Vector3());
  const width = Math.max(size.x, size.z);
  if (!Number.isFinite(width) || width <= 0) {
    disposeScout(model);
    throw new Error('Scout model has invalid dimensions');
  }
  model.position.set(-center.x,-bounds.min.y,-center.z);
  root.add(model);
  root.scale.setScalar(span / width);
  return root;
}
export function disposeScout(root) {
  const geometries=new Set(), materials=new Set(), textures=new Set();
  root?.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    for(const m of (Array.isArray(o.material)?o.material:[o.material])){
      if(!m)continue;
      materials.add(m);
      for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
    }
  });
  geometries.forEach(g=>g.dispose());
  materials.forEach(m=>m.dispose());
  textures.forEach(t=>{t.dispose();t.source?.data?.close?.();});
}
