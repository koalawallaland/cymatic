"""The Resonance map's neon pass: tune to a real district and the sand flows onto its OpenStreetMap streets (amber
network, pink reach, gold rim, OSM credit); tune to a dream place and its figure stays a neon Chladni figure (no credit).
Desktop and phone (390x844), plus reduced motion. Screenshots go to SHOTS (default /tmp/atlas-shots).

    python3 -m http.server 8771 &            # at the repo root
    THREE_DIR=/tmp/pp/three python3 mall-world/tests/atlas_neon.py [http://localhost:8771/mall-world/]
"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8771/mall-world/'
THREE_DIR = os.environ.get('THREE_DIR')
SHOTS = os.environ.get('SHOTS', '/tmp/atlas-shots')
ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']
REAL, REAL_ID, DREAM = 'Real · Osaka · Umeda', 'osaka-umeda', 'Pink Shrine'

# Count neon pink and dark amber pixels on the plate.
SAMPLE = """() => { const c = document.getElementById('plate'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let pink = 0, amber = 0, white = 0;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], b = d[i + 2];
    if (r > 190 && g < 150 && b > 100 && r > b) pink++;
    else if (r > 80 && b < 80 && r > g * 1.2 && g > b * 1.3) amber++;
    else if (r > 235 && g > 220 && b > 225) white++; }
  return { pink, amber, white }; }"""


async def start(browser, phone, reduced=False):
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844} if phone else {'width': 1280, 'height': 800},
                                    has_touch=phone, is_mobile=phone, reduced_motion='reduce' if reduced else 'no-preference')
    if THREE_DIR:
        mods = os.path.dirname(THREE_DIR)
        async def route(r):
            m = re.search(r'cdn\.jsdelivr\.net/npm/((?:@[^/]+/)?[^@/]+)@[^/]+/(.*)$', r.request.url)
            p = m and os.path.join(THREE_DIR if m.group(1) == 'three' else os.path.join(mods, m.group(1)), m.group(2).split('?')[0])
            await (r.fulfill(path=p, content_type='text/javascript') if p and os.path.exists(p) else r.abort())
        await ctx.route(re.compile(r'cdn\.jsdelivr\.net/npm/'), route)
    pg = await ctx.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    await pg.goto(BASE + '?debug', wait_until='domcontentloaded')
    await pg.wait_for_function("window.__t && !document.getElementById('enter').disabled", timeout=120000)
    await pg.evaluate("document.getElementById('atlas-open').click()")
    await pg.wait_for_function("document.getElementById('atlas').open && document.getElementById('atlas').dataset.streets === 'loaded'", timeout=30000)
    await pg.evaluate("document.getElementById('atlas-sound').checked = false; document.getElementById('atlas-sound').dispatchEvent(new Event('change'))")
    return ctx, pg, errors


async def tune(pg, label, off=0, wait=2600):
    """Click a station's button (sets its pitch), then nudge the slider off by `off` Hz."""
    hz = await pg.evaluate("""([label, off]) => { const b = [...document.querySelectorAll('#atlas-grid button')].find(b => b.querySelector('span').firstChild.textContent === label);
      b.click(); if (off) { const t = document.getElementById('atlas-tune'); t.value = +t.value + off; t.dispatchEvent(new Event('input')); }
      return +document.getElementById('atlas-tune').value; }""", [label, off])
    await pg.wait_for_timeout(wait)
    return hz


async def visible(pg, sel, vh):
    box = await pg.locator(sel).bounding_box()
    return box is not None and box['y'] >= 0 and box['y'] + box['height'] <= vh, box


async def main():
    os.makedirs(SHOTS, exist_ok=True)
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=ARGS, executable_path=os.environ.get('CHROMIUM'))
        for phone in (False, True):
            tag = 'phone' if phone else 'desk'
            ctx, pg, errors = await start(browser, phone)
            # Mid-tune on the real district: sand on its way from the nodal lines to the streets.
            await tune(pg, REAL, off=4, wait=2000)
            await pg.screenshot(path=f'{SHOTS}/{tag}-umeda-mid.png')
            # In tune: streets drawn, reach spread, credit shown.
            await tune(pg, REAL, wait=3000)
            st = await pg.evaluate("({osm: document.getElementById('atlas').dataset.osm, credit: !document.getElementById('atlas-osm').hidden, go: !document.getElementById('go').disabled, place: document.getElementById('atlas-place').textContent})")
            px = await pg.evaluate(SAMPLE)
            await pg.screenshot(path=f'{SHOTS}/{tag}-umeda-in-tune.png')
            assert st['osm'] == REAL_ID and st['credit'] and st['go'], st
            assert st['place'] == 'Osaka · Umeda', st
            assert px['pink'] > 1500 and px['amber'] > 1500, px
            assert await pg.locator('#atlas-osm').is_visible()
            print(f'PASS {tag} Umeda in tune: streets drawn, OSM credit shown, pixels {px}', flush=True)
            # A dream place: neon figure, no credit.
            await tune(pg, DREAM, off=3, wait=1200)
            await pg.screenshot(path=f'{SHOTS}/{tag}-shrine-mid.png')
            await tune(pg, DREAM, wait=2200)
            st = await pg.evaluate("({osm: document.getElementById('atlas').dataset.osm, credit: !document.getElementById('atlas-osm').hidden, go: !document.getElementById('go').disabled})")
            px = await pg.evaluate(SAMPLE)
            await pg.screenshot(path=f'{SHOTS}/{tag}-shrine-in-tune.png')
            assert st == {'osm': '', 'credit': False, 'go': True}, st
            assert px['pink'] > 800, px
            print(f'PASS {tag} Pink Shrine in tune: neon figure, no OSM credit, pixels {px}', flush=True)
            if phone:
                await pg.evaluate("document.getElementById('atlas').scrollTop = 0")
                for sel in ('#go', '#atlas-tune'):
                    ok, box = await visible(pg, sel, 844); assert ok, (sel, box)
                print('PASS phone 390x844: Go and the slider are on screen', flush=True)
            # Go still travels (the dream place is in the same world).
            await pg.click('#go'); await pg.wait_for_function("!document.getElementById('atlas').open")
            assert not errors, errors
            await ctx.close()
        # Reduced motion: no sand, the figure and the streets crossfade.
        ctx, pg, errors = await start(browser, True, reduced=True)
        await tune(pg, REAL, off=3, wait=800)
        await pg.screenshot(path=f'{SHOTS}/phone-reduced-mid.png')
        await tune(pg, REAL, wait=1500)
        px = await pg.evaluate(SAMPLE); await pg.screenshot(path=f'{SHOTS}/phone-reduced-in-tune.png')
        assert px['pink'] > 1500 and px['amber'] > 1500, px
        assert await pg.locator('#atlas-osm').is_visible() and not errors, errors
        print(f'PASS reduced motion: crossfade to the streets, pixels {px}', flush=True)
        await ctx.close(); await browser.close()

asyncio.run(main())
