// World Pulse: the same live layered observatory, directly on the desk.
const root=document.getElementById('desk-vibrations');
if(root){
  const version='20261129-overlay';
  const css=document.createElement('style');
  css.textContent=
  '#desk-vibrations{all:initial!important;position:fixed!important;z-index:2147483000!important;right:max(12px,env(safe-area-inset-right))!important;bottom:max(12px,env(safe-area-inset-bottom))!important;display:flex!important;flex-direction:column!important;width:min(430px,calc(100vw - 24px))!important;height:284px!important;max-width:none!important;box-sizing:border-box!important;overflow:hidden!important;border:1px solid #568e90!important;border-radius:13px!important;background:#101c27!important;color:#d9f1ed!important;box-shadow:0 8px 35px #0009!important;font:12px/1.4 ui-monospace,SFMono-Regular,Consolas,monospace!important;opacity:1!important;isolation:isolate!important;}' +
  '#desk-vibrations *{box-sizing:border-box!important}#desk-vibrations[data-mode="expanded"]{top:max(12px,env(safe-area-inset-top))!important;right:max(12px,env(safe-area-inset-right))!important;bottom:max(12px,env(safe-area-inset-bottom))!important;left:max(12px,env(safe-area-inset-left))!important;width:auto!important;height:auto!important;z-index:2147483000!important;}'+
  '#desk-vibrations[data-mode="hidden"]{width:auto!important;height:auto!important;border-radius:999px!important;}'+
  '#desk-vibrations .wp-bar{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;min-height:43px!important;padding:5px 8px!important;background:#12252e!important;border-bottom:1px solid #315058!important;flex:none!important;}'+
  '#desk-vibrations .wp-brand{color:#a6f4dc!important;font:700 11px/1.3 ui-monospace,monospace!important;letter-spacing:.04em!important;white-space:nowrap!important;display:flex!important;align-items:center!important;gap:6px!important;}'+
  '#desk-vibrations .wp-dot{width:7px!important;height:7px!important;background:#8eeebf!important;border-radius:50%!important;box-shadow:0 0 9px #8eeebf!important;display:inline-block!important;}'+
  '#desk-vibrations .wp-controls{display:flex!important;align-items:center!important;gap:4px!important;}'+
  '#desk-vibrations button,#desk-vibrations .wp-link{all:unset!important;display:inline-grid!important;place-items:center!important;min-width:34px!important;min-height:32px!important;padding:0 8px!important;border:1px solid #447078!important;border-radius:6px!important;background:#1a313d!important;color:#dceeea!important;cursor:pointer!important;font:600 11px/1 ui-monospace,monospace!important;white-space:nowrap!important;box-sizing:border-box!important;}'+
  '#desk-vibrations button:focus-visible,#desk-vibrations .wp-link:focus-visible{outline:2px solid #a6f4dc!important;outline-offset:1px!important;}'+
  '#desk-vibrations iframe{display:block!important;border:0!important;width:100%!important;max-width:none!important;height:100%!important;min-height:0!important;flex:1 1 auto!important;background:#101c27!important;position:static!important;transform:none!important;}'+
  '#desk-vibrations[data-mode="hidden"] iframe,#desk-vibrations[data-mode="hidden"] .wp-brand,#desk-vibrations[data-mode="hidden"] .wp-hide,#desk-vibrations[data-mode="hidden"] .wp-link{display:none!important;}'+
  '#desk-vibrations[data-mode="hidden"] .wp-bar{border:0!important;padding:5px!important;}#desk-vibrations[data-mode="hidden"] .wp-toggle{border-radius:999px!important;padding:0 13px!important;}'+
  '@media(max-width:600px){#desk-vibrations{width:min(350px,calc(100vw - 24px))!important;height:252px!important;}#desk-vibrations[data-mode="expanded"]{top:max(6px,env(safe-area-inset-top))!important;right:6px!important;bottom:max(6px,env(safe-area-inset-bottom))!important;left:6px!important;}#desk-vibrations .wp-bar{min-height:44px!important;}#desk-vibrations button,#desk-vibrations .wp-link{min-height:34px!important;} }';
  document.head.append(css);
  root.removeAttribute('style');
  root.setAttribute('aria-label','World Pulse live map');
  document.body.append(root); // escape the scaled virtual desk scene
  root.innerHTML='<div class="wp-bar"><span class="wp-brand"><i class="wp-dot" aria-hidden="true"></i>WORLD PULSE / LIVE MAP</span><div class="wp-controls"><a class="wp-link" href="observatory/map.html?v='+version+'" target="_blank" rel="noopener" aria-label="Open standalone live map">↗</a><button class="wp-toggle" type="button"></button><button class="wp-hide" type="button" aria-label="Hide map">×</button></div></div><iframe title="Interactive layered World Pulse map" allow="fullscreen" src="observatory/map.html?desk=1&amp;v='+version+'"></iframe>';
  const frame=root.querySelector('iframe'), toggle=root.querySelector('.wp-toggle'), hide=root.querySelector('.wp-hide');
  let mode='expanded';
  try{const previous=sessionStorage.getItem('world-pulse-overlay-mode');if(['expanded','dock','hidden'].includes(previous))mode=previous}catch{}
  function setMode(next){
    mode=next;root.dataset.mode=mode;
    toggle.textContent=mode==='expanded'?'Desk −':mode==='hidden'?'◎ WORLD PULSE':'Expand ⛶';
    toggle.setAttribute('aria-label',mode==='expanded'?'Return to desk with mini map':'Expand World Pulse map on desk');
    toggle.setAttribute('aria-expanded',String(mode==='expanded'));
    try{sessionStorage.setItem('world-pulse-overlay-mode',mode)}catch{}
  }
  toggle.addEventListener('click',()=>setMode(mode==='expanded'?'dock':'expanded'));
  hide.addEventListener('click',()=>setMode('hidden'));
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.source!==frame.contentWindow)return;
    if(e.data?.type==='world-pulse:expand')setMode('expanded');
    if(e.data?.type==='world-pulse:desk')setMode('dock');
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mode==='expanded')setMode('dock')});
  setMode(mode);
}
