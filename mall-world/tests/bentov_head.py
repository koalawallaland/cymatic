"""The Head (Bentov lab, instrument 03), used by hand at phone and desktop size: taps, beats, the smoothed pulse, Bentov's route, a simulated
phone on the forehead, saving. Usage: python3 mall-world/tests/bentov_head.py [site-root-url]   (SHOTS=<dir>)"""
import os, sys
from playwright.sync_api import sync_playwright
ROOT, SHOTS = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8769/', os.environ.get('SHOTS')
MOVE = """()=>{let s=3;const r=()=>(s=s*16807%2147483647)/2147483647-.5,t0=performance.now();window.__mv=setInterval(()=>{const t=(performance.now()-t0)/1000,u=t%(60/66),e=new Event('devicemotion');e.accelerationIncludingGravity={x:r()*.01,y:r()*.01,z:9.8+.09*Math.exp(-u*9)*Math.sin(6.283*6*u)+r()*.01};dispatchEvent(e)},16)}"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, w, h in (('phone', 390, 844), ('desk', 1280, 900)):
        c = b.new_context(viewport=dict(width=w, height=h), has_touch=name == 'phone', device_scale_factor=2 if name == 'phone' else 1); pg = c.new_page(); errs = []; pg.add_init_script('if(window.DeviceMotionEvent)DeviceMotionEvent.requestPermission=undefined')
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
        pg.goto(ROOT + 'works/bentov-lab/?test#head'); S = '#inst-head '; pg.wait_for_selector(S); shot = lambda n, full=False: SHOTS and pg.screenshot(path=f'{SHOTS}/{name}-{n}.png', full_page=full)
        rd = lambda i, k=0: pg.locator(S + 'dl.read').nth(k).locator('dd').nth(i).inner_text(); button = lambda t: pg.locator(S + 'button', has_text=t).first
        pg.wait_for_timeout(1300); assert rd(0) == 'in 43 ms', rd(0); shot('open', True)
        for _ in range(12): button('Hear 1,000 more').click()
        pg.wait_for_timeout(200); n = 0
        while rd(2) != 'Clear' and n < 20: button('Hear 1,000 more').click(); n += 1; pg.wait_for_timeout(60)
        assert 'There it is' in pg.inner_text(S + '.say'); pg.locator(S + 'canvas').nth(1).scroll_into_view_if_needed(); pg.wait_for_timeout(200); shot('beats')
        button('Smooth the pulse away').click(); [button('Hear 1,000 more').click() for _ in range(12)]; pg.wait_for_timeout(200); assert rd(2) != 'Clear' and rd(3) == 'none would do', (rd(2), rd(3)); button('Smooth the pulse away').click()
        button('A mouse').click(); pg.wait_for_timeout(200); assert rd(0) == 'in 10 ms'; button('You').click()
        tap = button('Tap along'); tap.scroll_into_view_if_needed(); [(tap.click(), pg.wait_for_timeout(700)) for _ in range(7)]; assert 'beats at your pace' in pg.inner_text(S + '.say'), pg.inner_text(S + '.say')
        button('Bentov, 1970s').click(); pg.wait_for_timeout(500); assert rd(0, 1) == '214 m' and rd(1, 1).startswith('No, 714'), (rd(0, 1), rd(1, 1)); assert pg.locator(S + 'canvas').nth(1).evaluate('c=>{const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>230&&d[i+1]>190&&d[i+1]<235&&d[i+2]<160)n++;return n}') > 200, 'the gold curve is missing'; shot('old', True)
        button('Where the head rings').click(); pg.wait_for_timeout(500); assert rd(1, 1) == 'Yes', rd(1, 1); pg.locator(S + 'canvas').first.scroll_into_view_if_needed(); shot('ring')
        button('Save this result').click(); button('Found in 2024').click()
        if name == 'phone':
            pg.evaluate(MOVE); button('Does your head move').click(); pg.wait_for_timeout(15000); shot('record'); pg.wait_for_function("document.querySelector('#inst-head .say').textContent.startsWith('Yes.')", timeout=40000); assert ' 6' in pg.inner_text(S + '.say'); print(pg.inner_text(S + '.say')); button('Save this result').click()
        kinds = pg.evaluate("Object.values(localStorage).join('').match(/Head (motion|at one pace)/g)"); assert kinds, 'nothing saved'
        wide = pg.evaluate('document.documentElement.scrollWidth-innerWidth'); assert wide <= 0, wide
        for i in ('pendulum', 'heart', 'chamber', 'gateway', 'time', 'archive'): pg.evaluate(f"location.hash='{i}'"); pg.wait_for_selector(f'#inst-{i}:not([hidden])')
        assert pg.locator('#inst-archive button', has_text='instrument 3').count() == 5; assert not errs, errs; print('PASS', name, sorted(set(kinds)), flush=True); c.close()
    b.close()
