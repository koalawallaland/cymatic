"""Run with a local server on 8769. Exercise real entry without mouse capture."""
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for touch in (False, True):
        page = browser.new_page(viewport={'width':390,'height':844}, has_touch=touch)
        page.add_init_script("Element.prototype.requestPointerLock=()=>Promise.reject(new Error('denied'))")
        page.goto('http://127.0.0.1:8769/mall-world/?debug')
        page.locator('#enter').click(timeout=90000)
        if touch:
            expect(page.locator('#touch')).to_be_visible()
        else:
            page.wait_for_function('window.__t?.player.dragLook')
            yaw = page.evaluate('__t.player.yaw')
            page.mouse.move(180,400)
            assert page.evaluate('__t.player.yaw') == yaw
            page.mouse.down()
            page.mouse.move(240,400)
            page.mouse.up()
            assert page.evaluate('__t.player.yaw') != yaw
        expect(page.locator('#obj-text')).to_have_text('Boba first. Then coffee. Then everything else.')
        bar = page.locator('#quiet-bar').bounding_box()
        assert bar['y'] + bar['height'] < page.locator('#objective').bounding_box()['y']
        page.locator('#quest-button').click()
        expect(page.locator('#quest-current')).to_have_text(page.locator('#obj-text').text_content())
        page.get_by_role('button', name='Return to world').click()
        if not touch:
            page.wait_for_function('__t.player.dragLook')
            page.keyboard.press('Escape')
            expect(page.locator('#intro')).to_be_visible()
        page.close()
    browser.close()
