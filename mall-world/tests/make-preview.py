"""Rebuild mall-world/preview.html from mall-world/index.html.

The preview is the same page as the game with three differences: it loads preview.js instead of lock.js, its intro
card has the preview's words, and it carries the "more soon" card. Run this again after any change to index.html:
    python3 mall-world/tests/make-preview.py
tests/mall-world-lock.test.mjs fails when preview.html is out of step with index.html.
"""
import pathlib, re, sys
here = pathlib.Path(__file__).resolve().parent.parent
src = (here / 'index.html').read_text(encoding='utf-8')

def swap(text, old, new):
    if text.count(old) != 1: sys.exit(f'make-preview: expected exactly one {old[:60]!r} in index.html, found {text.count(old)}')
    return text.replace(old, new)

out = swap(src, '<script src="lock.js"></script>', '<meta name="robots" content="noindex"><script src="preview.js"></script>')
out = swap(out, '<title>After Closing · Mall World</title>', '<title>After Closing · 8-bit preview</title>')
out = swap(out, 'content="Enter After Closing, a browser-based Mall World dream environment in CRYNET."', 'content="Play the 8-bit morning and a 3D scout flight in a short After Closing preview."')
intro = re.search(r'<div id="intro">.*?</div></div>', out, re.S)
if not intro: sys.exit('make-preview: intro card not found in index.html')
# Words are Claude's placeholders for Astra. The checkbox ids stay because the game reads them.
card = ('<div id="intro"><div class="sheet"><p class="eyebrow">CRYNET / MALL WORLD · 8-BIT PREVIEW</p><h1>After closing.</h1>'
        '<p>One morning at home, and what happens to it. Or jump straight to the balcony.</p><p><a class="scout-preview-go" href="scout-preview.html">Fly the 3D scout →</a></p><p id="introText">Preparing the world…</p>'
        '<button id="enter" disabled>Begin</button><label><input type="checkbox" id="nightmare"> Horror mode</label>'
        '<label><input type="checkbox" id="dream-quiet"> Reduced effects</label></div></div>')
out = out.replace(intro.group(0), card)
end = ('<div id="preview-end" hidden role="dialog" aria-modal="true" aria-labelledby="preview-end-title"><div>'
       '<p class="eyebrow">CRYNET / MALL WORLD · 8-BIT PREVIEW</p><h2 id="preview-end-title">More soon.</h2>'
       '<p>The morning ends here. There’s one more thing you can do before the shutters close.</p>'
       '<p><a class="scout-preview-go" href="scout-preview.html">Fly the 3D scout →</a></p>'
       '<button type="button" onclick="location.reload()">Play again</button>'
       '<p><a href="../home.html">← Back to the desk</a></p></div></div>')
out = swap(out, '<div id="touch" hidden>', end + '<div id="touch" hidden>')
(here / 'preview.html').write_text(out, encoding='utf-8')
print('wrote', here / 'preview.html')
