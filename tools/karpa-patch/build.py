# Step 2: draws the patch and saves patch.png. Lettering is drawn as shapes so no browser can clip it.
# Needs fonttools, brotli, playwright and `npm i --no-save @fontsource/syne`. Run after koala.py, same folder.
import math,random,base64
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
F=TTFont(str(__import__('pathlib').Path(__file__).resolve().parents[2])+'/node_modules/@fontsource/syne/files/syne-latin-800-normal.woff2');gs=F.getGlyphSet();cm=F.getBestCmap();U=F['head'].unitsPerEm
def arc(txt,r,size,track,bottom=False,cx=700,cy=700):
    s=size/U; adv=[gs[cm[ord(c)]].width*s+track for c in txt]; tot=sum(adv)-track; out=[];p=-tot/2
    print(txt,'spans',round(math.degrees(tot/r)),'deg')
    for c,a in zip(txt,adv):
        mid=p+(a-track)/2; th=mid/r; p+=a
        pen=SVGPathPen(gs);gs[cm[ord(c)]].draw(pen);d=pen.getCommands()
        if not d: continue
        g=(a-track)/s/2
        if bottom: x=cx+r*math.sin(th);y=cy+r*math.cos(th);rot=-math.degrees(th)
        else: x=cx+r*math.sin(th);y=cy-r*math.cos(th);rot=math.degrees(th)
        out.append(f'<path d="{d}" transform="translate({x:.1f} {y:.1f}) rotate({rot:.2f}) scale({s:.5f} {-s:.5f}) translate({-g:.0f} 0)"/>')
    return ''.join(out)
im=lambda n:'data:image/png;base64,'+base64.b64encode(open(n,'rb').read()).decode()
C=700
def mix(cols,h):
    f=h*(len(cols)-1);j=min(int(f),len(cols)-2);f-=j;A,B=[[int(q[k:k+2],16) for k in(1,3,5)] for q in(cols[j],cols[j+1])];return '#'+''.join('%02x'%int(A[k]*(1-f)+B[k]*f) for k in range(3))
def stitches(r,w,n,cols,slant=.012,sw=None):
    o=[]
    for i in range(n):
        t=2*math.pi*i/n;t2=t+slant;a=(r-w/2,r+w/2);h=(math.sin(t*3+.6)+1)/2
        f=h*(len(cols)-1);j=min(int(f),len(cols)-2);f-=j;A,B=[[int(q[k:k+2],16) for k in(1,3,5)] for q in(cols[j],cols[j+1])];L=(.92,1.0,1.06,.97)[i%4];c='#'+''.join('%02x'%min(255,int((A[k]*(1-f)+B[k]*f)*L)) for k in range(3))
        o.append(f'<path d="M{C+a[0]*math.cos(t):.1f} {C+a[0]*math.sin(t):.1f}L{C+a[1]*math.cos(t2):.1f} {C+a[1]*math.sin(t2):.1f}" stroke="{c}"/>')
    return f'<g stroke-width="{sw or 2*math.pi*r/n*1.12:.2f}" stroke-linecap="round">'+''.join(o)+'</g>'
rim=['#ff5fb0','#ff86c6','#ffb0dc','#e7a6ff','#b79bff','#9fd4ff','#b79bff','#ff9ad2']
random.seed(5); stars=''
for _ in range(60):
    a=random.random()*6.28;r=random.random()**.5*440;x,y=C+r*math.cos(a),C+r*math.sin(a)
    stars+=f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{random.choice([1.6,2,2.6,3.4])}" opacity="{random.uniform(.45,1):.2f}"/>'
def spark(x,y,R,k=.12,rot=0,f='#fff'):
    p=[]
    for i in range(8):
        a=math.pi/4*i-math.pi/2;q=R if i%2==0 else R*k;p.append(f'{q*math.cos(a):.1f} {q*math.sin(a):.1f}')
    return f'<g transform="translate({x} {y}) rotate({rot})"><circle r="{R*.62}" fill="url(#gl)"/><path d="M{"L".join(p)}Z" fill="{f}"/></g>'
