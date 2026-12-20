# Mall World wiki: how to keep it

This folder is the Mall World (After Closing) wiki. It follows Andrej Karpathy's "LLM Wiki" pattern (gist, April 2026): raw sources stay as they are, the assistant writes and maintains linked pages about them, and an index and a log keep it navigable. KT reads it, asks questions of it, and decides. Claude keeps it.

Read `index.md` first, every time. It lists every page with one line on what it holds.

## Three layers

1. **Raw sources** (never edited from here). The living project docs, read in place: `../STATUS.md`, `../CONTEXT.md`, `../ONE-PATH.md`, `../TOOLCHAIN.md`, `../../docs/decisions.md`, `../../docs/progress.md`, `../../docs/issues.md`. New material KT hands over (an Astra export, a reference note, a chat excerpt, a clipped article) goes in `raw/` as its own dated file and is never changed afterwards. `raw/README.md` lists what is there.
2. **The wiki** (this folder, outside `raw/`). Pages Claude writes: `overview.md`, then pages under `world/`, `systems/`, `making/` and `sources/`. Claude may rewrite any of these.
3. **This file**, the schema. KT and Claude change it together.

## Pages

- Plain Markdown with standard relative links (`[Boba](world/boba.md)`, relative to the page you are writing), so the links work on GitHub and in Obsidian alike. Open the `mall-world/wiki` folder as an Obsidian vault to get the graph view. Only `.obsidian/graph.json` (the graph colors) is kept in the repo; other vault settings are ignored by `.gitignore`.
- Front matter on every page:
  ```
  ---
  title: Boba
  type: entity        # entity | concept | place | system | source | process | overview | questions
  updated: 2026-12-05
  sources: [STATUS.md, ONE-PATH.md]
  ---
  ```
- First line after the title: one sentence saying what the page is about.
- Say where every fact came from, in brackets at the end of the line or paragraph: `(STATUS, 4 Dec)`, `(decisions, 4 Dec)`, `(ONE-PATH)`. A fact with no source does not go in.
- Mark who decided. **KT decided** is canon. **Astra's rule** and **Astra's words** are hers. **Claude's placeholder** or **Claude's choice** is not settled until KT or Astra says so. Never upgrade a suggestion into a decision.
- When two sources disagree, keep both with their dates and add the clash to `questions.md`. Newer is not automatically right: `docs/decisions.md` is KT's record and wins over a build note.
- Short pages. One subject per page. Link a subject the first time it comes up on a page.

## Operations

**Ingest** (KT adds a source, or a project doc changes):
1. Put a new source in `raw/` as `YYYY-MM-DD-short-name.md` and add it to `raw/README.md`. Living docs are read in place.
2. Write or update its summary in `sources/`.
3. Update every page the source touches (often 5–15), create pages for new subjects, and fix links.
4. Add new clashes and open decisions to `questions.md`.
5. Update `index.md` and append to `log.md`.

**Query** (KT asks something): read `index.md`, then the pages it points to, then the raw source if a detail matters. Answer with the page and source for each point. If the answer is worth keeping (a comparison, a timeline, a decision laid out), file it as a new page and log it.

**Lint** (when KT asks, or after a big ingest): look for contradictions, stale claims a newer source replaced, pages nothing links to, subjects mentioned without a page, broken links, and facts with no source. Fix what is clear, put the rest in `questions.md`, log the pass. `python3 tools/lint.py` checks links and front matter.

## Log format

`log.md` is append-only, newest at the bottom, one heading per entry:

```
## [2026-12-05] ingest | STATUS.md
One or two lines: what changed, which pages.
```

`grep "^## \[" log.md | tail -5` shows the latest work.

## Rules that carry over from the repo

- Write "KT", never her legal first name.
- Never write the Mall World unlock key anywhere. This folder is in a public repo and is served on the public site, so nothing private goes in: no personal life, health, money or family details beyond what the game itself uses, no keys, no tokens.
- Words in the game belong to Astra. The wiki records her words; it does not write new game copy.
- Original art and names only. Real people are not villains; tech billionaires are invented archetypes.
- A wiki edit is a docs change: branch, PR, then the merge check in `docs/merge-check.md`. No game code changes in a wiki PR.
