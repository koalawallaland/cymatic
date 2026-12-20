"""Headless playtest of the Backrooms: arrive from a real place, walk, pick up a receipt, go down, meet the Watcher, find
an EXIT. Run from the repo root with a server on 8769: THREE_DIR=/path/to/node_modules python3 mall-world/tests/backrooms.py
SIZES (phone,desk) narrows it. Screenshots go to OUT (default /tmp/backrooms-shots)."""
import asyncio, os, re, sys
from playwright.async_api import async_playwright

NM = os.environ.get('NODE_MODULES') or os.environ.get('THREE_DIR')
OUT = os.environ.get('OUT', '/tmp/backrooms-shots')
SIZES = {'phone': (390, 844), 'desk': (1280, 720)}
SIZES = {k: v for k, v in SIZES.items() if k in os.environ.get('SIZES', 'phone,desk').split(',')}
fails = []
def C(name, ok, info=''):
    print(('ok   ' if ok else 'FAIL ') + name + (f'  [{info}]' if info != '' else '')); ok or fails.append(name)
async def local(route):
    m = re.search(r'npm/(three|postprocessing)@[^/]+/(.*)$', route.request.url.split('?')[0])
    if not m: return await route.continue_()
    await route.fulfill(path=f'{NM}/{m[1]}/{m[2]}', content_type='text/javascript', headers={'access-control-allow-origin': '*'})

