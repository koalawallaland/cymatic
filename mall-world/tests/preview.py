"""Play the public preview in the real Mall World engine.

Serve the repo root and pass the full mall-world/ URL or the port.
Set DESKTOP=1 for keys; defaults to phone viewport and on-screen steering.
Set AUTO_FLY=1 to test autopilot and keyboard override.
CHROMIUM and THREE_DIR optionally point to local browser and Three.js packages.
"""
from playwright.sync_api import sync_playwright, expect
import re,os,sys
from pathlib import Path
root=sys.argv[1] if len(sys.argv)>1 else '8769'
if root.isdecimal():root=f'http://localhost:{root}/mall-world/'
root=root.rstrip('/')+'/'
three_dir=os.environ.get('THREE_DIR')
def route(r):
 path=re.search(r'three@[^/]+/(.*)$',r.request.url).group(1).split('?')[0]
 r.fulfill(path=str(Path(three_dir)/path),content_type='text/javascript')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM'),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
 for mobile in ([False] if os.getenv('DESKTOP') else [True]):
  ctx=b.new_context(viewport={'width':390 if mobile else 1240,'height':844},is_mobile=mobile,has_touch=mobile,reduced_motion='reduce')
  if three_dir:ctx.route(re.compile('three@'),route)
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(root+'preview.html?debug&fx=0',wait_until='domcontentloaded')
  assert page.title()=='After Closing · preview'
  page.get_by_role('button',name='Go to the balcony').click(timeout=35000)
  pilot=page.locator('#wilshire-flight')
  assert pilot.is_visible()
  page.wait_for_function("__t.wilshire.state==='ready'",timeout=30000)
  assert page.evaluate("__t.scene.getObjectByName('KT Meshy scout · Wilshire').visible && __t.street.dusk && !__t.modes.pixel && document.querySelectorAll('#view canvas').length===1")
  if os.getenv('BALCONY_SCREENSHOT'):page.screenshot(path=os.environ['BALCONY_SCREENSHOT'])
  auto_fly=bool(os.getenv('AUTO_FLY'))
  if auto_fly:
   auto=pilot.locator('[data-flight=auto]')
   (auto.tap if mobile else auto.click)()
   expect(auto).to_have_attribute("aria-pressed","true")
   page.keyboard.press('ArrowLeft')
   expect(auto).to_have_attribute("aria-pressed","false")
   assert page.evaluate('__t.wilshire.state==="air"')
   # The Stop control also hands a running flight back to the player.
   (auto.tap if mobile else auto.click)()
   (auto.tap if mobile else auto.click)()
   expect(auto).to_have_attribute("aria-pressed","false")
   (auto.tap if mobile else auto.click)()
   page.wait_for_function('__t.wilshire.blackout',timeout=25000)
  else:
   pilot.locator('[data-flight=launch]').click()
   def steer(k,predicate):
    if mobile:
     button=pilot.locator('[data-move='+{'w':'up','s':'down','a':'left','d':'right'}[k]+']')
     box=button.bounding_box()
     page.mouse.move(box['x']+15,box['y']+15);page.mouse.down()
    else:page.keyboard.down(k)
    try:page.wait_for_function(predicate,timeout=20000)
    finally:
     if mobile:page.mouse.up()
     else:page.keyboard.up(k)
   steer('w','__t.wilshire.lightPosition.x>=880')
   steer('d','__t.wilshire.lightPosition.z>=11.65')
   if os.getenv('AIR_SCREENSHOT'):page.screenshot(path=os.environ['AIR_SCREENSHOT'])
   pilot.locator('[data-flight=scan]').click()
   assert page.evaluate('__t.wilshire.blackout && __t.wilshire.state==="air"')
   assert not page.locator('#preview-end').is_visible()
   steer('s','__t.wilshire.lightPosition.x<=864.2')
   steer('a','__t.wilshire.lightPosition.z<=7.62')
   pilot.locator('[data-flight=land]').click()
  page.get_by_role('heading',name='More soon.').wait_for(timeout=20000)
  assert page.evaluate("!localStorage.getItem('mw-opening') && !localStorage.getItem('mw-eyes-above-survey-v1') && __t.wilshire.state==='done'")
  assert not errors,errors
  assert page.url.endswith('preview.html?debug&fx=0')
  print('PASS', 'phone viewport + pointer controls' if mobile else 'desktop + keyboard','actual scene, takeoff, '+('auto-fly and cancel' if auto_fly else 'manual steering')+', scan, blackout, landing, ending and no game save',flush=True)
  ctx.close()
 b.close()
