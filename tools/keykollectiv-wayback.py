#!/usr/bin/env python3
"""Pull the missing KeyKollectiv blog posts from the Wayback Machine.

Fills Part II of docs/keykollectiv/blog-archive.md. Run it on a machine that
can reach web.archive.org (the cloud sessions can't):

    python3 tools/keykollectiv-wayback.py            # all 8 pending posts
    python3 tools/keykollectiv-wayback.py --list     # every saved post URL

It writes one text file per recovered post to docs/keykollectiv/recovered/,
with the snapshot it came from. Nothing is reworded: the post body is the
page's own text, with paragraphs kept. Check each against the snapshot
before pasting it into the archive. Standard library only.
"""
import argparse
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

CDX = "https://web.archive.org/cdx/search/cdx"
OUT = Path(__file__).resolve().parent.parent / "docs" / "keykollectiv" / "recovered"

# Pending posts: a name for the file, and words that must all be in the URL slug.
PENDING = [
    ("05-oneness-with-cup-rubber", ["oneness", "cup", "rubber"]),
    ("06-goldilocks-syndrome", ["goldilocks"]),
    ("07-sound-of-one-hand-typing", ["sound", "one", "hand"]),
    ("08-necessity-mother-of-invention", ["necessity"]),
    ("09-good-enough-to-eat", ["good", "enough", "to", "eat"]),
    ("10-redefining-endgame", ["redefining", "endgame"]),
    ("11-prodigious-progeny", ["prodigious", "progeny"]),
    ("12-fairness-and-fallacies", ["fairness", "fallacies"]),
]

HOSTS = ["keykollectiv.wordpress.com", "keykollectiv.com", "www.keykollectiv.com"]


def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "archive-recovery/1.0"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read().decode("utf-8", "replace")
        except Exception as e:  # Wayback is slow and rate-limits; back off and retry
            if i == tries - 1:
                raise
            print(f"  retry ({e})", file=sys.stderr)
            time.sleep(3 * (i + 1))


def snapshots():
    """Every 200-OK HTML capture under the blog's hosts: (timestamp, original url)."""
    rows = []
    for host in HOSTS:
        q = urllib.parse.urlencode({
            "url": f"{host}/*", "output": "json", "fl": "timestamp,original",
            "filter": ["statuscode:200", "mimetype:text/html"], "collapse": "urlkey",
        }, doseq=True)
        data = json.loads(get(f"{CDX}?{q}") or "[]")
        rows += [tuple(r) for r in data[1:]]
        time.sleep(1)
    return rows


def slug_words(url):
    path = urllib.parse.urlparse(url).path.strip("/").split("/")
    return set(re.split(r"[-_]", path[-1].lower())) if path and path[-1] else set()


class PostText(HTMLParser):
    """Text of the first post body: WordPress 'entry-content' or a Squarespace-style 'sqs-block-content'."""
    BODY = re.compile(r"\b(entry-content|post-content|sqs-block-content|blog-item-content)\b")
    BLOCK = {"p", "div", "br", "li", "h1", "h2", "h3", "h4", "blockquote"}
    SKIP = {"script", "style", "noscript"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.depth = 0      # div depth inside the body; 0 = outside
        self.skip = 0
        self.done = False
        self.parts = []
        self.title = ""
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self._in_title = True
        if tag in self.SKIP:
            self.skip += 1
        if self.done:
            return
        if self.depth == 0:
            if tag in ("div", "article", "section") and self.BODY.search(a.get("class") or ""):
                self.depth = 1
            return
        if tag in ("div", "article", "section"):
            self.depth += 1
        if tag in self.BLOCK:
            self.parts.append("\n\n" if tag != "br" else "\n")

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        if tag in self.SKIP and self.skip:
            self.skip -= 1
        if self.depth and tag in ("div", "article", "section"):
            self.depth -= 1
            if self.depth == 0:
                self.done = True

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self.depth and not self.skip:
            self.parts.append(data)

    def text(self):
        t = "".join(self.parts)
        t = re.sub(r"[ \t]+\n", "\n", t)
        t = re.sub(r"\n{3,}", "\n\n", t)
        return t.strip()


def recover(ts, url):
    html = get(f"https://web.archive.org/web/{ts}id_/{url}")  # id_ = page as captured, no toolbar
    p = PostText()
    p.feed(html)
    return p.title.strip(), p.text()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--list", action="store_true", help="print every saved post URL and stop")
    args = ap.parse_args()

    print("Asking the Wayback Machine what it saved…", file=sys.stderr)
    rows = snapshots()
    posts = [(ts, u) for ts, u in rows if re.search(r"/20\d\d/\d\d/\d\d/[^/]+|/blog/+[^/]+", u)]
    if args.list:
        for ts, u in sorted(posts, key=lambda r: r[1]):
            print(ts, u)
        return

    OUT.mkdir(parents=True, exist_ok=True)
    for name, words in PENDING:
        hits = sorted((r for r in posts if set(words) <= slug_words(r[1])), key=lambda r: r[0])
        if not hits:
            print(f"✗ {name}: no snapshot found (try --list and look by hand)")
            continue
        for ts, url in hits:  # oldest capture first; fall back to later ones if the body is empty
            try:
                title, body = recover(ts, url)
            except Exception as e:
                print(f"  {url} @ {ts}: {e}", file=sys.stderr)
                continue
            if body:
                snap = f"https://web.archive.org/web/{ts}/{url}"
                (OUT / f"{name}.txt").write_text(f"{title}\nSnapshot: {snap}\n\n{body}\n", encoding="utf-8")
                print(f"✓ {name}: {len(body.split())} words from {snap}")
                break
            time.sleep(1)
        else:
            print(f"✗ {name}: snapshots found but no post body in them: {hits[0][1]}")
        time.sleep(1)


if __name__ == "__main__":
    main()
