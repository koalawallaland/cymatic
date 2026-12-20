"""Boots Mall World and checks that every feature in ../features.json is still mounted.
A feature that vanishes between updates fails here. Usage: THREE_DIR=... python3 mall-world/tests/features.py [base-url]"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright
from playthrough import start, ARGS, FAST, BASE

REG = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'features.json')))['features']

async def main():
    errs, fails = [], []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARGS)
        for label, vp in (('phone', {'width': 390, 'height': 844}), ('desktop', {'width': 1440, 'height': 900})):
            pg = await start(b, BASE + '?debug', 'try{' + FAST + '}catch(e){}', errs)
            await pg.set_viewport_size(vp); await pg.wait_for_timeout(1500)
            for f in REG:
                if not f.get('check'): print(f"--   {f['id']}: {f.get('status', 'no check')}"); continue
                try: ok = await pg.evaluate(f"(()=>{{try{{return !!({f['check']})}}catch(e){{return false}}}})()")
                except Exception: ok = False
                if label == 'phone' or not ok: print(f"{'ok  ' if ok else 'FAIL'} {f['id']} ({label})")
                if not ok: fails.append(f"{f['id']}@{label}")
            await pg.close()
        await b.close()
    bad = [e for e in errs if 'favicon' not in e]
    print(f"\n{len(REG)} features, {len(fails)} missing, {len(bad)} script errors" + (': ' + ', '.join(fails) if fails else ''))
    if bad: print('\n'.join(bad[:5]))
    sys.exit(1 if fails or bad else 0)
if __name__ == '__main__': asyncio.run(main())
