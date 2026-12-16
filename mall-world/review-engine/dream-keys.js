// dream-keys.js — instruments as keys. A pocket instrument whose six pads are whole multiples of the 7.83 Hz
// fundamental (the same family as 110 / 220 / 330), and tone locks: things in the world that open when the right
// notes are played near them, in order. K opens the instrument; 1–6 play the pads while it is open.
import { keyLabel } from './key-label.js?v=1';
export const PADS = [[14, 110], [21, 164], [28, 219], [35, 274], [42, 329], [56, 438]].map(([n]) => ({ n, hz: Math.round(7.83 * n * 100) / 100 }));

export function mountKeys({ morning, player, mobile }) {
  const css = document.createElement('style');
  css.textContent = `#keys-btn{min-width:44px}#keys{position:fixed;z-index:6;left:50%;transform:translateX(-50%);bottom:max(118px,calc(env(safe-area-inset-bottom) + 100px));display:flex;gap:6px;padding:9px 10px;background:linear-gradient(135deg,#fff8fd,#f1ecff 45%,#e6f6ff);border:2px solid #f3c56b;border-radius:18px;box-shadow:0 0 0 3px #fff8,0 0 26px #ffc2e0aa,0 0 60px #b9e6ff55}
  #keys[hidden]{display:none}#keys button{width:46px;height:58px;border:0;clip-path:polygon(50% 0,100% 28%,100% 72%,50% 100%,0 72%,0 28%);background:linear-gradient(160deg,#fff 0 22%,var(--k,#ffc2e0) 55%,#fff8 100%);color:#5a3f86;font:11px/1.2 ui-monospace,Menlo,monospace;display:grid;place-items:center;padding:0}
  #keys button b{font-size:15px}#keys button.on{background:linear-gradient(160deg,#fff,#fff3a8 40%,var(--k,#ffc2e0));transform:scale(1.12);filter:drop-shadow(0 0 8px #fff)}#keys small{position:absolute;left:10px;top:-18px;font:10px ui-monospace,Menlo,monospace;color:#fff;text-shadow:0 1px 3px #000}
  @media (pointer:coarse){body.keys-open #pd-dock{display:none}#keys{bottom:calc(max(20px,env(safe-area-inset-bottom)) + 300px);gap:4px;padding:6px}#keys button{width:42px;height:52px}}`;
  document.head.append(css);
  const btn = document.createElement('button'); btn.id = 'keys-btn'; btn.textContent = keyLabel('♪ · K'); btn.setAttribute('aria-label', 'Pocket instrument'); btn.setAttribute('aria-expanded', 'false');
  (document.getElementById('view-mode') ?? document.getElementById('characters'))?.after(btn);
  if (mobile) { btn.textContent = '♪'; btn.style.cssText = 'position:fixed;right:92px;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 126px);z-index:4;min-width:44px;min-height:40px'; }   // beside the thumb, off the top bar
  const panel = document.createElement('div'); panel.id = 'keys'; panel.hidden = true; panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'Pocket instrument: six notes, each a multiple of 7.83 hertz');
  const hint = document.createElement('small'); panel.append(hint); document.body.append(panel);
  const played = [], locks = [];
  const play = i => { const pad = PADS[i]; if (!pad) return; morning.sound.tone(pad.hz, morning.sound.now + .01, 1.1, .07, 'triangle'); morning.sound.tone(pad.hz * 2, morning.sound.now + .01, .5, .015, 'sine');
    const b = panel.querySelectorAll('button')[i]; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 160);
    played.push(pad.n); while (played.length > 8) played.shift();
    dispatchEvent(new CustomEvent('mallworld:note', { detail: { n: pad.n, hz: pad.hz, index: i } }));
    for (const lock of locks) { if (lock.open() || Math.hypot(player.pos.x - lock.at[0], player.pos.z - lock.at[1]) > (lock.range ?? 3) * ((window.MallWorldState?.gear ?? {}).reach ?? 1)) continue;
      const want = lock.seq, got = played.slice(-want.length); if (got.length === want.length && got.every((n, k) => n === want[k])) { played.length = 0; lock.onOpen(); for (const [k, n] of want.entries()) morning.sound.tone(7.83 * n * 2, morning.sound.now + .5 + k * .12, 1.4, .04, 'sine'); } } };
  PADS.forEach((pad, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<b>${i + 1}</b>${Math.round(pad.hz)}`; b.style.setProperty('--k', ['#ffc2e0', '#ffd9a8', '#fff3a8', '#c8f2d8', '#b9e6ff', '#d9c8ff'][i]); b.setAttribute('aria-label', `Note ${i + 1}, ${Math.round(pad.hz)} hertz, ${pad.n} times the fundamental`); b.addEventListener('pointerdown', e => { e.preventDefault(); play(i); }); panel.append(b); });
  const toggle = () => { panel.hidden = !panel.hidden; btn.setAttribute('aria-expanded', String(!panel.hidden)); document.body.classList.toggle('keys-open', !panel.hidden); };
  btn.onclick = () => { reopen = false; toggle(); };
  addEventListener('keydown', e => { if (e.repeat || document.querySelector('dialog[open]') || e.target.matches?.('input,textarea,select')) return;
    if (e.code === 'KeyK') toggle(); else if (!panel.hidden && /^Digit[1-6]$/.test(e.code)) play(+e.code.slice(5) - 1); });
  const hide = () => { if (!panel.hidden) toggle(); }; let reopen = false;   // a title card puts the instrument away and gives it back after (playtest 6 Dec: LISTEN closed it mid-tuning)
  addEventListener('mallworld:hush', e => { reopen = !!e.detail?.seq && !panel.hidden; hide(); }); addEventListener('mallworld:seq-end', () => { if (reopen && panel.hidden) toggle(); reopen = false; });   // put the instrument away for title cards and when you leave a patch
  return { hide,
    play, get open() { return !panel.hidden; }, show() { if (panel.hidden) toggle(); },
    addLock(lock) { locks.push(lock); return lock; },            // { at:[x,z], seq:[multiples], open:()=>bool, onOpen:()=>void, range?, hint? }
    update() { if (panel.hidden) return; const near = locks.find(l => !l.open() && Math.hypot(player.pos.x - l.at[0], player.pos.z - l.at[1]) <= (l.range ?? 3) * ((window.MallWorldState?.gear ?? {}).reach ?? 1)); hint.textContent = near ? (near.hint ?? 'something here is listening') : ''; },
  };
}
