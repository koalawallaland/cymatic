"""Plays The Balcony through its real buttons, start to finish, at phone and desktop size.
Serve the repo root on 8769 first. SHOTS=folder keeps pictures."""
import asyncio, os, sys
from playwright.async_api import async_playwright
BASE = os.environ.get('BASE', 'http://127.0.0.1:8769/mall-world/balcony.html'); SHOTS = os.environ.get('SHOTS')
PLAN = """async () => { const G = await import('./balcony-game.js?v=1'), s = window.__b.state, g = G.gear(s); let best = null;
  for (const l of ['full','dim','off']) for (let m = 0; m <= 3; m += .5) { const t = G.setMake(G.setLights(s, l), m), f = G.forecast(t); if (f.cut || f.dry || f.short) continue; const v = {full:3,dim:1.2,off:0}[l] + Math.min(f.charge, g.cell*.6)*1.5/g.cell + Math.min(f.tank,2.5)*.6; if (!best || v > best[0]) best = [v, l, m]; }
  const a = G.ask(s), live = s.pods.slice(0, g.pods), want = a ? Object.entries(a.need).flatMap(([k,n]) => Array(Math.max(0, n - (s.pantry[k]??0) - live.filter(p => p?.crop === k).length)).fill(k)) : [];
  const spare = want.length ? live.map((p,i) => p && !a.need[p.crop] && !G.ripe(p) ? i : -1).filter(i => i >= 0) : [];
  return { lights: best?.[1] ?? 'dim', make: best?.[2] ?? .5, now: s.make, want, ripe: live.map((p,i) => G.ripe(p) ? i : -1).filter(i => i >= 0), empty: live.map((p,i) => p ? -1 : i).filter(i => i >= 0), spare, give: G.canGive(s), won: s.won, day: s.day, done: s.done, pods: g.pods }; }"""
async def play(b, name, w, h, touch):
    c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if touch else 1, has_touch=touch, is_mobile=touch); pg = await c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    async def shot(n):
        if SHOTS: await pg.screenshot(path=f'{SHOTS}/bal-{name}-{n}.jpg', type='jpeg', quality=80)
    await pg.goto(BASE, wait_until='load'); await pg.wait_for_selector('.pod'); await pg.wait_for_timeout(500); await shot('start')
    assert await pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'sideways scroll'
    small = await pg.evaluate("[...document.querySelectorAll('.bal button')].filter(b=>b.offsetParent&&(b.offsetHeight<44||b.offsetWidth<44)).map(b=>b.outerHTML.slice(0,80))"); assert not small, small
    await pg.click('[data-help]'); await pg.wait_for_timeout(300); await shot('help'); await pg.click('[data-shut]')
    if name == 'phone': await pg.emulate_media(reduced_motion='no-preference')
    seen = set(); days = 0
    while days < 90:
        q = await pg.evaluate(PLAN)
        if q['won']: break
        if q['done'] not in seen and q['done'] in (2, 4, 6, 7): seen.add(q['done']); await shot(f'shelf{q["done"]}')
        for i in q['ripe']: await pg.click(f'[data-pod="{i}"]')
        if q['ripe']: continue
        if q['give']:
            await pg.click('[data-give]'); await pg.wait_for_selector('.thanks')
            if q['done'] in (0, 7): await pg.wait_for_timeout(250); await shot(f'thanks{q["done"]}')
            await pg.click('.thanks [data-shut]'); continue
        if q['want'] and not q['empty'] and q['spare']: await pg.click(f'[data-pod="{q["spare"][0]}"]'); await pg.click('[data-pull]'); continue
        if q['want'] and q['empty']:
            await pg.click(f'[data-pod="{q["empty"][0]}"]')
            if days == 0 or q['done'] == 6 and 'seeds' not in seen: seen.add('seeds'); await pg.wait_for_timeout(250); await shot(f'seeds{q["done"]}')
            await pg.click(f'[data-seed="{q["want"][0]}"]'); continue
        await pg.click(f'[data-light="{q["lights"]}"]')
        d = round((q['make'] - q['now']) / .5)
        for _ in range(abs(d)): await pg.click(f'[data-make="{1 if d > 0 else -1}"]')
        if days == 1:
            await pg.click('[data-go]'); await pg.wait_for_timeout(700); await shot('noon'); await pg.wait_for_timeout(1050); await shot('night'); await pg.wait_for_function('!document.querySelector("[data-go]").disabled'); await pg.emulate_media(reduced_motion='reduce')
        else:
            await pg.click('[data-go]'); await pg.wait_for_function(f'window.__b.state.day==={q["day"] + 1}')
        days += 1
    end = await pg.evaluate('({...window.__b.state})'); assert end['won'] and end['won'] < 60, end
    await pg.click('[data-listen]'); await pg.wait_for_timeout(700); assert await pg.locator('.pod.sing').count() in (0, 1); await pg.click('[data-listen]')
    await pg.reload(); await pg.wait_for_selector('.pod'); assert (await pg.evaluate('window.__b.state.won')) == end['won'], 'save lost'; await shot('after')
    assert not errs, errs; print(f'PASS {name}: the long table on day {end["won"]}, {end["picked"]} harvests, saved and reopened, no page errors'); await c.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await play(b, 'phone', 390, 844, True); await play(b, 'desk', 1280, 800, False); await b.close()
if __name__ == '__main__': asyncio.run(main())
