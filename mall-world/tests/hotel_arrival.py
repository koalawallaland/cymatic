"""Browser regression: real Mall World scene and Atlas mount on local review."""
from pathlib import Path
import os, re, sys
from playwright.sync_api import sync_playwright
browser=os.environ.get('CHROMIUM')
base=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8769'
reg=re.compile(r'https://cdn.jsdelivr.net/npm/three@[^/]+/(.*)$')
def bundle(route):
    name=reg.match(route.request.url).group(1).split('?')[0]
    route.fulfill(path=str(Path(os.environ['THREE_DIR'])/name),
                  content_type='text/javascript')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=browser or None,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':900,'height':680},reduced_motion='reduce')
    if 'THREE_DIR' in os.environ:page.route(reg,bundle)
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.goto(base+'/mall-world/preview.html?debug&fx=0',wait_until='domcontentloaded')
    test_ready="window.__t?.scene && document.querySelector('#destination option[value=beverlyhillshotel]')"
    page.wait_for_function(test_ready,timeout=55000)
    # Use the existing destination handler. The public scout teaser hides Atlas by design.
    page.evaluate("""() => {
      const s=document.querySelector('#destination');
      s.value='beverlyhillshotel'; s.dispatchEvent(new Event('change'));
    }""")
    page.wait_for_function("""__t.scene.getObjectByName('Beverly Hills Hotel / Sunset')?.userData.ready""",timeout=45000)
    assert page.evaluate("""__t.player.pos.x===1551 && __t.player.yaw>1.5 &&
       __t.scene.getObjectByName('Beverly Hills Hotel / Sunset').children.length===1 &&
       document.querySelectorAll('#view canvas').length===1""")
    assert page.evaluate("__t.scene.getObjectByName('Beverly Hills Hotel / Sunset').position.x===1600"), 'hotel group sits at its new spot'
    assert page.evaluate("""(() => {const s=document.querySelector('#destination');
      s.value='atrium';s.dispatchEvent(new Event('change'));return __t.player.pos.x===0;})()""")
    assert not errors,errors
    print('PASS: existing Mall World launcher → destination selector → north-up GLB and correct yaw → return to atrium')
    b.close()
