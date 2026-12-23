"""Films a walk through Sky Node · 45F with the frame-stepping clock (see film.py).

Written 22 Dec 2026 for KT's preview of the new places: the lift counting up to 45, the lobby over the night city,
the panel wall, the control room sending a signal and something answering, the orb, the red corridor and the
window.

    python3 -m http.server 8769                      # at the repo root
    THREE_DIR=/path/to/node_modules/three python3 mall-world/tools/film_skynode.py

OUT sets the video path (default /tmp/skynode-preview.mp4); STILLS=1 takes a few frames a scene and no video, to
check framing first. Positions are Sky Node coordinates; the place sits at x = SX.
"""
import asyncio, math, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'tests')]; sys.argv = [sys.argv[0]]
import film, quest_log
from playwright.async_api import async_playwright
OUT = os.environ.get('OUT', '/tmp/skynode-preview.mp4'); STILLS = os.environ.get('STILLS')
if STILLS: film.FPS = 1
SX = 12000
PINK, LIME, LILAC = (255, 20, 147), (216, 255, 62), (230, 212, 247)


def look(x, z, lx, ly, lz):
    dx, dy, dz = lx - x, ly - 1.6, lz - z
    return math.atan2(-dx, -dz), max(-1.3, min(1.3, math.atan2(dy, math.hypot(dx, dz))))


async def until(f, cond, seconds):
    for _ in range(round(seconds * 10)):
        if await f.pg.evaluate(cond): return True
        await f.skip(.1)
    return False


async def main():
    shutil.rmtree(film.WORK, ignore_errors=True); os.makedirs(film.WORK)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS)
        ctx, pg, errors, f = await film.open_game(b)
        await pg.add_style_tag(content='#objective,#use,#hint{opacity:0!important}')   # a clean frame: no quest line or action prompt
        await pg.evaluate("(()=>{const s=document.getElementById('destination');s.value='skynode';s.dispatchEvent(new Event('change'))})()")
        await until(f, "!!(__t.skynode && __t.skynode.riding)", 60)

        f.scene('lift', 'SKY NODE · 45F', 'the lift counts up to a gallery 200 m over the city')
        await f.frames(4.0)
        await until(f, "__t.skynode.hall.lift.state==='open'", 60)
        await f.frames(1.6)

        f.scene('lobby', 'THE CITY BELOW')
        await f.stand(SX + 7, -3, *look(7, -3, 40, -25, -20)); await f.frames(2.6)

        f.scene('panels', 'THE PANEL WALL', 'every panel is a transmission')
        await f.stand(SX + 2.5, -17, *look(2.5, -17, -9, 4.2, -34)); await f.walk(3.0)

        f.scene('send', 'SEND A SIGNAL')
        await f.stand(SX, -55.9, *look(0, -55.9, 0, 1.0, -57)); await f.frames(.4); await f.use(); await f.frames(.8)
        await f.stand(SX + 3.2, -45.5, *look(3.2, -45.5, 0, 4.4, -58)); await f.frames(3.4)

        f.scene('answer', 'SOMETHING ANSWERS')
        await until(f, "__t.skynode.hall.control.st.replies>=1", 20)
        await f.stand(SX - 6.5, -46.5, *look(-6.5, -46.5, 0, 3.2, -60)); await f.frames(3.0)

        f.scene('orb', 'THE ORB', 'it wakes as you come near')
        await f.stand(SX, -79.0, *look(0, -79.0, 0, 4.4, -89.4)); await f.walk(2.6)

        f.scene('corridor', 'THE RED CORRIDOR')
        await f.stand(SX, -101.5, *look(0, -101.5, 0, 2.2, -134)); await f.walk(2.6)

        f.scene('window', '45F', 'the window over the night city')
        await f.stand(SX, -146.5, *look(0, -146.5, 0, -40, -260)); await f.frames(2.4)

        scenes = f.scenes; await ctx.close(); await b.close()
    if STILLS: print('stills in', film.WORK, 'page errors:', errors[:3]); return
    film.render(scenes, OUT, title=[('SKY NODE · 45F', 110, PINK), ('MALL WORLD · AFTER CLOSING', 44, LIME)],
                end=[("Inspired by YOSHIROTTEN's BEYOND EARTH", 44, LILAC), ('at TOKYO NODE', 40, LILAC), ('koalawallaland.github.io/cymatic', 36, LIME)])
    print('wrote', OUT, 'page errors:', errors[:3])

if __name__ == '__main__':
    asyncio.run(main())
