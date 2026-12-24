// dream-model-y.js — puts KT's real Model Y (../model-y.js) over the coded car in the walking game. Lights and the driver's door
// hinge are the coded car's own, so everything that already uses them keeps working. If the model can't load, nothing changes.
export async function dressModelY(car, { env = null, paint = null, plate = false } = {}) {
  try {
    const { loadModelY } = await import('../model-y.js?v=1'), M = await loadModelY({ env, envMapIntensity: .55, plate }), hinge = car.getObjectByName('driver-door'), handle = hinge?.getObjectByName('driver-handle');
    const skin = typeof paint === 'function' ? paint() : paint; if (skin) M.root.traverse(o => { if (o.isMesh && o.material === M.paint) o.material = skin; });
    car.traverse(o => { if (o.isMesh && !(o.material?.isMeshBasicMaterial && o.material.transparent)) o.visible = false; });   // the soft ground shadow stays
    if (hinge) { const d = M.door; d.position.set(d.position.x - hinge.position.x, d.position.y - hinge.position.y, d.position.z - hinge.position.z); d.name = 'door-skin'; const h2 = d.getObjectByName('driver-handle'); h2?.removeFromParent(); hinge.add(d); if (handle) handle.visible = false; }
    M.root.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); car.add(M.root); return M;
  } catch (e) { console.warn("KT's car kept its coded version:", e?.message ?? e); return null; }
}
