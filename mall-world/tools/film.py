"""Film Mall World with the frame-stepping clock (review-engine/film-time.js).

The page is opened with ?film, so game time only moves when we call __vclock.step(ms). Each frame:
step 1/30 s, screenshot. However slow the screenshot is, the footage plays back at real speed, so walk
cycles animate and nothing glides or stalls. Technique from thedudecommits' "how i make games #1".

    python3 mall-world/tools/film.py [out.mp4]          # films the default preview shot list
    THREE_DIR=…/node_modules/three python3 …             # offline: serve three/postprocessing/Rapier locally

Needs: a local server on :8769 at the repo root (python3 -m http.server 8769), Playwright, ffmpeg.
Shots are plain async functions (see PREVIEW below), so new trailers are a list of shots away.
"""
import asyncio, json, math, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'tests'))
import quest_log  # pointer-lock mock + CDN routing + start()
quest_log.BASE = os.environ.get('MW_BASE', 'http://localhost:8769/mall-world/')  # quest_log reads argv[1] as the base; ours is the output path
from playwright.async_api import async_playwright

FPS = 30
W, H = 1280, 720
WORK = '/tmp/mw-film/'
HIDE_HUD = '#quest-button,#quiet-menu,#said{opacity:0!important}'

class Film:
    def __init__(self, pg): self.pg, self.scenes, self.dir, self.n = pg, [], None, 0
    def scene(self, name, caption=None, sub=None):
        self.dir = os.path.join(WORK, '%02d-%s' % (len(self.scenes), name)); os.makedirs(self.dir, exist_ok=True)
        self.scenes.append((self.dir, caption, sub)); self.n = 0
    async def frames(self, seconds, every=None):
        """Advance the game `seconds` at FPS, screenshotting every frame. `every(i)` runs before each frame."""
        for i in range(round(seconds * FPS)):
            if every: await every(i)
            await self.pg.evaluate('__vclock.step(%f)' % (1000 / FPS))
            await self.pg.screenshot(path=os.path.join(self.dir, '%04d.jpg' % self.n), type='jpeg', quality=92); self.n += 1
    async def skip(self, seconds):
        await self.pg.evaluate('__vclock.advance(%f)' % (seconds * 1000))
    async def stand(self, x, z, yaw, pitch=0.0):
        await self.pg.evaluate("([x,z,yaw,p])=>{__t.player.stand();__t.player.pos.set(x,1.6,z);__t.player.vel.set(0,0,0);__t.player.yaw=yaw;__t.player.pitch=p;}", [x, z, yaw, pitch])
    async def walk(self, seconds, key='KeyW'):
        await self.pg.keyboard.down(key); await self.frames(seconds); await self.pg.keyboard.up(key)
    async def use(self):
        await self.pg.keyboard.press('KeyE')
    async def at(self, x, z, label, tries=90):
        """Stand at x,z and step frames until the action button offers `label` (the game only updates prompts on frames)."""
        await self.pg.evaluate("([x,z])=>{__t.player.stand();__t.player.pos.set(x,1.6,z);__t.player.vel.set(0,0,0)}", [x, z])
        for _ in range(tries):
            await self.pg.evaluate('__vclock.step(%f)' % (1000 / FPS))
            if await self.pg.evaluate("l=>!document.getElementById('use').hidden && document.getElementById('use').textContent.includes(l)", label): return
        raise RuntimeError('no prompt: ' + label)

async def open_game(browser, init=''):
    ctx, pg, errors = await quest_log.start(browser, "localStorage.setItem('mw-quiet','1');" + init, desktop=True)
    await pg.set_viewport_size({'width': W, 'height': H})
    await pg.goto(quest_log.BASE + '?debug&film', wait_until='domcontentloaded')
    await pg.wait_for_function('window.__vclock && document.getElementById("enter") && !document.getElementById("enter").disabled', polling=200, timeout=90000)
    await pg.click('#enter')
    await pg.wait_for_function('window.__t && __t.player.locked', polling=200, timeout=30000)
    await pg.add_style_tag(content=HIDE_HUD)
    f = Film(pg); await f.skip(2.5)
    return ctx, pg, errors, f

