"""Chapter I release gate item 6 (polish) at phone size: nothing covers a subtitle, no keyboard letters on touch, one set of
letters per shop sign at dusk, the morning objective moves on, and the title card fits the screen.
    THREE_DIR=… python3 mall-world/tests/polish.py [url]"""
import asyncio, sys
import playthrough as P
from playthrough import start, at, step, chore, label, ARGS, BASE, check
from gate345 import QUIET, obj
from playwright.async_api import async_playwright
from wake_chores import do_wake
DAY = "try{localStorage.clear();localStorage.setItem('mw-view','first');localStorage.setItem('mw-seq',JSON.stringify(['collapse','firstlisten','door019']))}catch(e){}"
HIT = """([a,b])=>{const A=document.querySelector(a),B=document.querySelector(b);if(!A?.checkVisibility()||!B?.checkVisibility())return false;const r=A.getBoundingClientRect(),s=B.getBoundingClientRect();return r.left<s.right&&s.left<r.right&&r.top<s.bottom&&s.top<r.bottom}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS); errs = []; phone = {'width': 390, 'height': 844}
        pg = await start(b, BASE + '?debug', QUIET, errs); await pg.set_viewport_size(phone); hit = lambda x, y: pg.evaluate(HIT, [x, y])
        await at(pg, 872, 8); await pg.evaluate("__t.morning.say('You can stop looking for the way out now. I thought I was trying to leave.',90)"); await pg.wait_for_timeout(400)
        for q in ['#jump', '#use', '#zone', '#objective']: check(f'subtitle: clear of {q}', not await hit('#said span', q))
        await pg.evaluate("__t.sequences.play('firstlisten')"); await pg.wait_for_timeout(2400)
        check('title card: the subtitle fits the screen', await pg.evaluate("(()=>{const r=document.createRange();r.selectNodeContents(document.getElementById('seq-s'));const q=r.getBoundingClientRect();return q.width>0&&q.left>=0&&q.right<=innerWidth})()"))
        check('title card: clear of the skip line', not await hit('#seq div', '#seq em')); check('title card: touch wording', await pg.evaluate("document.querySelector('#seq em').textContent") == 'TAP TO SKIP')
        check('title card: no subtitle behind it', await pg.evaluate("getComputedStyle(document.getElementById('said')).visibility") == 'hidden'); await pg.evaluate("document.getElementById('seq').dispatchEvent(new Event('pointerdown'))"); await pg.wait_for_timeout(500)
        await pg.click('#quiet-menu'); await pg.wait_for_timeout(500)
        for x, y in [('#sig', '#objective'), ('#sig', '#dream-hud'), ('#objective', '#dream-hud'), ('#keys-btn', '#jump'), ('#deck-btn', '#jump'), ('#keys-btn', '#deck-btn')]: check(f'every control open: {x} clear of {y}', not await hit(x, y))
        left = await pg.evaluate("[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/ · [A-Z]$/.test(t))"); check('touch: no keyboard letters on buttons', not left, left); await pg.click('#quiet-menu')
        painted = "(()=>{const on=[];__t.scene.traverse(o=>{if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters.height===.62){let v=true;for(let n=o;n;n=n.parent)v&&=n.visible;if(v)on.push(o.material.blending)}});return on})()"
        check('street: painted signs before dusk', set(await pg.evaluate(painted)) == {1}, await pg.evaluate(painted)); await pg.evaluate("__t.bloom.patches[0].p=1"); await at(pg, 872, 8, 1500)
        check('street: dusk', await pg.evaluate("__t.street.dusk")); check('street: at dusk only the neon letters show', set(await pg.evaluate(painted)) == {2}, await pg.evaluate(painted)); await pg.context.close()
        pg = await start(b, BASE + '?morning&debug', DAY, errs); await pg.set_viewport_size(phone)
        check('morning: the four small things first (KT, 21 Dec)', (await obj(pg)).startswith('Morning.'), await obj(pg))
        await do_wake(pg); await pg.wait_for_timeout(500); check('morning: Astra\'s first line', (await obj(pg)).startswith('Boba first'), await obj(pg))
        await step(pg, 'morning: Boba out', 866, 4.3, 'Take Boba out'); await at(pg, 1300, 44.6); await at(pg, 885.5, 7.5); await step(pg, 'morning: home', 866, 6.1, 'Head home'); await pg.wait_for_timeout(400)
        check('morning: after Boba, coffee', (await obj(pg)).startswith('Coffee'), await obj(pg)); await chore(pg, 'morning: coffee', 'kettle', 868.5, -3.9); await pg.wait_for_timeout(400)
        check('morning: after coffee, the objective moves on (drones first: the trays)', 'three trays' in await obj(pg), await obj(pg)); check('no script errors', not errs, errs[:4]); await b.close()
    print(f"\n{'ALL PASSED' if not P.fails else str(len(P.fails)) + ' FAILED: ' + ', '.join(P.fails)}"); sys.exit(1 if P.fails else 0)
if __name__ == '__main__': asyncio.run(main())
