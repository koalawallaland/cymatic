"""Shared Dream Map, at its actual Mall World browser entry.
Serve repo root; set THREE_DIR to the pinned Three.js folder if CDN is unavailable.
Optional CHROMIUM and MAP_SCREENSHOT environment variables.
"""
import asyncio, os, re
from pathlib import Path
from playwright.async_api import async_playwright
from playthrough import BASE, ARGS, FAST, THREE_DIR

async def run():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=ARGS)
        for mobile in (True, False):
            size = {'width':390,'height':844} if mobile else {'width':1040,'height':700}
            c = await browser.new_context(viewport=size, is_mobile=mobile, has_touch=mobile, ignore_https_errors=True)
            await c.add_init_script(FAST)
            if THREE_DIR:
                async def provide(r):
                    part = re.search(r'three@[^/]+/([^?]+)', r.request.url).group(1)
                    path = Path(THREE_DIR,part)
                    await r.fulfill(path=path,content_type='text/javascript') if path.exists() else await r.abort()
                await c.route(re.compile(r'three@'), provide)
            page = await c.new_page()
            errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
            await page.goto(BASE+'?debug',wait_until='domcontentloaded')
            async def action(s):
                item=page.locator(s)
                await (item.tap(timeout=60000) if mobile else item.click(timeout=60000))
            if mobile: await action('#shared-map-entry')
            else: await page.locator('#shared-map-entry').press('Enter')
            dlg=page.locator('#shared-dream-map')
            await dlg.wait_for(state='visible')
            assert 'You are here' in await dlg.inner_text()
            assert 'Toilet World' in await dlg.inner_text()
            assert 'KT’S ADDITION' in await dlg.inner_text()
            assert await page.locator('#shared-map-go').is_disabled(), 'cannot travel before entering'
            assert await dlg.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
            if mobile and FULL_SHOT: await page.screenshot(path=FULL_SHOT)
            if mobile: await action('#shared-map-close')
            else: await page.keyboard.press('Escape')
            await dlg.wait_for(state='hidden')
            assert await page.locator('#intro').is_visible(), 'closing intro map must not enter'
            await page.wait_for_function("window.__t && !document.getElementById('enter').disabled",timeout=120000)
            await action('#enter')
            await page.locator('#intro').wait_for(state='hidden')
            position=lambda:page.evaluate("__t.player.pos.x+'|'+__t.player.pos.z")
            before=await position()
            if mobile: await action('#shared-map-hud')
            else: await page.keyboard.press('y')
            await dlg.wait_for(state='visible')
            print(('touch' if mobile else 'keyboard')+': HUD map opened',flush=True)
            await action('[data-landmark=reports]')
            assert await page.locator('#shared-map-go').is_hidden()
            await action('#shared-map-close')
            await dlg.wait_for(state='hidden')
            assert before==await position(), 'closing must keep current coordinates'
            await page.locator('#intro').wait_for(state='hidden')
            if mobile: await action('#shared-map-hud')
            else: await page.keyboard.press('y')
            await action('[data-landmark=toilets]')
            await action('#shared-map-go')
            await page.wait_for_function("document.querySelector('#zone').textContent==='TOILET WORLD'",timeout=60000)
            assert await page.locator('#destination').input_value()=='toilets'
            if mobile: await action('#shared-map-hud')
            else: await page.keyboard.press('y')
            assert await page.locator('[data-landmark=toilets]').get_attribute('aria-current')=='location'
            await action('[data-landmark=tokyo]')
            assert (await page.locator('#shared-map-trail').get_attribute('href'))=='unreal/mushroom-trail/'
            assert (await page.locator('#shared-map-trail').get_attribute('target'))=='_blank'
            await action('[data-landmark=hotel]')
            await action('#shared-map-hotel')
            await page.wait_for_function("document.querySelector('#zone').textContent.includes('Beverly Hills Hotel')",timeout=60000)
            assert await page.locator('#destination').input_value()=='beverlyhillshotel'
            assert not errors, errors
            print('PASS '+('touch' if mobile else 'keyboard')+': intro, no early travel, closes in place, travel via game selector, marker updates',flush=True)
            await c.close()
        await browser.close()

FULL_SHOT=os.getenv('MAP_SCREENSHOT')
if __name__=='__main__': asyncio.run(run())