async def run(b, tag, size):
    pg = await b.new_page(viewport={'width': size[0], 'height': size[1]}, has_touch=tag == 'phone')
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    if NM: await pg.route('**/cdn.jsdelivr.net/**', local)
    await pg.add_init_script('try{localStorage.clear()}catch(e){}')
    await pg.goto('http://127.0.0.1:8769/mall-world/backrooms.html?debug&from=shibuya')
    await pg.wait_for_function('window.__br', timeout=120000)
    C(f'{tag} title names where you came from', 'Shibuya' in await pg.inner_text('#fromName'))
    C(f'{tag} go back returns to that place', (await pg.get_attribute('#wake', 'href')).endswith('a=shibuya'))
    await pg.click('#start'); await pg.evaluate('__br.step(3)'); await pg.wait_for_timeout(1500)
    await pg.screenshot(path=f'{OUT}/{tag}-1-arrive.jpg', type='jpeg', quality=78, timeout=90000)
    C(f'{tag} rooms are built around you', await pg.evaluate('__br.chunks()') >= 9)
    # walk a long way: rooms keep coming, walls stop you
    await pg.evaluate("__br.keys.add('KeyW')"); await pg.evaluate('__br.step(240, 1/30)'); await pg.evaluate("__br.keys.delete('KeyW')")
    moved = await pg.evaluate('Math.hypot(__br.me.x-2, __br.me.z-2)')
    C(f'{tag} you can walk', moved > 3, round(moved, 1))
    # a receipt: find one nearby and pick it up
    rid = await pg.evaluate('''(()=>{const B=__br.B; for(let r=0;r<6;r++) for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++){const it=B.itemsOf(__br.st().seed,0,i,j).find(x=>x.kind==='receipt'); if(it){__br.place(it.x+.4,it.z); __br.step(1); return it.id;}} return null})()''')
    C(f'{tag} a receipt is in reach', rid and (await pg.evaluate('__br.near()?.kind')) == 'receipt', rid)
    if tag == 'phone': await pg.click('#use')
    else: await pg.keyboard.press('e')
    await pg.wait_for_timeout(200)
    C(f'{tag} the receipt card opens', await pg.is_visible('#receipt') and len(await pg.inner_text('#rStore')) > 3)
    await pg.screenshot(path=f'{OUT}/{tag}-2-receipt.jpg', type='jpeg', quality=78, timeout=90000)
    await pg.click('#receipt [data-close]')
    C(f'{tag} the receipt is kept', rid in await pg.evaluate('__br.st().receipts'))
    # stairs down
    ok = await pg.evaluate('''(()=>{const B=__br.B; for(let r=1;r<9;r++) for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++){const it=B.itemsOf(__br.st().seed,0,i,j).find(x=>x.kind==='stairs'); if(it){__br.place(it.x,it.z+1.4); __br.step(1); return __br.near()?.kind==='stairs'}} return false})()''')
    C(f'{tag} stairs down are in reach', ok)
    await pg.evaluate('__br.use()'); await pg.evaluate('__br.step(3)'); await pg.wait_for_timeout(800)
    C(f'{tag} going down reaches Level 1', await pg.evaluate('__br.st().level') == 1)
    await pg.screenshot(path=f'{OUT}/{tag}-3-level1.jpg', type='jpeg', quality=78, timeout=90000)
    # the Watcher arrives and, unwatched, reaches you
    await pg.evaluate('__br.watcher.t = 999; __br.step(2)')
    C(f'{tag} the Watcher appears', await pg.evaluate('__br.watcher.on'))
    await pg.evaluate('(()=>{__br.watcher.x=__br.me.x+Math.sin(__br.me.yaw)*-6; __br.watcher.z=__br.me.z+Math.cos(__br.me.yaw)*-6; __br.step(1)})()')
    await pg.screenshot(path=f'{OUT}/{tag}-4-watcher.jpg', type='jpeg', quality=78, timeout=90000)
    await pg.evaluate('__br.look(__br.me.yaw + Math.PI); __br.step(240, 1/30)')
    try: await pg.wait_for_selector('#caughtCard', state='visible', timeout=20000)   # a fixed wait failed on slow software rendering
    except Exception: pass
    C(f'{tag} unwatched, it reaches you', await pg.is_visible('#caughtCard'))
    w = await pg.evaluate("JSON.parse(localStorage.getItem('mw-world')||'{}')")
    C(f'{tag} being caught raises Seen in the shared save', (w.get('seen') or 0) >= 25 and w.get('inv', {}).get('receipt') == 1, w.get('seen'))
    C(f'{tag} the Seen eye steps aside while a card is open', not await pg.is_visible('#mwEye'))
    C(f'{tag} waking up returns to the place', (await pg.get_attribute('#wakeUp', 'href')).endswith('a=shibuya'))
    await pg.click('#again'); await pg.evaluate('__br.step(2)')
    C(f'{tag} back in starts again at Level 0', await pg.evaluate('__br.st().level') == 0)
    C(f'{tag} the shared Seen eye is showing again', await pg.is_visible('#mwEye'))
    # an EXIT goes to a real place
    ok = await pg.evaluate('''(()=>{const B=__br.B; for(let r=2;r<10;r++) for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++){const it=B.itemsOf(__br.st().seed,0,i,j).find(x=>x.kind==='exit'); if(it){__br.place(it.x,it.z+1.6); __br.step(1); return __br.near()?.kind==='exit'}} return false})()''')
    C(f'{tag} an EXIT is in reach', ok)
    await pg.evaluate('__br.use()'); await pg.wait_for_timeout(200)
    href = await pg.get_attribute('#exitGo', 'href')
    C(f'{tag} the EXIT leads to a real place', await pg.is_visible('#exitCard') and ('district.html?a=' in href or href == 'hillsdale.html'), href)
    await pg.evaluate("document.getElementById('exitCard').hidden=true")
    # Level 3, the Dream Archive: stairs from Level 2 open its card; records come from the shared progress; water rises with Seen
    ok = await pg.evaluate('''(()=>{__br.setLevel(2); const B=__br.B; for(let r=1;r<12;r++) for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++){const it=B.itemsOf(__br.st().seed,2,i,j).find(x=>x.kind==='stairs'); if(it){__br.place(it.x,it.z+1.4); __br.step(1); return __br.near()?.kind==='stairs'}} return false})()''')
    C(f'{tag} stairs on Level 2 lead down', ok)
    await pg.evaluate('__br.use()'); await pg.evaluate('__br.step(3)'); await pg.wait_for_timeout(600)
    C(f'{tag} the Dream Archive opens with its card and credit', await pg.evaluate('__br.st().level') == 3 and await pg.is_visible('#archiveCard') and 'naomikatzart.com' in await pg.inner_html('#archiveCard'))
    await pg.click('#archiveCard [data-close]')
    recs = await pg.evaluate('__br.records().map(r=>[r.key,r.lit])')
    C(f'{tag} the archive holds the records, lit only when earned', dict(recs).get('receipts') is True and dict(recs).get('receiving') is False, recs)
    await pg.evaluate("__br.place(6,7); __br.look(Math.PI,0.02); __br.step(3)"); await pg.wait_for_timeout(500)
    # dark frames speak twice: on the first one read, and on another further in
    said = await pg.evaluate('''(()=>{const B=__br.B,s=__br.st().seed,lit=Object.fromEntries(__br.records().map(r=>[r.key,r.lit])),R=__br.records(),out=[];let first;
      for(let r=0;r<6;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(const f of B.archiveOf(s,i,j).frames){if(lit[R[f.n%R.length].key])continue; if(first&&Math.hypot(f.x-first.x,f.z-first.z)<B.DEEPER+3)continue; if(out.length>1)continue;
        first||=f; __br.place(f.x+f.face*.9,f.z); __br.step(12); out.push(document.getElementById('say').textContent); __br.step(170);} return out;})()''')
    # the line stays up for about 5 s while other frames go by, then clears
    held = await pg.evaluate('''(()=>{const B=__br.B,s=__br.st().seed,F=[];for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)F.push(...B.archiveOf(s,i,j).frames);
      const R=__br.records(),dark=F.find(f=>!R[f.n%R.length].lit),T=()=>document.getElementById('say').textContent,at=f=>__br.place(f.x+f.face*.9,f.z); __br.setLevel(3); at(dark); __br.step(12); const a=T(); let k=0;
      const go=n=>{for(let i=0;i<n;i++){if(i%30===0)at(F[k++%F.length]); __br.step(1,1/120);}}; go(360); const b=T(); go(600); return [a,b,T()];})()''')
    C(f'{tag} a dark-frame line can be read before it goes, at 120 frames a second', held[0] == held[1] != held[2] and held[0].startswith('The frames'), held)
    C(f'{tag} the first dark frame and a deeper one carry their lines', said == ['The frames were empty before you came.', 'Not every memory belongs to the person who carries it.'], said)
    await pg.evaluate("__br.place(6,7); __br.look(Math.PI,0.02); __br.step(3)")
    y = float(await pg.evaluate('__br.water().position.y'))
    C(f'{tag} the water stands at the depth Seen sets', abs(y - (.015 + min(100, w.get('seen') or 0) / 100 * .42)) < .05, y)
    await pg.screenshot(path=f'{OUT}/{tag}-6-archive.jpg', type='jpeg', quality=78, timeout=90000)
    if tag == 'phone': await pg.click('#mwEye')
    else: await pg.keyboard.press('KeyJ')
    await pg.wait_for_timeout(200)
    C(f'{tag} the eye opens a progress panel across the game', await pg.is_visible('#mwPanel') and 'Backrooms' in await pg.inner_text('#mwPanel'))
    await pg.screenshot(path=f'{OUT}/{tag}-5-progress.jpg', type='jpeg', quality=78, timeout=90000)
    C(f'{tag} no page errors', not errs, errs[:2])
    await pg.close()

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for tag, size in SIZES.items(): await run(b, tag, size)
        await b.close()
    print('all ok' if not fails else f'{len(fails)} failed'); sys.exit(1 if fails else 0)
asyncio.run(main())
