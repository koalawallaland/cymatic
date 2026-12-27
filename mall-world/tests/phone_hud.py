"""Phones and iPads: nothing sits on top of anything else, and ☰ opens one page instead of piling panels over KT.
Local server on 8769 at the repo root. NODE_MODULES=folder with npm's three and postprocessing. SHOTS=dir keeps pictures."""
import os, re
from playwright.sync_api import sync_playwright
NM, SHOTS = os.environ.get('NODE_MODULES'), os.environ.get('SHOTS'); URL = os.environ.get('BASE', 'http://127.0.0.1:8769/mall-world/') + '?debug'
def cdn(r):
    m = re.search(r'/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url); p = os.path.join(NM, m[1], m[2]) if NM and m else ''
    r.fulfill(path=p, content_type='application/javascript', headers={'access-control-allow-origin': '*'}) if os.path.exists(p) else r.continue_()
OVER = '''root=>{const seen=[...document.querySelectorAll('button,select,a,input,#sig,#dream-hud,#objective,#zone,#atmosphere,#chatwin,#mission,#field-stats,#move')].filter(e=>(root?e.closest(root):1)&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(e=>[e,e.getBoundingClientRect()]).filter(([e,r])=>r.width>4&&r.height>4&&(root||(r.top<innerHeight&&r.bottom>0)));
const n=e=>e.id||e.textContent.trim().slice(0,16),out=[];seen.forEach(([a,p],i)=>{if(p.left<-1||p.right>innerWidth+1||(!root&&(p.top<-1||p.bottom>innerHeight+1)))out.push(n(a)+' is off the screen');for(const [b,q] of seen.slice(i+1)){if(a.contains(b)||b.contains(a))continue;const w=Math.min(p.right,q.right)-Math.max(p.left,q.left),h=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(w>2&&h>2)out.push(n(a)+' over '+n(b))}});return out}'''
bad = []
def check(name, ok, got=''):
    print('ok  ' if ok else 'BAD ', name, '' if ok else got, flush=True)
    if not ok: bad.append(name)
SAVES = {'morning': '', 'limbo': "localStorage.setItem('mw-opening',JSON.stringify({step:'powered',got:[]}));"}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for tag, w, h, save in (('KT’s phone', 390, 600, 'morning'), ('small phone', 360, 560, 'limbo'), ('sideways', 844, 340, 'morning'), ('iPad', 820, 1080, 'limbo')):
        c = b.new_context(viewport={'width': w, 'height': h}, is_mobile=True, has_touch=True); c.route(re.compile('cdn.jsdelivr'), cdn)
        c.add_init_script("if(!localStorage.getItem('t')){localStorage.setItem('t',1);localStorage.setItem('mw-quiet','0');" + SAVES[save] + '}')   # the old pile-up, as her phone had saved it
        p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)[:200])); p.goto(URL); p.locator('#enter').click(timeout=170000); p.wait_for_function("!__t.wake?.active&&!__t.player.frozen", timeout=60000); p.wait_for_timeout(7000)
        shot = lambda k: SHOTS and p.screenshot(path=f"{SHOTS}/{tag.replace(' ', '-').replace('’', '')}-{k}.jpg", type='jpeg', quality=86)
        check(f'{tag}: an old saved pile-up is cleared', p.evaluate("document.body.classList.contains('mw-quiet')")); o = p.evaluate(OVER, None); check(f'{tag}: nothing overlaps while playing', not o, o); shot('play')
        p.locator('#quiet-menu').tap(); p.wait_for_timeout(500); check(f'{tag}: ☰ opens the page', p.locator('#all-panel').is_visible()); o = p.evaluate(OVER, '#all-panel'); check(f'{tag}: nothing overlaps on the page', not o, o)
        small = p.evaluate("[...document.querySelectorAll('#all-panel :is(button,select,a)')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().height<44).map(e=>e.id||e.textContent)"); check(f'{tag}: everything is big enough to tap', not small, small)
        for i in ('dream-hud', 'sig', 'hud', 'view-mode'): check(f'{tag}: the page has #{i}', p.locator(f'#all-panel #{i}').is_visible())
        shot('page'); p.evaluate("document.querySelector('#all-panel').scrollTop=9999"); shot('page-end'); check(f'{tag}: ✕ stays on top when scrolled', p.evaluate("(()=>{const r=document.querySelector('#all-panel [data-close]').getBoundingClientRect();return !!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-close]')})()")); check(f'{tag}: the extras switch only shows after the morning', p.locator('#all-panel .extras').is_visible() == (save == 'limbo')); check(f'{tag}: no Limbo mission in the morning', save == 'limbo' or not p.locator('#all-panel #mission').count())
        t = p.evaluate('__t.renderer.info.render.frame'); p.wait_for_timeout(900); check(f'{tag}: the world waits', p.evaluate('__t.renderer.info.render.frame') == t)
        p.locator('#all-panel [data-close]').tap(); p.wait_for_timeout(1500); check(f'{tag}: ✕ goes back to the clean view', not p.evaluate(OVER, None) and not p.locator('#all-panel').is_visible() and p.evaluate("document.getElementById('hud').parentElement===document.body&&!document.querySelector('#all-panel #sig')")); check(f'{tag}: the world goes on', p.evaluate('__t.renderer.info.render.frame') > t)
        push = lambda ty, dy: p.evaluate("([t,dy])=>{const e=document.getElementById('move'),r=e.getBoundingClientRect();e.setPointerCapture=()=>{};e.dispatchEvent(new PointerEvent(t,{pointerId:9,bubbles:true,clientX:r.x+r.width/2,clientY:r.y+r.height/2+dy}))}", [ty, dy])
        push('pointerdown', 0); push('pointermove', -45); walk = p.evaluate('__t.player.isRunning'); push('pointermove', -80); run = p.evaluate('__t.player.isRunning'); push('pointermove', -40); back = p.evaluate('__t.player.isRunning'); push('pointerup', 0); check(f'{tag}: the stick walks, runs past its edge, and walks again', [walk, run, back] == [False, True, False], [walk, run, back])
        p.locator('#quiet-menu').tap(); p.wait_for_timeout(300); p.locator('#dream-open').tap(); p.wait_for_timeout(500); check(f'{tag}: Field notes opens from the page', p.evaluate("document.querySelector('#dream-panel').open&&!document.querySelector('#all-panel').open")); p.locator('#dream-return').tap(); p.wait_for_timeout(300)
        p.locator('#quiet-menu').tap(); p.wait_for_timeout(300); p.locator('#all-panel #pause').tap(); p.wait_for_timeout(300); check(f'{tag}: Pause pauses', p.locator('#intro').is_visible())
        check(f'{tag}: no errors', not errs, errs); c.close()
    b.close()
print('all passed' if not bad else f'{len(bad)} failed'); assert not bad
