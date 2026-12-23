"""KT's 21 Dec opening: radio, water purifier, garden and shoes come before Boba's walk.
Tests that start a fresh morning call do_wake(pg) to do the four the way a player does: walk up, press Use."""
WAKE = [('radio', 873.6, 2.2), ('purifier', 864.2, -1.55), ('garden', 864.2, -2.7), ('shoes', 864.6, 4.0)]

async def do_wake(pg):
    for task, x, z in WAKE:
        for _ in range(6):
            if await pg.evaluate(f"__t.morning.done.includes('{task}')"): break
            await pg.evaluate(f"(()=>{{__t.player.stand?.();__t.player.pos.x={x};__t.player.pos.z={z};__t.player.vel.set(0,0,0)}})()")
            await pg.wait_for_timeout(700)
            await pg.evaluate("document.getElementById('use').hidden||document.getElementById('use').click()")
            await pg.wait_for_timeout(350)
        assert await pg.evaluate(f"__t.morning.done.includes('{task}')"), f'wake chore not done: {task}'
