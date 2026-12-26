"""How hard a phone has to work: script time a frame, and whether crossing the mall makes the browser rebuild its materials.
Numbers are from a desktop processor with the drawing itself switched off, so they are a guard against big slips, not a phone's
real frame rate. Local server on 8769 at the repo root; NODE_MODULES=folder with npm's three and postprocessing."""
import os, re
from playwright.sync_api import sync_playwright
NM = os.environ.get('NODE_MODULES'); URL = os.environ.get('BASE', 'http://127.0.0.1:8769/mall-world/') + '?debug'
def cdn(r):
    m = re.search(r'/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url); p = os.path.join(NM, m[1], m[2]) if NM and m else ''
    r.fulfill(path=p, content_type='application/javascript', headers={'access-control-allow-origin': '*'}) if os.path.exists(p) else r.continue_()
HOOK = """(()=>{const P=WebGL2RenderingContext.prototype;window.__off=false;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const o=P[k];P[k]=function(...a){if(!window.__off)return o.apply(this,a)}}
const R=requestAnimationFrame.bind(window);window.__js=[];window.requestAnimationFrame=f=>R(t=>{const a=performance.now();f(t);__js.push(performance.now()-a)})})()"""
bad = []
def check(name, ok, got=''):
    print('ok  ' if ok else 'BAD ', name, got, flush=True)
    if not ok: bad.append(name)
SPOTS = [('home', None), ('street', (868, 8)), ('atrium', (0, 12)), ('food court', (0, -20)), ('street again', (868, 8))]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    c = b.new_context(viewport={'width': 390, 'height': 600}, is_mobile=True, has_touch=True, device_scale_factor=3); c.route(re.compile('cdn.jsdelivr'), cdn); c.add_init_script(HOOK)
    p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)[:200])); p.goto(URL); p.locator('#enter').click(timeout=170000); p.evaluate('()=>{__off=true}'); p.wait_for_timeout(9000)
    check('a phone starts at a picture size it can hold', p.evaluate('__t.polish.ratio') <= 1.5, p.evaluate('__t.polish.ratio')); progs = {}
    for name, at in SPOTS:
        if at: p.evaluate(f'()=>{{__t.player.pos.x={at[0]};__t.player.pos.z={at[1]};__t.player.vel.set(0,0,0);__t.player.yaw=0}}'); p.wait_for_timeout(3500)
        p.evaluate('()=>{__js.length=0}'); p.wait_for_timeout(3000); js = sorted(p.evaluate('__js')); mid, slow = js[len(js) // 2], js[int(len(js) * .95)]
        check(f'{name}: script time a frame', mid < 15 and slow < 60, f'{mid:.1f} ms, slowest in twenty {slow:.1f} ms'); check(f'{name}: always six lamps', p.evaluate('__t.polish.lamps') == 6, p.evaluate('__t.polish.lamps')); progs[name] = p.evaluate('__t.renderer.info.programs.length')
    p.evaluate('()=>{__t.player.pos.x=870;__t.player.pos.z=0}'); p.wait_for_timeout(1500)
    inside = p.evaluate("""()=>{const out=[];__t.scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh)return;for(let n=o;n;n=n.parent)if(!n.visible)return;const g=o.geometry;g.boundingBox||g.computeBoundingBox();const b=g.boundingBox.clone().applyMatrix4(o.matrixWorld),s=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z];
    if(s[1]>4&&Math.min(s[0],s[2])>2&&s[0]<60&&b.max.x>862.99&&b.min.x<877.01&&b.max.z>-4.9&&b.min.z<4.9&&b.min.y<3)out.push(b.min.toArray().concat(b.max.toArray()).map(v=>+v.toFixed(2)))});return out}""")
    check("no building stands in KT's apartment (it flickered through the walls)", not inside, inside)
    check('going back somewhere rebuilds nothing', progs['street again'] <= progs['food court'], progs); check('KT is drawn and nothing was left put aside', p.evaluate("__t.avatar.body.visible&&__t.scene.children.filter(o=>o.visible).length>50")); check('no errors', not errs, errs); b.close()
print('all passed' if not bad else f'{len(bad)} failed'); assert not bad