def render(film_scenes, out, title=None, end=None):
    """Caption each scene, encode one file per scene at the same settings, then join without re-encoding."""
    from PIL import Image, ImageDraw, ImageFont
    font = os.environ.get('FILM_FONT', '/tmp/fonts/fontsource-big-shoulders-stencil-display-5.3.0/package/files/big-shoulders-stencil-display-latin-700-normal.woff')
    F = lambda s: ImageFont.truetype(font, s) if os.path.exists(font) else ImageFont.load_default()
    enc = ['-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', str(FPS)]
    parts = []
    def card(lines, path, dur):
        img = Image.new('RGB', (W, H), (18, 10, 26)); d = ImageDraw.Draw(img); y = H // 2 - sum(s for _, s, _ in lines) // 2
        for t, s, c in lines: w = d.textlength(t, font=F(s)); d.text(((W - w) / 2, y), t, font=F(s), fill=c); y += s + 18
        img.save(path + '.jpg', quality=92)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', path + '.jpg', '-vf', 'format=yuv420p,loop=-1:1,trim=duration=%s,fade=t=in:st=0:d=0.3,fade=t=out:st=%s:d=0.3' % (dur, dur - .3)] + enc + [path + '.tmp.mp4'], check=True)
        os.rename(path + '.tmp.mp4', path + '.mp4'); parts.append(path + '.mp4')
    if title: card(title, WORK + 'title', 2.0)
    for d, cap, sub in film_scenes:
        for f in sorted(x for x in os.listdir(d) if x.endswith('.jpg')):
            if not cap: break
            img = Image.open(os.path.join(d, f)).convert('RGB'); g = ImageDraw.Draw(img)
            bb = g.textbbox((48, H - 150), cap, font=F(58)); g.rounded_rectangle((bb[0] - 16, bb[1] - 12, bb[2] + 16, bb[3] + 12 + (36 if sub else 0)), 12, fill=(26, 16, 36))
            g.text((48, H - 150), cap, font=F(58), fill=(255, 20, 147))
            if sub: g.text((48, bb[3] + 8), sub, font=F(26), fill=(216, 255, 62))
            img.save(os.path.join(d, f), quality=92)
        o = d + '.mp4'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', os.path.join(d, '%04d.jpg'), '-vf', 'fade=t=in:st=0:d=0.2'] + enc + [o + '.tmp.mp4'], check=True)
        os.rename(o + '.tmp.mp4', o); parts.append(o)
    if end: card(end, WORK + 'end', 2.0)
    with open(WORK + 'list.txt', 'w') as fh: fh.write(''.join("file '%s'\n" % p for p in parts))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', WORK + 'list.txt', '-c', 'copy', '-movflags', '+faststart', out + '.tmp.mp4'], check=True)
    os.rename(out + '.tmp.mp4', out)

# ---- the default shot list: the After Closing preview ----
PINK, LIME, LILAC = (255, 20, 147), (216, 255, 62), (230, 212, 247)
async def PREVIEW(browser):
    scenes = []
    tags = json.dumps({"tags": [{"k": "kt", "c": "hotpink", "p": [864.4, 1.6, 5.25], "n": [0, 0, 1], "r": .02, "s": 1}, {"k": "perception", "c": "chartreuse", "p": [871.2, 1.6, 5.25], "n": [0, 0, 1], "r": .03, "s": .9}, {"k": "ekoalat", "c": "lilac", "p": [873.4, 2.4, 5.25], "n": [0, 0, 1], "r": -.02, "s": .9}], "blind": [], "blindPaint": {}})
    ctx, pg, errors, f = await open_game(browser, "localStorage.setItem('mw-tags-v1',%s);localStorage.setItem('mw-tags-v1-pick','camgirls');" % json.dumps(tags))
    await f.at(866, 4.3, 'Take Boba out'); await quest_log.use(pg); await f.skip(3)
    f.scene('street', 'TAG THE WALLS', 'your stencils · hot pink · chartreuse · lilac')
    await f.stand(859.5, 7.0, -math.pi / 2 + .35, .05); await f.walk(3.2)
    f.scene('watcher', 'BLIND THE W4TCHERS', 'the watched watch back')
    await f.stand(866.8, 7.4, 0, .7); await f.frames(.6); await f.use(); await f.frames(2.4)
    f.scene('tag', 'WE ARE ALL CAM GIRLS')
    await f.stand(868.0, 6.7, 0, .02); await f.frames(.3); await f.use(); await f.frames(.6)
    await f.walk(1.4, 'KeyS')
    scenes += f.scenes; await ctx.close()
    ctx, pg, errors2, f = await open_game(browser, "localStorage.setItem('mw-opening',JSON.stringify({step:'parts',got:['inverter']}));")
    for _ in range(120):
        if await pg.evaluate("__t.morning.phase==='limbo'"): break
        await f.skip(.1)
    f.scene('scout', 'BEFRIEND DRONES IN LIMBO', 'scout · hauler · jammer')
    await f.stand(11.5, 12.3, math.pi / 2, 0); await f.walk(1.9)
    await pg.keyboard.press('KeyF'); await f.frames(1.6)
    f.scene('dronecam', 'DRONE CAM', 'see the mall from above')
    await pg.keyboard.press('KeyX'); await f.walk(2.2)
    scenes += f.scenes; await ctx.close()
    return scenes, errors + errors2

async def main(out):
    shutil.rmtree(WORK, ignore_errors=True); os.makedirs(WORK)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS)
        scenes, errors = await PREVIEW(b); await b.close()
    render(scenes, out, title=[('MALL WORLD', 150, PINK), ('AFTER CLOSING', 56, LIME)], end=[('MALL WORLD', 96, PINK), ('koalawallaland.github.io/cymatic', 40, LILAC)])
    print('wrote', out, 'page errors:', errors[:3])

if __name__ == '__main__':
    asyncio.run(main(sys.argv[1] if len(sys.argv) > 1 else os.path.abspath('mall-world-preview.mp4')))