S=1.06; KX=C-581*S; KY=1172-640*S
WR,WS=74,.66
wing=lambda:f'<image href="{im("wing.png")}" width="456" height="612" transform="translate(300 372) rotate({WR}) scale({WS}) translate(-290 -195)" filter="url(#op)"/>'
sat='''<g stroke="#3b1a63" stroke-width="13" stroke-linecap="round"><path d="M560 540 470 652M582 548 545 668M600 548 636 668M618 540 706 652"/></g><g stroke="url(#sil)" stroke-width="7" stroke-linecap="round"><path d="M560 540 470 652M582 548 545 668M600 548 636 668M618 540 706 652"/></g>
<circle cx="588" cy="507" r="66" fill="url(#gl2)"/><circle cx="588" cy="507" r="47" fill="url(#ball)" stroke="#3b1a63" stroke-width="5"/><path d="M546 520q42 20 84 0" fill="none" stroke="#6b8f00" stroke-width="3" opacity=".6"/><ellipse cx="572" cy="486" rx="13" ry="8" fill="#fff" opacity=".9" transform="rotate(-28 572 486)"/>'''
clip='''<g transform="translate(418 150) rotate(-16)"><path d="M0-54 15-19 53-16 24 9 33 47 0 27-33 47-24 9-53-16-15-19Z" fill="url(#ball)" stroke="#4b2a77" stroke-width="7" stroke-linejoin="round"/><path d="M0-36 9-13 33-11 14 5 20 28 0 16" fill="none" stroke="#fff" stroke-width="4" opacity=".55" stroke-linejoin="round"/></g>'''
# A glowing halo and a floating eye (KT, 25 Dec 2026). The rainbow iris is our own, after the one on the Spooky Action page.
iris=['#ff5fb0','#ff9a5c','#ffe45c','#8dff9a','#5ce1ff','#7d8bff','#d07bff','#ff5fb0']
wheel=''.join(f'<path d="M0 0L{30*math.cos(math.pi*2*i/84-.02):.2f} {30*math.sin(math.pi*2*i/84-.02):.2f}A30 30 0 0 1 {30*math.cos(math.pi*2*(i+1)/84+.02):.2f} {30*math.sin(math.pi*2*(i+1)/84+.02):.2f}Z" fill="{mix(iris,i/84)}"/>' for i in range(84))
third=f'''<g transform="translate(700 322) scale(1.42)"><ellipse rx="104" ry="74" fill="url(#gl3)"/>
<g stroke="#fff3c4" stroke-width="4" stroke-linecap="round" opacity=".95"><path d="M-74-18-92-24M-46-42-58-58M46-42 58-58M74-18 92-24M-50 36-60 48M50 36 60 48M0 44V58"/></g>
<path id="lid" d="M-60 2C-40-34-18-42 0-42S40-34 60 2C40 28 20 35 0 35S-40 28-60 2Z" fill="#fffaff"/><clipPath id="eye"><use href="#lid"/></clipPath>
<g clip-path="url(#eye)"><g class="iris" transform="translate(0 -3)">{wheel}<circle r="30" fill="none" stroke="#4b1e7a" stroke-width="4.5"/><circle r="22" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="1.5 4.5" opacity=".8"/><path d="M0-19 4.5-4.5 19 0 4.5 4.5 0 19-4.5 4.5-19 0-4.5-4.5Z" fill="#2a1056"/><path d="M0-10 2.4-2.4 10 0 2.4 2.4 0 10-2.4 2.4-10 0-2.4-2.4Z" fill="#fff"/><circle cx="-11" cy="-13" r="6.5" fill="#fff"/><circle cx="12" cy="11" r="3.2" fill="#fff"/></g><path d="M-62-2C-40-40-18-46 0-46S40-40 62-2C40-28 20-33 0-33S-40-28-62-2Z" fill="#4b1e7a" opacity=".28"/></g>
<path d="M-66 5C-44-33-20-43 0-43S44-33 66 5" fill="none" stroke="#3b1a4a" stroke-width="8" stroke-linecap="round"/><path d="M-60 2C-40 28-20 35 0 35S40 28 60 2" fill="none" stroke="#6b3f63" stroke-width="3.5" stroke-linecap="round"/><path d="M-58-9-74-16-50-22ZM58-9 74-16 50-22ZM-34-32-43-48-22-40ZM34-32 43-48 22-40Z" fill="#3b1a4a"/></g>'''
halo=lambda half:f'''<g transform="translate(588 -34) rotate(-5)" fill="none" stroke-linecap="round"><g filter="url(#bl)"><path d="{half}" stroke="#ffd76a" stroke-width="40" opacity=".55"/><path d="{half}" stroke="#ff9be0" stroke-width="22" opacity=".55"/></g><path d="{half}" stroke="#e9a93a" stroke-width="19"/><path d="{half}" stroke="#ffe68f" stroke-width="13"/><path d="{half}" stroke="#fffdf0" stroke-width="5"/></g>'''
back,front=halo("M-172 0A172 40 0 0 1 172 0"),halo("M-172 0A172 40 0 0 0 172 0")
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 1400" width="1400" height="1400"><defs>
<radialGradient id="sky" cx=".5" cy=".32" r=".8"><stop offset="0" stop-color="#a06bff"/><stop offset=".38" stop-color="#5a2fb0"/><stop offset=".75" stop-color="#2a1263"/><stop offset="1" stop-color="#170838"/></radialGradient>
<linearGradient id="holo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb3e1"/><stop offset=".25" stop-color="#d7c2ff"/><stop offset=".5" stop-color="#a9f0ff"/><stop offset=".72" stop-color="#f3ffb8"/><stop offset="1" stop-color="#ffb3e1"/></linearGradient>
<linearGradient id="moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd0ec"/><stop offset=".4" stop-color="#b8a0ff"/><stop offset=".75" stop-color="#6fdcff"/><stop offset="1" stop-color="#5b3bd0"/></linearGradient>
<linearGradient id="txt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffc4e6"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#bdefff"/></linearGradient>
<linearGradient id="sil"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#b9a6ff"/></linearGradient>
<radialGradient id="ball" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fbffd0"/><stop offset=".45" stop-color="#d8ff3e"/><stop offset="1" stop-color="#7fae00"/></radialGradient>
<radialGradient id="gl"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".3" stop-color="#ffc4f0" stop-opacity=".45"/><stop offset="1" stop-color="#ffc4f0" stop-opacity="0"/></radialGradient>
<radialGradient id="gl2"><stop offset=".55" stop-color="#e9ff7a" stop-opacity=".75"/><stop offset="1" stop-color="#d8ff3e" stop-opacity="0"/></radialGradient>
<pattern id="twill" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="7" height="7" fill="#1b0f33"/><rect width="3" height="7" fill="#24163f"/></pattern>
<pattern id="satin" width="4.4" height="4.4" patternUnits="userSpaceOnUse" patternTransform="rotate(64)"><rect width="1.3" height="4.4" fill="#5a2f8f" opacity=".34"/></pattern>
<pattern id="fill" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><rect width="1.4" height="5" fill="#fff" opacity=".07"/></pattern>
<clipPath id="in"><circle cx="700" cy="700" r="472"/></clipPath><clipPath id="bust"><path d="M0-200H1400V700H1172A472 472 0 0 1 228 700H0Z"/></clipPath>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#0b0320" flood-opacity=".6"/></filter>
<filter id="op"><feColorMatrix values="1.12 .02 .1 0 .05  0 1.1 .1 0 .04  .06 .06 1.2 0 .09  0 0 0 1 0"/></filter><radialGradient id="gl3"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset=".45" stop-color="#ffb8ee" stop-opacity=".6"/><stop offset="1" stop-color="#ffb8ee" stop-opacity="0"/></radialGradient><filter id="bl" x="-40%" y="-150%" width="180%" height="400%"><feGaussianBlur stdDeviation="13"/></filter><filter id="ts" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="2.5" flood-color="#08021a" flood-opacity=".8"/></filter></defs>
<circle cx="700" cy="700" r="676" fill="url(#twill)"/>
<circle cx="700" cy="700" r="480" fill="url(#sky)"/><g clip-path="url(#in)">
<ellipse cx="700" cy="640" rx="540" ry="170" fill="none" stroke="url(#holo)" stroke-width="3" opacity=".6" transform="rotate(-24 700 640)"/><ellipse cx="700" cy="640" rx="600" ry="215" fill="none" stroke="url(#holo)" stroke-width="2" stroke-dasharray="3 13" stroke-linecap="round" opacity=".7" transform="rotate(-24 700 640)"/>
<g fill="#fff">{stars}</g><circle cx="700" cy="1500" r="640" fill="url(#moon)"/><circle cx="700" cy="1500" r="640" fill="none" stroke="#fff" stroke-width="7" opacity=".75"/><circle cx="700" cy="700" r="480" fill="url(#fill)"/></g>
{stitches(486,20,420,['#8fe9ff','#c9f6ff','#b9a6ff','#8fe9ff'],.004)}
<g filter="url(#ts)"><g fill="url(#txt)">{arc('KARPA',532,122,34)}</g><g fill="#d8ff3e">{arc('HIGH RISK',592,47,5,True).replace('<path','<path')if False else ''}</g></g>
<g filter="url(#ts)" fill="#dcff4d">{arc('HIGH RISK • LOW BUDGET • ASK FIRST',596,43,1.2,True)}</g>
<g fill="url(#satin)">{arc('KARPA',532,122,34)}{arc('HIGH RISK • LOW BUDGET • ASK FIRST',596,43,1.2,True)}</g>
{stitches(664,46,560,rim,.02)}
<g filter="url(#sh)" transform="translate({KX:.1f} {KY:.1f}) scale({S})">{wing()}<g transform="matrix(-1 0 0 1 1150 0)">{wing()}</g></g>
<g clip-path="url(#bust)"><g filter="url(#sh)"><g transform="translate({KX:.1f} {KY:.1f}) scale({S})">{back}<image href="{im('koala.png')}" width="1010" height="660"/>{clip}{sat}<image href="{im('paws.png')}" width="1010" height="660"/>{front}</g></g></g>
{third}{spark(452,398,62,.1)}{spark(948,372,32,.13,0,'#eaffff')}{spark(142,560,30,.14,0,'#ffd2e6')}{spark(1258,560,30,.14,0,'#ffd2e6')}
</svg>'''
defs=lambda *ids:''.join(__import__('re').search(r'<(\w+) id="%s".*?</\1>'%i,svg,16).group(0) for i in ids)
page=lambda t:'<body style="margin:0;background:transparent">'+t
open('patch.html','w').write(page(svg)); open('base.html','w').write(page(svg.replace(third,'')))
open('eye.svg','w').write('<svg class="eye" viewBox="534 200 332 244" aria-hidden="true"><defs>'+defs('gl3')+'</defs>'+third+'</svg>')
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();g=b.new_page(viewport={'width':1400,'height':1400});g.goto('file://'+__import__('os').getcwd()+'/patch.html');g.wait_for_timeout(500);g.screenshot(path='patch.png',omit_background=True);g.goto('file://'+__import__('os').getcwd()+'/base.html');g.wait_for_timeout(500);g.screenshot(path='base.png',omit_background=True)
from PIL import Image
i=Image.open('patch.png').convert('RGBA');bg=Image.new('RGBA',(1500,1000),(38,24,46,255));t=i.resize((1000,1000),3);bg.paste(t,(0,0),t);t=i.resize((330,330),3);bg.paste(t,(1080,60),t);t=i.resize((110,110),3);bg.paste(t,(1190,480),t);bg.save('see.png')
