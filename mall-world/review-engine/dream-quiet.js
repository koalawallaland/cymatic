// dream-quiet.js — the one path (KT and Astra, 2 Dec 2026): "Let the player inhabit the world before asking them to
// understand it." The frame is the world, one line of what is next, and the use prompt. Meters, chat, signal panel,
// capsule dex, crystals and hailstones are parked, not deleted: ☰ brings every control back and remembers it.
// Quest journal and contextual drone interactions remain discoverable even in the quiet frame.
// Resonance and Insanity keep running underneath and are meant to be heard and seen in the place, not read off a bar.
//
// On a phone or tablet (KT, 26 Dec 2026) ☰ never puts the panels over the world: it opens one page that holds all of
// them, the world waits, and nothing about it is remembered. The panels are the real ones, lent to the page and put back.
const LENT = ['sig', 'hud', 'view-mode', 'dream-hud', 'mission', 'chatwin', 'atmosphere', 'credits'];
export function mountQuiet({ morning, depths, mobile, openQuests, hold = () => {} }) {
  const $ = id => document.getElementById(id), touch = mobile && matchMedia('(pointer:coarse)').matches, KEY = touch ? 'mw-panels-over-world' : 'mw-quiet';   // a phone that saved the old pile-up starts clean
  let on = true; try { on = localStorage.getItem(KEY) !== '0'; } catch {}
  const css = document.createElement('style'); css.textContent = `
  body.mw-quiet :is(#hud,#dream-hud,#sig,#chatwin,#atmosphere,#field-stats,#credits,#view-mode):not(#all-panel *),
  body.mw-quiet #book-toast,body.mw-quiet #thread,body.mw-quiet #field-pulse:not(#all-panel *),
  body.mw-quiet #alert-vig{display:none!important}
  body.mw-quiet.mw-chapter #mission:not(#all-panel *),body.mw-quiet.mw-chapter #vn-pack,body.mw-quiet.mw-chapter #walk-salvage{display:none!important}
  body:has(#preview-end) #pd-dock,body:has(#preview-end) #drone-prompt,body:has(#preview-end) #drone-toast,body:has(#preview-end) #cam-tag{display:none!important}
  body.mw-quiet #objective{top:max(18px,env(safe-area-inset-top));width:auto;max-width:min(520px,70vw);padding:6px 14px;border:0;border-radius:99px;background:#17121f8c;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font:italic 14px/1.45 Georgia,serif;color:#fff6ee;text-shadow:0 1px 3px #0009}
  body.mw-quiet #objective small{display:none}
  body.mw-quiet:has(#bloom:not([hidden])) #objective,body.mw-quiet:has(dialog[open]) #objective{display:none}
  @media (pointer:coarse) and (orientation:portrait){   /* every control open: the signal card goes beside the meters, the objective under both */
    body:not(.mw-quiet) #sig{top:104px;right:8px;max-width:calc(100vw - 152px)}body:not(.mw-quiet) #objective{top:306px;width:min(300px,78vw)}body:not(.mw-quiet) #book-toast{top:46%}}
  body.mw-quiet #zone{opacity:.85;background:#17121f66;border:0;color:#fff6ee}
  body.mw-quiet #said.denpa{font:15px/1.5 Georgia,serif;letter-spacing:0}body.mw-quiet #said.denpa span{background:#17121fa6;text-shadow:0 1px 6px #000,0 0 14px #000a}
  @media (pointer:coarse) and (orientation:portrait){body.mw-quiet #zone{bottom:max(8px,env(safe-area-inset-bottom))}}   /* under the thumb pad, not across it */
  #all-panel{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:max(14px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));background:#17121f;color:#fff6ee;color-scheme:dark;overflow:auto;overscroll-behavior:contain;-webkit-text-size-adjust:100%}
  #all-panel::backdrop{background:#17121f}#all-panel>div{display:grid;gap:14px;max-width:560px;margin:auto}
  #all-panel>div>header{display:flex;align-items:center;justify-content:space-between;position:sticky;top:calc(-1*max(14px,env(safe-area-inset-top)));z-index:20;margin:-8px 0 0;padding:max(8px,env(safe-area-inset-top)) 0 8px;background:#17121f}#all-panel h2{font:italic 27px/1.1 Georgia,serif;margin:0}#all-panel .now{margin:0;font:italic 16px/1.45 Georgia,serif;color:#ffe2ef}
  #all-panel :is(button,select,a){min-height:46px;font:600 14px/1.2 system-ui;letter-spacing:0;padding:10px 14px;white-space:normal}#all-panel>div>header button{width:46px;padding:0;border-radius:50%}
  #all-panel :is(#dream-hud,#sig,#mission,#field-stats,#chatwin,#atmosphere,#hud,#view-mode,#credits){position:static!important;inset:auto!important;transform:none!important;width:100%!important;max-width:none!important;min-width:0;margin:0;opacity:1;box-shadow:none}
  #all-panel :is(#dream-hud,#sig){padding:14px;font-size:14px;border-radius:14px;overflow:visible}#all-panel #sig li{padding:2px 0}#all-panel #sig .off{color:#a5a796}
  #all-panel #atmosphere{font-size:12px;text-align:left}#all-panel #hud:not([hidden]){display:grid;grid-template-columns:1fr 1fr;gap:9px}#all-panel #hud>*{position:static!important;inset:auto!important;transform:none!important;width:100%!important;height:auto!important;min-height:46px!important;max-width:none;text-align:center}#all-panel #destination{grid-column:1/-1;text-align:left}#all-panel #hud a{display:grid;place-items:center}#all-panel #hud-more{display:none}
  #all-panel #dream-hud label{font-size:14px}#all-panel #field-pulse{font-size:14px}#all-panel #atmosphere *{font-size:13px!important}#all-panel #field-stats{font-size:13px;gap:6px 10px}#all-panel #field-stats i{height:9px}#all-panel :is(#chatwin,#atmosphere){font-size:13px}#all-panel #chatwin header{padding:7px 12px}
  #all-panel :is(#keys-btn,#deck-btn)::after{content:'  ' attr(aria-label)}#all-panel #crystals-btn::after{content:'  Crystals'}   /* a glyph alone looks unfinished at this width */
  #all-panel .extras{display:flex;gap:12px;align-items:center;min-height:46px;margin:0;font-size:14px;color:inherit}#all-panel .extras input{width:22px;height:22px;flex:none;accent-color:#ee94bb}#all-panel #credits{text-align:left;color:#cbbcd2}
  #quiet-bar{position:fixed;z-index:7;left:max(10px,env(safe-area-inset-left));top:max(10px,env(safe-area-inset-top));display:flex;gap:6px}
  body:not(.mw-quiet) #quiet-bar{top:auto;bottom:max(10px,env(safe-area-inset-bottom))}
  #quiet-bar button{width:38px;height:38px;border-radius:50%;border:1px solid #fff3;background:#0e0b14aa;color:#fff9;font:15px/1 ui-sans-serif,system-ui;cursor:pointer;padding:0}
  @media (pointer:coarse) and (min-width:521px){#look span{right:124px}}   /* beside Jump, not under it */
  #move.run{border-color:#ff7bd0;box-shadow:0 0 0 7px #ff7bd02e,0 0 22px #ff7bd077}   /* pushed past the edge: running */
  @media (pointer:coarse){#quiet-bar button{width:44px;height:44px}#quiet-bar #quest-button{border-radius:22px}}
  #quiet-bar #quest-button{width:auto;padding:0 12px;border-radius:18px;color:#f0e6fa;border-color:#c8b6dd;background:#2c243ddd;font:600 12px system-ui}
  #quiet-bar button:hover,#quiet-bar button:focus-visible{color:#fff;border-color:#fff9}#quiet-bar button[hidden]{display:none}
  @media not (pointer:coarse){body.mw-quiet #quiet-bar button:not(#quest-button){opacity:.45;transition:opacity .2s}body.mw-quiet #quiet-bar:hover button,body.mw-quiet #quiet-bar:focus-within button{opacity:1}}
  @media (pointer:coarse), (max-width:1040px){body.mw-quiet #objective{font-size:12.5px;border-radius:14px;max-width:min(300px,78vw);top:calc(max(10px,env(safe-area-inset-top)) + 48px)}}`;
  document.head.append(css);
  const bar = document.createElement('div'); bar.id = 'quiet-bar';
  const mk = (text, label, run) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.title = label; b.setAttribute('aria-label', label); b.addEventListener('click', e => { e.stopPropagation(); run(); b.blur(); }); bar.append(b); return b; };
  const apply = () => { document.body.classList.toggle('mw-quiet', on); all.setAttribute('aria-pressed', String(!on)); all.title = on ? 'Show all controls' : 'Hide the controls'; all.setAttribute('aria-label', all.title); for (const b of [pauseB, keysB, bookB]) b.style.display = on ? '' : 'none'; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} };
  const all = mk('☰', 'Show all controls', () => { if (touch && on) return page.open ? page.close() : openPage(); on = !on; apply(); }); all.id='quiet-menu';
  const quests = mk(mobile?'Quests':'Quests · Q', 'Quest log (Q)', openQuests); quests.id='quest-button';
  const pauseB = mk('Ⅱ', 'Pause', () => $('pause')?.click());
  const keysB = mk('♪', 'Pocket instrument (K)', () => $('keys-btn')?.click());
  const bookB = mk('▤', 'The Book', () => $('book-btn')?.click());
  document.body.append(bar); apply();
  // ---- the page behind ☰ on a phone ----
  const page = document.createElement('dialog'); page.id = 'all-panel'; page.setAttribute('aria-label', 'All controls'); let home = [], folded = false;
  page.innerHTML = '<div><header><h2>Everything</h2><button type="button" data-close aria-label="Back to the world">✕</button></header><p class="now"></p><label class="extras"><input type="checkbox">Extras in the street</label></div>'; document.body.append(page);   // [ph]
  const extras = page.querySelector('input'), setExtras = v => { extras.checked = v; document.body.classList.toggle('mw-extras', v); }; if (touch) try { setExtras(localStorage.getItem('mw-extras') === '1'); } catch {}
  extras.onchange = () => { setExtras(extras.checked); try { localStorage.setItem('mw-extras', extras.checked ? '1' : '0'); } catch {} };
  function openPage() {
    if (page.open || document.querySelector('dialog[open]')) return;
    extras.parentElement.hidden = morning.phase !== 'limbo';   /* it would give the evening away */
    page.querySelector('.now').textContent = $('obj-text')?.textContent || ''; const inside = page.firstElementChild, before = extras.parentElement;
    for (const id of LENT) { const e = $(id); if (!e || (id === 'mission' && morning.phase !== 'limbo')) continue; const mark = document.createComment(id); e.replaceWith(mark); home.push([e, mark]); inside.insertBefore(e, id === 'credits' ? null : before); }
    const hud = $('hud'); folded = hud.classList.contains('fold'); hud.classList.remove('fold'); page.showModal(); page.scrollTop = 0; hold(true);
  }
  const putBack = () => { for (const [e, mark] of home) mark.replaceWith(e); home = []; if (folded) $('hud').classList.add('fold'); hold(false); };
  page.addEventListener('close', putBack);
  page.addEventListener('click', e => { const b = e.target.closest('button,a'); if (!b || b.id === 'view-mode') return; page.close(); putBack(); }, true);   // the world first, then whatever was tapped
  page.addEventListener('change', e => { if (e.target.id === 'destination') { page.close(); putBack(); } }, true);
  return { get on() { return on; }, set(v) { on = !!v; apply(); },
    update() { const limbo = morning.phase === 'limbo'; keysB.hidden = !limbo; bookB.hidden = !(depths.arrived || depths.exits); pauseB.hidden = !mobile; } };
}
