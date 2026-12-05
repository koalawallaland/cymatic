#!/usr/bin/env python3
"""Mall World wiki lint: broken links, missing front matter, orphan pages.

Run from anywhere: python3 mall-world/wiki/tools/lint.py
Exit code 1 if a link is broken or a page lacks front matter. Orphans are reported, not fatal.
Contradictions and stale claims need a reader; this only checks structure.
"""
import os, re, sys

WIKI = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = {"raw"}                       # raw sources are not wiki pages
NOT_PAGES = {"CLAUDE.md", "AGENTS.md", "log.md"}
LINK = re.compile(r"\]\(([^)#\s]+\.md)(#[^)]*)?\)")
NEED = ("title:", "type:", "updated:", "sources:")

def pages():
    for root, dirs, files in os.walk(WIKI):
        dirs[:] = [d for d in dirs if d not in SKIP and d != "tools"]
        for f in files:
            if f.endswith(".md"):
                yield os.path.join(root, f)

broken, nofront, inbound = [], [], {}
all_pages = list(pages())
for p in all_pages:
    rel = os.path.relpath(p, WIKI)
    text = open(p, encoding="utf-8").read()
    if os.path.basename(p) not in NOT_PAGES:
        head = text.split("---")[1] if text.startswith("---") and text.count("---") >= 2 else ""
        if not all(k in head for k in NEED):
            nofront.append(rel)
    for target, _ in LINK.findall(text):
        if target.startswith("http"):
            continue
        dest = os.path.normpath(os.path.join(os.path.dirname(p), target))
        if not os.path.exists(dest):
            broken.append(f"{rel} -> {target}")
        elif dest.startswith(WIKI):
            inbound.setdefault(os.path.relpath(dest, WIKI), set()).add(rel)

orphans = [os.path.relpath(p, WIKI) for p in all_pages
           if os.path.relpath(p, WIKI) not in inbound and os.path.basename(p) not in NOT_PAGES | {"index.md"}]

for label, items in (("Broken links", broken), ("Missing front matter", nofront), ("Orphans (nothing links here)", orphans)):
    print(f"{label}: {len(items)}")
    for i in items:
        print("  " + i)
print(f"Pages checked: {len(all_pages)}")
sys.exit(1 if broken or nofront else 0)
