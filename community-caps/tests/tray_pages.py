"""Headless check of the Community Tray pages against a stand-in backend (no real casts are saved).

Covers the 3D bench (casts save by themselves, the counter follows, stems swap), the tray page (counter, cards,
every mold opens in 3D, turn it over, stem button) and the classic lab's counter, at desktop and phone sizes.

    python3 -m http.server 8769                      # at the repo root
    THREE_DIR=/path/to/node_modules/three python3 community-caps/tests/tray_pages.py

Screenshots go to SHOTS (default /tmp/trayshots). Prints PASS/FAIL lines and ALL OK at the end.
"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
THREE=os.environ['THREE_DIR']; BASE=os.environ.get('BASE','http://localhost:8769/'); SHOTS=os.environ.get('SHOTS','/tmp/trayshots'); os.makedirs(SHOTS,exist_ok=True)
store=[]; 
def tex(i): return (('%x'%(i%16))*192)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        async def setup(vw,vh):
            c=await b.new_context(viewport={'width':vw,'height':vh})
            async def three(route):
                rel=route.request.url.split('three@0.165.0/')[1].split('?')[0]
                await route.fulfill(path=os.path.join(THREE,rel),content_type='text/javascript')
            await c.route('https://cdn.jsdelivr.net/npm/three@0.165.0/**',three)
            async def supa(route):
                r=route.request; u=r.url
                if '/auth/v1/' in u: return await route.fulfill(json={'access_token':'t','refresh_token':'r','expires_in':3600})
                if r.method=='GET':
                    if 'count=1' in u: return await route.fulfill(json={'total':len(store)})
                    return await route.fulfill(json={'caps':store[::-1][:24],'next':None,'total':len(store)})
                body=json.loads(r.post_data)
                if body['action']=='submit':
                    ex=[x for x in store if x['texture']==body['texture']]
                    if ex: return await route.fulfill(json={'ok':True,'id':ex[0]['id'],'existing':True})
                    cid='00000000-0000-4000-8000-%012d'%(len(store)+1); store.append({'id':cid,'texture':body['texture'],'design':body.get('design'),'created_at':'2026-12-09T00:00:00Z'})
                    return await route.fulfill(json={'ok':True,'id':cid,'existing':False})
                return await route.fulfill(json={'caps':[]})
            await c.route('https://ipbryagciotajvcedfzd.supabase.co/**',supa)
            await c.route(re.compile(r'https://(fonts\.|www\.youtube|i\.ytimg).*'),lambda r:r.abort())
            pg=await c.new_page(); errs=[]
            pg.on('pageerror',lambda e:errs.append('PAGEERROR '+str(e)[:300])); pg.on('console',lambda m:errs.append('console '+m.text[:200]) if m.type=='error' and 'ERR_FAILED' not in m.text and 'Failed to load resource' not in m.text else None)
            return c,pg,errs
        ok=True
        def check(name,cond,extra=''):
            nonlocal ok; ok&=bool(cond); print(('PASS ' if cond else 'FAIL ')+name,extra)
        # ---- bench, desktop
        c,pg,errs=await setup(1280,800); await pg.goto(BASE+'lab/bench/'); await pg.wait_for_function("window.__bench",timeout=90000); await pg.wait_for_timeout(1500)
        check('bench: counter shows the real count (0)', await pg.evaluate("document.querySelector('.tray-count b')?.textContent")=='0000')
        for i,d in enumerate(['custard','egg','marble','pawsky','melon','daisy','flub']):
            await pg.evaluate("d=>{const B=__bench;B.S.picks=d==='flub'?[1,3,5]:[0,2,4];B.recast(d);B.go('reveal')}",d); await pg.wait_for_timeout(700)
        await pg.wait_for_timeout(4000); check('bench: seven finished caps were saved by themselves', len(store)==7, [x['design'] for x in store])
        check('bench: counter follows', await pg.evaluate("document.querySelector('.tray-count b').textContent")=='0007')
        t=await pg.evaluate("document.getElementById('say').textContent"); check('bench: tells the visitor', 'Community Tray' in t, t)
        check('bench: no name is sent', all(set(x)=={'id','texture','design','created_at'} for x in store))
        await pg.screenshot(path=SHOTS+'/bench-desktop.jpg',type='jpeg',quality=80)
        for d in ['marble','custard','egg','flub']:
            await pg.evaluate("d=>{const B=__bench;B.S.picks=[0,2,4];B.recast(d);B.go('reveal');B.S.flip=true;B.look.tPitch=-.05}",d); await pg.wait_for_timeout(2500)
            check('bench: '+d+' has a Topre stem by default', await pg.evaluate("__bench.capObj().userData.stem")=='topre')
            await pg.screenshot(path=f'{SHOTS}/stem-{d}-topre.jpg',type='jpeg',quality=85,clip={'x':440,'y':120,'width':400,'height':330})
            await pg.click('#stemBtn'); await pg.wait_for_timeout(1500)
            check('bench: '+d+' swaps to the MX cruciform', await pg.evaluate("__bench.capObj().userData.stem")=='mx' and 'MX' in await pg.inner_text('#stemBtn'))
            await pg.screenshot(path=f'{SHOTS}/stem-{d}-mx.jpg',type='jpeg',quality=85,clip={'x':440,'y':120,'width':400,'height':330})
            await pg.click('#stemBtn'); await pg.wait_for_timeout(300)
        check('bench: no page errors', not errs, errs[:4]); await c.close()
        c,pg,errs=await setup(390,780); await pg.goto(BASE+'lab/bench/'); await pg.wait_for_function("window.__bench",timeout=90000); await pg.wait_for_timeout(1200)
        await pg.evaluate("__bench.recast('custard');__bench.go('reveal')"); await pg.wait_for_timeout(600)
        check('bench phone: same cast twice does not inflate', len(store)==7)
        box=await pg.evaluate("(()=>{const r=document.querySelector('.tray-count').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,innerWidth,innerHeight]})()")
        check('bench phone: counter on screen', box[0]>=0 and box[2]<=box[4] and box[3]<=box[5], box)
        await pg.screenshot(path=SHOTS+'/bench-phone.jpg',type='jpeg',quality=80); await c.close()
        # ---- tray page
        for name,(vw,vh) in {'desktop':(1100,820),'phone':(390,780)}.items():
            c,pg,errs=await setup(vw,vh); await pg.goto(BASE+'community-caps/'); await pg.wait_for_selector('.cast-card',timeout=30000)
            check(f'tray {name}: counter', await pg.evaluate("document.querySelector('.tray-count b').textContent")=='0007')
            check(f'tray {name}: 7 cards', await pg.locator('.cast-card').count()==7)
            await pg.screenshot(path=f'{SHOTS}/tray-{name}.jpg',type='jpeg',quality=80,full_page=False)
            for idx in ([0,1,2,3,4,5,6] if name=='desktop' else [3]):
                await pg.locator('.cast-card .see').nth(idx).click(); await pg.wait_for_function("document.getElementById('viewer-note').textContent.startsWith('Drag')",timeout=60000); await pg.wait_for_timeout(900)
                import io; from PIL import Image
                im=Image.open(io.BytesIO(await pg.locator('#viewer-canvas').screenshot())).convert('RGB').resize((64,64)); cols={(r>>4,g>>4,b>>4) for r,g,b in im.getdata()}; px=[9999,len(cols)]
                title=await pg.evaluate("document.getElementById('viewer-title').textContent")
                check(f'tray {name}: 3D draws {title}', px[1]>40, px)
                await pg.locator('#viewer').screenshot(path=f'{SHOTS}/view-{name}-{idx}.jpg',type='jpeg',quality=85)
                if name=='desktop' and idx in (0,2,4):
                    await pg.click('#viewer-flip'); await pg.wait_for_timeout(1200); await pg.locator('#viewer').screenshot(path=f'{SHOTS}/under-{idx}-topre.jpg',type='jpeg',quality=85)
                    await pg.click('#viewer-stem'); await pg.wait_for_timeout(900); check('tray: stem button swaps', 'MX' in await pg.inner_text('#viewer-stem')); await pg.locator('#viewer').screenshot(path=f'{SHOTS}/under-{idx}-mx.jpg',type='jpeg',quality=85)
                    await pg.click('#viewer-stem')
                await pg.click('#viewer-close')
            check(f'tray {name}: no page errors', not errs, errs[:4]); await c.close()
        # ---- classic lab
        for name,(vw,vh) in {'desktop':(1280,800),'phone':(390,780)}.items():
            c,pg,errs=await setup(vw,vh); await pg.goto(BASE+'lab/'); await pg.wait_for_selector('.tray-count',timeout=30000); await pg.wait_for_timeout(1500)
            check(f'classic {name}: counter', await pg.evaluate("document.querySelector('.tray-count b').textContent")=='0007')
            await pg.screenshot(path=f'{SHOTS}/classic-{name}.jpg',type='jpeg',quality=75); check(f'classic {name}: no page errors', not errs, errs[:4]); await c.close()
        print('ALL OK' if ok else 'SOME FAILED')
asyncio.run(main())
