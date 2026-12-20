# Rebuilds mall-world/fonts/files and shrines.css from @fontsource. Usage in README.md.
import re,shutil,os,pathlib
import sys
R=sys.argv[1] if len(sys.argv)>1 else 'mall-world/'; FS=(sys.argv[2] if len(sys.argv)>2 else 'node_modules')+'/@fontsource/'
pages=['moon-relay.html','angel-machine.html']
chars=set(range(0x20,0x7f))
for p in pages: chars|={ord(c) for c in open(R+p,encoding='utf8').read()}
want=[('michroma','400.css'),('inter-tight','400.css'),('inter-tight','600.css'),('inter-tight','700.css'),('noto-serif-tc','700.css'),('dotgothic16','400.css')]
out=pathlib.Path(R+'fonts'); shutil.rmtree(out/'files',ignore_errors=True); (out/'files').mkdir(parents=True)  # keeps README, licenses and this script
css=['/* Self-hosted fonts for the Angel Machine and Moon Relay shrines.\n   From @fontsource (SIL Open Font License 1.1); only the subsets these pages use.\n   Rebuild: see mall-world/fonts/README.md */']
def rng(s):
  for part in s.split(','):
    part=part.strip().upper().replace('U+','')
    a,_,b=part.partition('-'); yield int(a,16),int(b or a,16)
total=0
for fam,f in want:
  src=open(FS+fam+'/'+f).read()
  for block in re.findall(r'@font-face\s*{[^}]*}',src):
    ur=re.search(r'unicode-range:\s*([^;]+);',block)
    if ur and not any(any(a<=c<=b for c in chars) for a,b in rng(ur.group(1))): continue
    w2=re.search(r"url\(\./files/([^)]+\.woff2)\)",block).group(1)
    shutil.copy(FS+fam+'/files/'+w2,out/'files'/w2); total+=os.path.getsize(out/'files'/w2)
    block=re.sub(r"src:[^;]+;",f"src: url(./files/{w2}) format('woff2');",block)
    block=re.sub(r"font-display:\s*\w+","font-display: swap",block)
    css.append(block)
open(out/'shrines.css','w').write('\n'.join(css)+'\n')
print(len(os.listdir(out/'files')),'files',total//1024,'KB'); print(sorted(os.listdir(out/'files')))
