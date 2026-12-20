#!/usr/bin/env python3
"""Read-only, dependency-free repository audit. No network, credential extraction,
model inference or game state changes. Run from any cwd with Python 3.10+.
Reports candidates for human triage; not a security certification."""
import argparse
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import posixpath
import subprocess
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = []
        self.refs = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"): self.ids.append(a["id"])
        for key in ("href", "src", "poster"):
            if a.get(key) and tag in {"a","link","script","img","source","video","audio","iframe","use","image","track","embed","input"}:
                self.refs.append((tag, key, a[key]))
        if tag == "object" and a.get("data"): self.refs.append((tag,"data",a["data"]))

def run(args):
    return subprocess.run(args,cwd=ROOT,capture_output=True,text=True)

def resolve(path, url, tracked):
    """Only static local references. Ignore scheme, protocol-relative, data URLs and query."""
    try: u = urlsplit(url.strip())
    except ValueError: return None
    if u.scheme or u.netloc or not u.path and not u.fragment: return None
    p = unquote(u.path)
    if not p: target = path
    elif p.startswith("/cymatic/"): target = posixpath.normpath(p[len("/cymatic/"):])
    elif p.startswith("/"): return None  # host-relative aliases need deployment context
    else: target = posixpath.normpath(posixpath.join(posixpath.dirname(path), p))
    if target == ".": target = "index.html"
    if target not in tracked:
        candidate = target.rstrip("/")+"/index.html"
        if candidate in tracked: target = candidate
    return target, unquote(u.fragment)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json",action="store_true",help="machine-readable report")
    parser.add_argument("--syntax",action="store_true",help="run Node syntax checks on available JS/MJS")
    parser.add_argument("--strict",action="store_true",help="fail on missing files, duplicate IDs, syntax errors or incomplete checkout")
    args = parser.parse_args()
    tracked = set(run(["git","ls-files","-z"]).stdout.split("\0"))-{""}
    pages = sorted(p for p in tracked if p.endswith(".html") and not p.startswith(".claude/"))  # agent skills, not site pages
    parsed = {}
    missing_checkout = []
    for p in pages:
        if not (ROOT/p).is_file(): missing_checkout.append(p); continue
        page=Page();page.feed((ROOT/p).read_text(errors="replace"));parsed[p]=page
    duplicates=[];broken=[];anchors=[];external=Counter();checked=0
    for p,page in parsed.items():
        for ident,n in Counter(page.ids).items():
            if n>1: duplicates.append({"page":p,"id":ident,"count":n})
        for tag,key,value in page.refs:
            try: u=urlsplit(value.strip())
            except ValueError: continue
            if u.scheme in ("http","https") and u.hostname: external[u.hostname]+=1
            result=resolve(p,value,tracked)
            if result is None: continue
            checked+=1; target,fragment=result
            if target not in tracked: broken.append({"page":p,"tag":tag,"attribute":key,"target":target})
            elif fragment and tag=="a" and target in parsed and fragment not in parsed[target].ids and not fragment.startswith(":~:"):
                # JS-created anchors and named anchors are candidates, not confirmed failures.
                anchors.append({"page":p,"target":target,"fragment":fragment})
    js_files=sorted(p for p in tracked if p.endswith((".js",".mjs")) and not p.startswith(".claude/"))
    syntax=[];syntax_count=0
    if args.syntax:
        for p in js_files:
            if not (ROOT/p).is_file(): missing_checkout.append(p);continue
            r=run(["node","--check",p]);syntax_count+=1
            if r.returncode: syntax.append({"path":p,"reason":"node --check nonzero"})
    # Exact content comparison, never auto-sync divergent engines.
    prefix="mall-world/review-engine/";beta="mall-world-beta/review-engine/"
    left={p[len(prefix):] for p in tracked if p.startswith(prefix)}
    right={p[len(beta):] for p in tracked if p.startswith(beta)}
    shared=sorted(left&right); different=[]; identical=[]; unknown=[]
    for p in shared:
        x,y=ROOT/(prefix+p), ROOT/(beta+p)
        if not x.is_file() or not y.is_file(): unknown.append(p)
        elif x.read_bytes()==y.read_bytes(): identical.append(p)
        else: different.append(p)
    report={"commit":run(["git","rev-parse","HEAD"]).stdout.strip(),"worktree_dirty":bool(run(["git","status","--porcelain"]).stdout.strip()),"tracked_files":len(tracked),
      "html_pages":len(pages),"html_parsed":len(parsed),"static_refs_checked":checked,
      "broken_reference_candidates":broken,"missing_anchor_candidates":anchors,"duplicate_id_candidates":duplicates,
      "external_hosts":dict(external.most_common()),"js_files":len(js_files),"js_syntax_checked":syntax_count,
      "js_syntax_failures":syntax,"missing_checkout":missing_checkout,
      "engine_comparison":{"shared":len(shared),"identical":identical,"different":different,"unreadable":unknown,
       "live_only":sorted(left-right),"beta_only":sorted(right-left)}}
    if args.json: print(json.dumps(report,indent=2,ensure_ascii=False))
    else:
        print("Site audit |",report["commit"])
        print(f"{len(tracked)} tracked files; {len(parsed)}/{len(pages)} HTML pages; {checked} static local references; {syntax_count} JS syntax checks")
        for k in ("broken_reference_candidates","missing_anchor_candidates","duplicate_id_candidates","js_syntax_failures","missing_checkout"):
            print(f"{k}: {len(report[k])}"); [print(" ",i) for i in report[k]]
        print(f"Review engines: {len(identical)} identical / {len(different)} divergent / {len(unknown)} unreadable; {len(left-right)} live-only; {len(right-left)} beta-only")
        print("External hosts:",", ".join(external.keys()))
    return int(args.strict and bool(broken or duplicates or syntax or missing_checkout))

if __name__=="__main__": raise SystemExit(main())
