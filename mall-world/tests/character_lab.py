"""Photographs every character in the same four lights, face and full body, so a change to one can be judged against the last.
The lights are the classic planes-of-the-head set: front, below, side and top, on neutral grey.
  python3 -m http.server 8769 (repo root), then THREE_DIR=<node_modules> python3 mall-world/tests/character_lab.py kt,sonny OUTDIR"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright
NM = os.environ['THREE_DIR']; WHO = sys.argv[1].split(',') if len(sys.argv) > 1 else ['kt', 'sonny', 'guard', 'boba', 'deer', 'reaper', 'babies', 'critters', 'glitch', 'guards']; OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/lab'
BASE = os.environ.get('BASE', 'http://localhost:8769/'); PAGE = """<!doctype html><body style="margin:0"><script type="importmap">{"imports":{"three":"/__nm/three/build/three.module.js","three/addons/":"/__nm/three/examples/jsm/","@mall/dream-glb":"/mall-world/review-engine/dream-glb.js"}}</script><script type="module">
import * as T from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const S = 384, R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(S * 4, S * 2); document.body.append(R.domElement); R.setScissorTest(true); R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const glb = async u => { const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); return l.loadAsync('/mall-world/models/' + u); };
const MAKE = {
  async kt() { const g = (await glb('kt.glb')).scene, { dressKT } = await import('/mall-world/review-engine/kt-look.js'); dressKT(g, { patch: true }); return { o: g, face: .885, zoom: .24 }; },
  async sonny() { const m = (await import('/mall-world/daycare-sonny.js')).createSonny(); await (m.ready ?? new Promise(r => setTimeout(r, 6000))); return { o: m.root ?? m.group ?? m, face: .8, zoom: .34 }; },
  async guard() { const { dressGuard } = await import('/mall-world/guard-look.js'); return { o: dressGuard(T, (await glb('guard.glb')).scene, window.OUTFIT || 'black'), face: .92, zoom: .24 }; },
  async guards() { const { dressGuard, OUTFITS } = await import('/mall-world/guard-look.js'), f = await glb('guard.glb'), { clone } = await import('three/addons/utils/SkeletonUtils.js'), g = new T.Group(); Object.keys(OUTFITS).forEach((k, i) => { const o = dressGuard(T, clone(f.scene), k); o.position.x = (i - 1.5) * .95; g.add(o); }); return { o: g, face: .82, zoom: .3 }; },
  async boba() { return { o: (await glb('boba.glb')).scene, face: .78, zoom: .5 }; },
  async deer() { const g = (await glb('deer.glb')).scene; g.rotation.y = -Math.PI / 2; return { o: g, face: .86, zoom: .3 }; },
  async reaper() { const m = (await import('/mall-world/reaper-angel.js')).makeReaperAngel(T, { still: true }); return { o: m.root ?? m.group ?? m, face: .5, zoom: .5 }; },
  async glitch() { const m = (await import('/mall-world/daycare-glitch.js')).createGlitch({ bow: '#ff8fbe', still: true }); m.update(0, .8, 0); return { o: m.root, face: .72, zoom: .6 }; },
  async guard() { const f = await glb('guard.glb'), g = f.scene; g.traverse(o => { if (o.isMesh) { const m = o.material; m.metalness = Math.min(.5, m.metalness); } }); return { o: g, face: .92, zoom: .24 }; },
  async boba() { const g = (await glb('boba.glb')).scene, { dressBoba } = await import('/mall-world/boba-look.js'); g.traverse(o => { if (o.isMesh) dressBoba(o); }); return { o: g, face: .78, zoom: .5 }; },
  async deer() { const g = (await glb('deer.glb')).scene; g.rotation.y = -Math.PI / 2; return { o: g, face: .86, zoom: .3 }; },
  async ghostdeer() { const m = await MAKE.deer(), { haunt, ghostShared } = await import('/mall-world/review-engine/shrine-ghost.js'); haunt(m.o, { shared: ghostShared(), eyeParent: m.o.getObjectByName('third_eye'), eyeSize: .05, motes: 0 }); return m; },   // the deer as the shrine shows it
  async reaper() { const m = (await import('/mall-world/reaper-angel.js')).makeReaperAngel(T, { still: true }); return { o: m.root ?? m.group ?? m, face: .5, zoom: .5 }; },
  async babies() { const B = await import('/mall-world/daycare-babies.js'), g = new T.Group(); B.ROSTER.slice(0, 13).forEach((s, i) => { const b = B.makeBaby(s); b.root.position.set((i % 5 - 2) * .62, 0, -Math.floor(i / 5) * .7); g.add(b.root); }); return { o: g, face: .3, zoom: .5 }; },
  async critters() { const C = await import('/mall-world/garden-critters.js'), g = new T.Group(); ['koala', 'pup', 'newt', 'bun'].forEach((kind, i) => { const c = C.createCritter({ id: i + 3, kind, name: 'x', love: 8, fly: .3, swim: .3, glow: .3, fluff: .5, hue: i / 4 }); (c.root ?? c.group ?? c).position.x = (i - 1.5) * 1.1; g.add(c.root ?? c.group ?? c); }); return { o: g, face: .5, zoom: .5 }; },
};
window.lab = async who => { const s = new T.Scene(), m = await MAKE[who](); s.add(m.o); m.o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(m.o), z = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()); m.o.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = !o.material.transparent; o.frustumCulled = false; } if (o.isLight) o.visible = false; });
  const H = Math.max(z.x, z.y), L = new T.DirectionalLight('#ffffff', 2.6), A = new T.HemisphereLight('#ffffff', '#b9b4c4', .55); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.bias = -.0006; L.shadow.normalBias = .01 * H; Object.assign(L.shadow.camera, { left: -H, right: H, top: H, bottom: -H, near: .01, far: H * 8 }); s.add(L, L.target, A); L.target.position.copy(c); s.background = new T.Color('#8d8d92');
  const D = { front: [.25, .35, 1], below: [0, -1, .55], side: [1, .12, .18], top: [0, 1, .28] }, cam = new T.PerspectiveCamera(24, 1, .01, 200); let i = 0;
  for (const k in D) { L.position.copy(c).addScaledVector(new T.Vector3(...D[k]).normalize(), H * 3); L.shadow.camera.updateProjectionMatrix();
    for (const [r, f] of [[1, 0], [0, 1]]) { const h = f ? H * m.zoom : H * 1.12, y = f ? b.min.y + z.y * m.face : c.y, d = h / 2 / Math.tan(12 * Math.PI / 180) + (f ? z.z / 2 : z.z / 2); cam.position.set(c.x + d * .12, y, c.z + d); cam.lookAt(c.x, y, c.z); R.setViewport(i * S, r ? S : 0, S, S); R.setScissor(i * S, r ? S : 0, S, S); R.render(s, cam); } i++; } return [z.x, z.y, z.z].map(v => +v.toFixed(2)); }; window.ok = 1;
</script>"""
async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for who in WHO:
            p = await b.new_page(viewport={'width': 1536, 'height': 768}); p.on('pageerror', lambda e: print('  page error', str(e)[:200])); p.on('console', lambda m: m.type == 'error' and print('  ', m.text[:200]))
            await p.route(re.compile('/__lab$'), lambda r: r.fulfill(body=PAGE, content_type='text/html'))
            async def nm(r):
                f = os.path.join(NM, r.request.url.split('/__nm/')[1].split('?')[0]); await r.fulfill(path=f, content_type='text/javascript')
            await p.route(re.compile('/__nm/'), nm); await p.goto(BASE + '__lab')
            try: await p.wait_for_function('window.ok', timeout=60000); print(who, await p.evaluate('w => lab(w)', who)); await p.screenshot(path=f'{OUT}/{who}.png')
            except Exception as e: print(who, 'FAILED', str(e)[:300])
            await p.close()
        await b.close()
asyncio.run(main())
