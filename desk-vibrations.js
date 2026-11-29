// World Pulse: a quiet, always-live desk thumbnail. Expand the same map on demand.
const root = document.getElementById('desk-vibrations');
if (root) {
  const version = '20261129-quiet-dock';
  const css = document.createElement('style');
  css.textContent = `
    #desk-vibrations{all:initial!important;position:fixed!important;right:max(8px,env(safe-area-inset-right))!important;bottom:max(116px,calc(env(safe-area-inset-bottom) + 96px))!important;z-index:35!important;display:flex!important;flex-direction:column!important;width:112px!important;height:94px!important;min-width:0!important;max-width:none!important;box-sizing:border-box!important;overflow:hidden!important;border:1px solid #72c6ad88!important;border-radius:8px!important;background:#101c27!important;color:#d9f1ed!important;font:12px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace!important;opacity:.76!important;isolation:isolate!important;box-shadow:none!important;}
    #desk-vibrations *{box-sizing:border-box!important}
    #desk-vibrations[data-mode="dock"]:hover,#desk-vibrations:focus-within{opacity:1!important}
    #desk-vibrations[data-mode="expanded"]{top:max(8px,env(safe-area-inset-top))!important;right:max(8px,env(safe-area-inset-right))!important;bottom:max(8px,env(safe-area-inset-bottom))!important;left:max(8px,env(safe-area-inset-left))!important;width:auto!important;height:auto!important;z-index:2147483000!important;opacity:1!important;border-radius:12px!important;box-shadow:0 8px 35px #0009!important;}
    #desk-vibrations[data-mode="hidden"]{width:auto!important;height:44px!important;border-radius:999px!important;}
    #desk-vibrations .wp-bar{display:none!important;align-items:center!important;justify-content:space-between!important;gap:6px!important;min-height:42px!important;padding:5px 7px!important;background:#12252e!important;border-bottom:1px solid #315058!important;flex:none!important;}
    #desk-vibrations[data-mode="expanded"] .wp-bar{display:flex!important}
    #desk-vibrations .wp-brand{color:#a6f4dc!important;font:700 11px/1.3 ui-monospace,monospace!important;letter-spacing:.035em!important;white-space:nowrap!important;display:flex!important;align-items:center!important;gap:6px!important;min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;}
    #desk-vibrations .wp-dot{width:6px!important;height:6px!important;flex:none!important;background:#8eeebf!important;border-radius:50%!important;box-shadow:0 0 5px #8eeebf!important;display:inline-block!important;}
    #desk-vibrations .wp-controls{display:flex!important;align-items:center!important;gap:4px!important;flex:none!important;}
    #desk-vibrations button,#desk-vibrations .wp-link{all:unset!important;display:inline-grid!important;place-items:center!important;min-width:36px!important;min-height:34px!important;padding:0 8px!important;border:1px solid #447078!important;border-radius:6px!important;background:#1a313d!important;color:#dceeea!important;cursor:pointer!important;font:600 11px/1 ui-monospace,monospace!important;white-space:nowrap!important;box-sizing:border-box!important;}
    #desk-vibrations button:focus-visible,#desk-vibrations .wp-link:focus-visible{outline:2px solid #a6f4dc!important;outline-offset:-3px!important;}
    #desk-vibrations iframe{display:block!important;border:0!important;width:100%!important;max-width:none!important;height:100%!important;min-height:0!important;flex:1 1 auto!important;background:#101c27!important;position:static!important;transform:none!important;}
    #desk-vibrations .wp-mini{display:none!important;}
    #desk-vibrations[data-mode="dock"] .wp-mini{display:block!important;position:absolute!important;inset:0!important;width:100%!important;height:100%!important;padding:0!important;border:0!important;background:none!important;border-radius:0!important;z-index:2!important;}
    #desk-vibrations .wp-mini-label{display:flex!important;align-items:center!important;gap:4px!important;position:absolute!important;top:0!important;left:0!important;right:0!important;height:19px!important;padding:0 4px!important;background:#10222ade!important;border-bottom:1px solid #568e9055!important;color:#c5efdd!important;font:700 9px/1 ui-monospace,monospace!important;white-space:nowrap!important;}
    #desk-vibrations .wp-mini-label span:last-child{margin-left:auto!important;font-size:10px!important}
    #desk-vibrations[data-mode="dock"] iframe{pointer-events:none!important;margin-top:19px!important;height:calc(100% - 19px)!important;flex:none!important;}
    #desk-vibrations[data-mode="hidden"] iframe{position:absolute!important;left:-9999px!important;top:0!important;width:104px!important;height:68px!important;visibility:hidden!important;pointer-events:none!important;flex:none!important;}
    #desk-vibrations[data-mode="hidden"] .wp-mini{display:flex!important;align-items:center!important;height:100%!important;padding:0 10px!important;border:0!important;background:#10222a!important;}
    #desk-vibrations[data-mode="hidden"] .wp-mini-label{position:static!important;background:none!important;border:0!important;height:auto!important;padding:0!important;font-size:10px!important}
    @media(max-width:600px){
      #desk-vibrations[data-mode="dock"]{width:106px!important;height:89px!important}
      #desk-vibrations[data-mode="expanded"]{top:max(6px,env(safe-area-inset-top))!important;right:max(6px,env(safe-area-inset-right))!important;bottom:max(6px,env(safe-area-inset-bottom))!important;left:max(6px,env(safe-area-inset-left))!important;}
      #desk-vibrations .wp-bar{min-height:44px!important;gap:4px!important;padding:4px 6px!important}
      #desk-vibrations .wp-controls{gap:3px!important}
      #desk-vibrations .wp-controls button,#desk-vibrations .wp-link{min-height:36px!important;padding:0 7px!important;}
      #desk-vibrations .wp-brand{font-size:10px!important;letter-spacing:0!important}
    }`;
  document.head.append(css);
  root.removeAttribute('style');
  root.setAttribute('aria-label','World Pulse live map');
  document.body.append(root);
  root.innerHTML = '<button class="wp-mini" type="button" aria-label="Expand World Pulse live map"><span class="wp-mini-label"><i class="wp-dot" aria-hidden="true"></i>WORLD PULSE<span aria-hidden="true">⛶</span></span></button><div class="wp-bar"><span class="wp-brand"><i class="wp-dot" aria-hidden="true"></i>WORLD PULSE</span><div class="wp-controls"><a class="wp-link" href="observatory/map.html?v='+version+'" target="_blank" rel="noopener" aria-label="Open standalone live map" title="Open standalone map">↗</a><button class="wp-toggle" type="button" aria-label="Return to desk with mini map">Desk −</button><button class="wp-hide" type="button" aria-label="Hide mini map" title="Hide map">×</button></div></div><iframe id="world-pulse-map" title="Interactive layered World Pulse map" allow="fullscreen" src="observatory/map.html?desk=1&amp;v='+version+'"></iframe>';
  const frame = root.querySelector('iframe'), mini = root.querySelector('.wp-mini'), toggle = root.querySelector('.wp-toggle'), hide = root.querySelector('.wp-hide');
  let mode = 'dock';
  // Never restore a full-screen overlay on navigation. Only a deliberate tap opens it.
  try { if (sessionStorage.getItem('world-pulse-overlay-mode') === 'hidden') mode = 'hidden'; } catch {}
  function setMode(next, focus = false) {
    mode = next;
    root.dataset.mode = mode;
    mini.setAttribute('aria-label', mode === 'hidden' ? 'Show World Pulse mini map' : 'Expand World Pulse live map');
    mini.setAttribute('aria-expanded', String(mode === 'expanded'));
    mini.setAttribute('aria-controls', frame.id);
    toggle.setAttribute('aria-controls', frame.id);
    frame.tabIndex = mode === 'expanded' ? 0 : -1;
    try { sessionStorage.setItem('world-pulse-overlay-mode', mode === 'hidden' ? 'hidden' : 'dock'); } catch {}
    if (focus) (mode === 'expanded' ? toggle : mini).focus({preventScroll:true});
  }
  mini.addEventListener('click', () => setMode(mode === 'hidden' ? 'dock' : 'expanded', true));
  toggle.addEventListener('click', () => setMode('dock', true));
  hide.addEventListener('click', () => setMode('hidden', true));
  window.addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
    if (e.data?.type === 'world-pulse:desk' && mode === 'expanded') setMode('dock', true);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'expanded') setMode('dock', true); });
  window.addEventListener('pageshow', e => { if(e.persisted && mode === 'expanded') setMode('dock'); });
  setMode(mode);
}
