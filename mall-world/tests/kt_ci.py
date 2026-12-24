"""KT's test pass on every pull request (.github/workflows/kt-test-pass.yml).
  python3 mall-world/tests/kt_ci.py scenes <changed-files.txt>   -> the scenes she should play, one line, or nothing
  python3 mall-world/tests/kt_ci.py comment <report-dir> <who>    -> the pull request comment, in Markdown
<who> is 'kt' when the real KT played through her voice, or 'stand-in' when her voice was off."""
import json, re, sys
from pathlib import Path

ALL = ['trail', 'angel', 'night', 'backrooms']
TITLE = {'trail': 'Mushroom Trail', 'angel': 'The Angel Machine', 'night': 'The Night Run', 'backrooms': 'The Backrooms'}
OWN = [  # a file that belongs to one scene
    (r'^mall-world/(unreal/mushroom-trail/|spore-wake\.js)', 'trail'),
    (r'^mall-world/angel-machine', 'angel'),
    (r'^mall-world/(reaper-chase|night-run-drive|reaper-angel)', 'night'),
    (r'^mall-world/backrooms', 'backrooms'),
]
SHARED = r'^(mall-world/(chapter-demo|spore-root|mw-hud|mw-state|haru-plays|kt-qa)\.|mall-world/tests/(haru_plays|kt_ci|quest_log|spores)\.py|studio/rig-lab/(haru-bridge/bridge\.py|haru-talk\.js|voice-drive\.js)|\.github/workflows/kt-test-pass\.yml)'


def scenes(files):
    got = set()
    for f in files:
        if re.match(SHARED, f): return ALL
        got |= {s for pat, s in OWN if re.match(pat, f)}
    return [s for s in ALL if s in got]


def comment(d, who):
    out = ['<!-- kt-test-pass -->', "## KT's test pass", '']
    out.append('KT played the scenes this change touches, through her own voice.' if who == 'kt' else
               "KT's voice was off, so a stand-in played her part. The checks, frame times and bugs come from the game itself. Her own words come with the next run while she's online.")
    if not list(Path(d).glob('*.json')): return '\n'.join(out[:3] + ['No scene was played: the run stopped early. The run log says why.'])
    out += ['', '| Scene | Verdict | Checklist | Bugs | Autopilot |', '|---|---|---|---|---|']
    details = []; stood_in = []
    for s in ALL:
        j = Path(d) / f'{s}.json'
        if not j.exists(): continue
        r = json.loads(j.read_text()); v = r['verdict']; stood_in += [TITLE[s]] if who == 'kt' and not r.get('real') else []; bugs = r['bugs']
        sev = ', '.join(f"{v[k]} {k}" for k in ('blocker', 'major', 'minor', 'polish') if v.get(k)) or 'none'
        broke = v.get('blocker') or v.get('major') or any(not c['ok'] for c in r['checks'].values())
        mark = '✅ PASS' if v['pass'] else '❌ FAIL' if broke else '⏳ ran out of time'
        out.append(f"| {TITLE[s]} | {mark} | {v['passed']} of {v['of']} | {sev} | {r['helped']} time{'s' if r['helped'] != 1 else ''} |")
        real = [b for b in bugs if not b['title'].startswith('Frame rate not judged') and not (who != 'kt' and b['title'].startswith('KT:'))]
        if real: details.append(f"**{TITLE[s]}**\n\n" + '\n'.join(f"- {b['sev'].upper()}: {b['title']}" for b in real[:8]))
    if len(out) == 7: return ''
    if stood_in: out += ['', f"KT was with visitors, so a stand-in played her part in: {', '.join(stood_in)}."]
    for x in details: out += ['', x]
    out += ['', 'Checks not reached usually mean the test browser (software graphics, about 8 fps) ran out of time, not a bug. Full reports, with steps to reproduce, are in the run\'s **kt-test-pass** artifact.']
    return '\n'.join(out)


if __name__ == '__main__':
    if sys.argv[1] == 'scenes': print(' '.join(scenes([l.strip() for l in Path(sys.argv[2]).read_text().splitlines() if l.strip()])))
    elif sys.argv[1] == 'comment': print(comment(sys.argv[2], sys.argv[3]))
