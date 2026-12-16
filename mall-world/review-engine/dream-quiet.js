// dream-quiet.js — the one path (KT and Astra, 2 Dec 2026): "Let the player inhabit the world before asking them to
// understand it." The frame is the world, one line of what is next, and the use prompt. Meters, chat, signal panel,
// capsule dex, crystals and hailstones are parked, not deleted: ☰ brings every control back and remembers it.
// Quest journal and contextual drone interactions remain discoverable even in the quiet frame.
// Resonance and Insanity keep running underneath and are meant to be heard and seen in the place, not read off a bar.
export function mountQuiet({ morning, depths, mobile, openQuests }) {
  const $ = id => document.getElementById(id); let on = true; try { on = localStorage.getItem('mw-quiet') !== '0'; } catch {}
  const css = document.createElement('style'); css.textContent = `
  body.mw-quiet #hud,body.mw-quiet #dream-hud,body.mw-quiet #sig,body.mw-quiet #chatwin,body.mw-quiet #atmosphere,
  body.mw-quiet #book-toast,body.mw-quiet #thread,body.mw-quiet #field-pulse,body.mw-quiet #field-stats,body.mw-quiet #credits,
  body.mw-quiet #alert-vig,body.mw-quiet #view-mode{display:none!important}
  body.mw-quiet.mw-chapter #mission,body.mw-quiet.mw-chapter #vn-pack,body.mw-quiet.mw-chapter #walk-salvage{display:none!important}
  body:has(#preview-end) #pd-dock,body:has(#preview-end) #drone-prompt,body:has(#preview-end) #drone-toast,body:has(#preview-end) #cam-tag{display:none!important}
  body.mw-quiet #objective{top:max(18px,env(safe-area-inset-top));width:auto;max-width:min(520px,70vw);padding:6px 14px;border:0;border-radius:99px;background:#17121f8c;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font:italic 14px/1.45 Georgia,serif;color:#fff6ee;text-shadow:0 1px 3px #0009}
  body.mw-quiet #objective small{display:none}
  body.mw-quiet:has(#bloom:not([hidden])) #objective,body.mw-quiet:has(dialog[open]) #objective{display:none}
  @media (pointer:coarse) and (orientation:portrait){   /* every control open: the signal card goes beside the meters, the objective under both */
    body:not(.mw-quiet) #sig{top:104px;right:8px;max-width:calc(100vw - 152px)}body:not(.mw-quiet) #objective{top:306px;width:min(300px,78vw)}body:not(.mw-quiet) #book-toast{top:46%}}
  body.mw-quiet #zone{opacity:.85;background:#17121f66;border:0;color:#fff6ee}
  body.mw-quiet #said.denpa{font:15px/1.5 Georgia,serif;letter-spacing:0}body.mw-quiet #said.denpa span{background:#17121fa6;text-shadow:0 1px 6px #000,0 0 14px #000a}
  #quiet-bar{position:fixed;z-index:7;left:max(10px,env(safe-area-inset-left));top:max(10px,env(safe-area-inset-top));display:flex;gap:6px}
  body:not(.mw-quiet) #quiet-bar{top:auto;bottom:max(10px,env(safe-area-inset-bottom))}
  #quiet-bar button{width:38px;height:38px;border-radius:50%;border:1px solid #fff3;background:#0e0b14aa;color:#fff9;font:15px/1 ui-sans-serif,system-ui;cursor:pointer;padding:0}
  #quiet-bar #quest-button{width:auto;padding:0 12px;border-radius:18px;color:#f0e6fa;border-color:#c8b6dd;background:#2c243ddd;font:600 12px system-ui}
  #quiet-bar button:hover,#quiet-bar button:focus-visible{color:#fff;border-color:#fff9}#quiet-bar button[hidden]{display:none}
  @media not (pointer:coarse){body.mw-quiet #quiet-bar button:not(#quest-button){opacity:.45;transition:opacity .2s}body.mw-quiet #quiet-bar:hover button,body.mw-quiet #quiet-bar:focus-within button{opacity:1}}
  @media (pointer:coarse), (max-width:1040px){body.mw-quiet #objective{font-size:12.5px;border-radius:14px;max-width:min(300px,78vw);top:calc(max(10px,env(safe-area-inset-top)) + 48px)}}`;
  document.head.append(css);
  const bar = document.createElement('div'); bar.id = 'quiet-bar';
  const mk = (text, label, run) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.title = label; b.setAttribute('aria-label', label); b.addEventListener('click', e => { e.stopPropagation(); run(); b.blur(); }); bar.append(b); return b; };
  const apply = () => { document.body.classList.toggle('mw-quiet', on); all.setAttribute('aria-pressed', String(!on)); all.title = on ? 'Show all controls' : 'Hide the controls'; all.setAttribute('aria-label', all.title); for (const b of [pauseB, keysB, bookB]) b.style.display = on ? '' : 'none'; try { localStorage.setItem('mw-quiet', on ? '1' : '0'); } catch {} };
  const all = mk('☰', 'Show all controls', () => { on = !on; apply(); }); all.id='quiet-menu';
  const quests = mk(mobile?'Quests':'Quests · Q', 'Quest log (Q)', openQuests); quests.id='quest-button';
  const pauseB = mk('Ⅱ', 'Pause', () => $('pause')?.click());
  const keysB = mk('♪', 'Pocket instrument (K)', () => $('keys-btn')?.click());
  const bookB = mk('▤', 'The Book', () => $('book-btn')?.click());
  document.body.append(bar); apply();
  return { get on() { return on; }, set(v) { on = !!v; apply(); },
    update() { const limbo = morning.phase === 'limbo'; keysB.hidden = !limbo; bookB.hidden = !(depths.arrived || depths.exits); pauseB.hidden = !mobile; } };
}
