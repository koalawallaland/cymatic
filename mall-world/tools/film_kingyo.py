"""Films a walk through Kingyo Hall · 8F with the frame-stepping clock (see film.py).

Written 22 Dec 2026 for KT's preview of the new places. One scene per room: the 8F landing, the flower hall,
feeding the prism tank, the great lantern bowl changing its light, the bamboo spiral, the spider-lily room and
its door down to Lantern Tide.

    python3 -m http.server 8769                      # at the repo root
    THREE_DIR=/path/to/node_modules/three python3 mall-world/tools/film_kingyo.py

OUT sets the video path (default /tmp/kingyo-preview.mp4). A frame takes a second or two without a graphics
card, so the clip takes a while. Room positions are hall coordinates; the hall sits at x = GX.
"""
import asyncio, math, os, shutil, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', 'tests')]; sys.argv = [sys.argv[0]]
import film, quest_log
from playwright.async_api import async_playwright
OUT = os.environ.get('OUT', '/tmp/kingyo-preview.mp4'); STILLS = os.environ.get('STILLS')   # STILLS=1: a few frames a scene, no video, to check framing first
if STILLS: film.FPS = 1
GX = 2200
PINK, LIME, LILAC = (255, 20, 147), (216, 255, 62), (230, 212, 247)


def face(x, z, lx, lz):
    return math.atan2(-(lx - x), -(lz - z))


async def main():
    shutil.rmtree(film.WORK, ignore_errors=True); os.makedirs(film.WORK)
    async with async_playwright() as p:
        b = await p.chromium.launch(args=quest_log.ARGS)
        ctx, pg, errors, f = await film.open_game(b)
        await pg.add_style_tag(content='#objective,#use,#hint,[role=status]:not(#zone){opacity:0!important}')   # a clean frame: no quest line or action prompt
        await pg.evaluate("(()=>{const s=document.getElementById('destination');s.value='goldfish';s.dispatchEvent(new Event('change'))})()")
        for _ in range(600):
            if await pg.evaluate("!!(__t.kingyo && __t.kingyo.built && __t.kingyo.ready)"): break
            await f.skip(.1)
        await f.skip(1.5)

        f.scene('landing', 'KINGYO HALL · 8F', 'a goldfish museum at the top of the escalator')
        await f.stand(GX, 4.6, 0, .02); await f.walk(3.0)

        f.scene('flowers', 'THE FLOWER HALL', 'wisteria parts as you walk under it')
        await f.stand(GX, -3.5, 0, .22); await f.walk(3.5)

        f.scene('prism', 'FEED THE PRISM TANK', 'the school rushes the pellets')
        await f.stand(GX + 3.4, -32.2, face(3.4, -32.2, 0, -40), .1); await f.frames(.6); await f.use(); await f.frames(3.2)

        f.scene('bowl', 'THE GREAT LANTERN BOWL', 'tap it to change its light')
        await f.stand(GX + 2.0, -54.4, face(2.0, -54.4, 0, -58.5), .04); await f.frames(.6); await f.use(); await f.frames(1.4); await f.use(); await f.frames(1.4)

        f.scene('bamboo', 'THE BAMBOO SPIRAL', 'tanks hung at eye level')
        await f.stand(GX - .2, -70.0, face(-.2, -70.0, -1.2, -79), .05); await f.walk(3.2)

        f.scene('lilies', 'SPIDER LILIES', 'and a red door down to Lantern Tide')
        await f.stand(GX + 4.0, -104.0, face(4.0, -104.0, 7.62, -109.4), .0); await f.walk(1.6); await f.stand(GX + 5.6, -107.4, face(5.6, -107.4, 7.62, -109.4), .02); await f.frames(1.4)

        scenes = f.scenes; await ctx.close(); await b.close()
    if STILLS: print('stills in', film.WORK, 'page errors:', errors[:3]); return
    film.render(scenes, OUT, title=[('KINGYO HALL · 8F', 110, PINK), ('MALL WORLD · AFTER CLOSING', 44, LIME)],
                end=[('Inspired by Art Aquarium Museum GINZA', 44, LILAC), ('Hidetomo Kimura', 40, LILAC), ('koalawallaland.github.io/cymatic', 36, LIME)])
    print('wrote', OUT, 'page errors:', errors[:3])

if __name__ == '__main__':
    asyncio.run(main())
