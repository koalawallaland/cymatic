// dream-pixel-port.js — brings PR #95 onto the live engine instead of merging it. The modules themselves are the ones
// written for the old engine/ folder (pd-drones, pd-mission, pd-mycelium, pd-pixel, pd-portraits, pd-sprites), unchanged
// apart from two key bindings. This file gives them what the old page gave them: the elements they look up by id,
// a visual-novel dialogue box behind speak(who, lines), and the two toggles (Pixel dream look, Drones).
import { keyLabel } from './key-label.js?v=1';
import { createPixelDream } from './pd-pixel.js?v=soft-memory1';
import { mountPortraits } from './pd-portraits.js';
import { mountDrones } from './pd-drones.js?v=ktcam1';
import { mountMission } from './pd-mission.js';
import { mountMycelium } from './pd-mycelium.js?v=notes1';
import { KOALA, spriteCanvas } from './pd-sprites.js';
import { createPost } from '@mall/post';

export function mountPixelPort({ renderer, scene, camera, world, player, room, travel, mobile, avatar = null, getPhase = () => 'limbo' }) {
  const $ = id => document.getElementById(id);
  const css = document.createElement('style');
  css.textContent = `:root{--vn-edge:#d9bfe6;--vn-pink:#eba9d0;--vn-ink:#2d2340}
  #vn{position:fixed;z-index:6;left:50%;transform:translateX(-50%);bottom:max(210px,calc(env(safe-area-inset-bottom) + 200px));width:min(92vw,540px);pointer-events:none}#vn[hidden]{display:none}
  #vn-name{display:inline-block;margin-left:14px;padding:3px 16px 4px;color:#4a3a5d;font:13px/1.2 Georgia,serif;letter-spacing:.05em;background:linear-gradient(120deg,#f8e6f3,#d9cdf0);border:2px solid var(--vn-edge);border-bottom:0;border-radius:6px 6px 0 0;position:relative;top:2px}
  #vn-box{pointer-events:auto;display:grid;grid-template-columns:auto 1fr;gap:4px 14px;align-items:start;padding:12px 14px 8px;color:#f4ecfb;font:16px/1.5 Georgia,serif;background:#1e1729e0;border:2px solid var(--vn-edge);border-radius:4px;box-shadow:0 0 0 2px var(--vn-ink),0 12px 40px #0009;cursor:pointer}
  #vn-face{width:56px;padding:4px;background:#2d2340;border:2px solid #b9a6d6}#vn-face canvas{position:static;inset:auto;width:100%;height:auto;image-rendering:pixelated;display:block}
  #vn-line{min-height:3em}#vn-more{display:inline-block;margin-left:6px;color:var(--vn-pink);animation:vnblink 1s steps(2) infinite}@keyframes vnblink{50%{opacity:0}}
  #pd-dock{position:fixed;z-index:5;right:12px;bottom:max(64px,env(safe-area-inset-bottom));display:grid;gap:6px;justify-items:end}
  #pd-dock button,#vn-pack{min-height:36px;padding:6px 10px;border-radius:6px;background:#241c2ecc;border:2px solid var(--vn-edge);color:#f4ecfb;font:12px ui-monospace,Menlo,monospace;letter-spacing:.06em}
  #pd-dock[hidden],#pd-dock [hidden]{display:none}#dock-cam[aria-pressed=true]{background:#5b3a6e}#vn-pack{pointer-events:none}
  #mission{width:min(230px,calc(100vw - 24px));padding:8px 10px;border-radius:6px;background:#241c2ecc;border:2px solid var(--vn-edge);color:#f4ecfb;font:13px/1.35 Georgia,serif;text-align:left;display:grid;gap:4px}
  #mission b{font-weight:400;color:var(--vn-pink);letter-spacing:.04em}#mission .bar{display:block;height:6px;border:1px solid #f4ecfb66;border-radius:3px;overflow:hidden}
  #mission .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#7cf0c0,#eba9d0);transition:width .4s}#mission ul{margin:4px 0 0;padding-left:16px;font-size:12px}#mission ul[hidden]{display:none}
  #drone-prompt{position:fixed;left:50%;bottom:max(126px,calc(env(safe-area-inset-bottom) + 116px));transform:translateX(-50%);z-index:7;min-height:44px;padding:10px 18px;border-radius:6px;background:#241c2ef0;border:2px solid var(--vn-pink);color:#f4ecfb;font:15px Georgia,serif}
  #drone-prompt[hidden],#drone-toast[hidden],#cam-tag[hidden]{display:none}
  #drone-toast{position:fixed;left:50%;top:max(70px,calc(env(safe-area-inset-top) + 60px));transform:translateX(-50%);z-index:7;max-width:min(360px,calc(100vw - 24px));padding:8px 14px;border-radius:6px;background:#241c2ef0;border:2px solid var(--vn-edge);color:#f4ecfb;font:14px Georgia,serif;text-align:center;pointer-events:none}
  #cam-tag{position:fixed;left:14px;bottom:max(18px,env(safe-area-inset-bottom));z-index:4;padding:4px 10px;border:2px solid #ff7aa8;border-radius:4px;background:#1b1422cc;color:#ffb3cc;font:12px monospace;letter-spacing:.08em;pointer-events:none}
  #alert-vig{position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;box-shadow:inset 0 0 160px 40px #ff3b6bcc}
  @keyframes pdflash{0%{opacity:.95}100%{opacity:0}}body.flash #flash{animation:pdflash .6s ease-out}body.jam #flash{background:#a98bff;animation:pdflash .7s ease-out}
  body.cam-cctv::after{content:'';position:fixed;inset:0;z-index:3;pointer-events:none;background:repeating-linear-gradient(0deg,#0000 0 2px,#0004 3px 4px);box-shadow:inset 0 0 120px #000a}
  body.pixel-dream #view canvas{image-rendering:pixelated}body.mw-refuge #view canvas,body.mw-aquarium #view canvas{image-rendering:auto}
  @media (pointer:coarse){#vn{bottom:calc(max(20px,env(safe-area-inset-bottom)) + 360px)}#vn-box{font-size:14px}#pd-dock{right:8px;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 240px)}#mission{width:min(180px,46vw);font-size:11px}}
  @media (pointer:coarse) and (orientation:portrait){body.mw-quiet #vn{top:calc(max(10px,env(safe-area-inset-top)) + 138px);bottom:auto}}/* under the objective, so it doesn't cover KT */
  @media (prefers-reduced-motion:reduce){#vn-more{animation:none}body.flash #flash,body.jam #flash{animation:none;opacity:.3}}`;
  document.head.append(css);
  const holder = document.createElement('div');
  holder.innerHTML = `<section id="vn" aria-label="Dialogue" hidden><span id="vn-name"></span><div id="vn-box"><div id="vn-face" aria-hidden="true"></div><div id="vn-line"><span id="vn-text" aria-hidden="true"></span><span id="vn-more" aria-hidden="true">▼</span><span id="vn-sr" role="status" style="position:absolute;left:-9999px"></span></div></div></section>
    <div id="pd-dock"><button id="mission" type="button" aria-expanded="false"><b id="mission-title">Mission · Dew Engine</b><span id="mission-sub"></span><i class="bar"><i id="mission-bar"></i></i><ul id="mission-list" hidden></ul></button>
      <div id="vn-pack" role="img" aria-label="Pack">◈ <span id="pack-n">0/3</span></div><button id="dock-cam" type="button" aria-label="Drone camera" aria-pressed="false" hidden>${keyLabel('CAM · X')}</button><button id="dock-jam" type="button" aria-label="Signal jammer" hidden>${keyLabel('JAM · G')}</button></div>
    <button id="drone-prompt" type="button" hidden></button><div id="drone-toast" role="status" aria-live="polite" hidden></div><div id="cam-tag" hidden></div><div id="alert-vig" aria-hidden="true"></div>`;
  document.body.append(...holder.children);
  if (!$('flash')) { const f = document.createElement('div'); f.id = 'flash'; f.style.cssText = 'position:fixed;inset:0;z-index:7;pointer-events:none;background:#fff;opacity:0'; document.body.append(f); }
  $('vn-face').append(spriteCanvas(KOALA));

  // ---- Visual-novel dialogue: speak(who, lines) ----
  const vn = $('vn'), who = $('vn-name'), text = $('vn-text'), more = $('vn-more'), sr = $('vn-sr'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let lines = [], index = 0, line = '', typed = 0, typing = false, timer = 0, hideTimer = 0;
  const clear = () => { clearInterval(timer); clearTimeout(hideTimer); timer = hideTimer = 0; };
  const last = () => index >= lines.length - 1;
  const hide = () => { clear(); typing = false; vn.hidden = true; };
  const settle = () => { clearInterval(timer); typing = false; text.textContent = line; more.hidden = last(); clearTimeout(hideTimer); hideTimer = setTimeout(last() ? hide : advance, last() ? 8000 : 5000); };
  const show = () => { clear(); line = lines[index]; sr.textContent = who.textContent + ': ' + line; typed = 0; typing = true; more.hidden = true; text.textContent = '';
    if (reduced.matches) return settle(); timer = setInterval(() => { text.textContent = line.slice(0, ++typed); if (typed >= line.length) settle(); }, 28); };
  function advance() { if (vn.hidden) return; if (typing) return settle(); if (last()) return hide(); index++; show(); }
  const speak = (name, said) => { const l = (Array.isArray(said) ? said : [said]).filter(Boolean); if (!l.length) return; lines = l; index = 0; who.textContent = name; vn.hidden = false; show(); };
  $('vn-box').addEventListener('click', advance);
  addEventListener('keydown', e => { if (e.code === 'Enter' && !vn.hidden && !document.querySelector('dialog[open]') && !e.target.closest?.('button,a,input,select,textarea')) advance(); });

  // ---- Toggles on the intro card ----
  const quietLabel = $('dream-quiet')?.closest('label');
  const box = (id, label, key, def) => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.id = id; let v = def; try { const s = localStorage.getItem(key); if (s !== null) v = s === '1'; } catch {} i.checked = v; l.append(i, ' ' + label); quietLabel?.after(l); i.addEventListener('change', () => { try { localStorage.setItem(key, i.checked ? '1' : '0'); } catch {} }); return i; };
  const dronesBox = box('drones', 'Drones', 'mall-drones', true), pixelBox = box('pixel', 'Pixel dream look', 'mall-pixel', false);

  const pixel = createPixelDream(renderer, scene, camera, { mobile }); mountPortraits(scene);
  const post = createPost({ renderer, scene, camera, mobile }); post.film.add(pixel.grade);
  const syncPixel = () => { pixel.enabled = pixelBox.checked; document.body.classList.toggle('pixel-dream', pixelBox.checked); }; pixelBox.addEventListener('change', syncPixel); syncPixel();
  addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.repeat && !e.target.matches?.('input,textarea,select') && !document.querySelector('dialog[open]')) { pixelBox.checked = !pixelBox.checked; pixelBox.dispatchEvent(new Event('change')); } });

  let myc = null;
  const drones = mountDrones({ scene, world, player, camera, room, speak, travel, avatar, onEvent: n => myc && myc.onEvent(n) });
  const mission = mountMission({ scene, world, player, speak, say: drones.say });
  myc = mountMycelium({ scene, player, speak, drones, mission });

  return {
    speak, drones, mission, pixel,
    resize() { pixel.resize(); },
    update(active, dt, time) {
      const limbo = getPhase() === 'limbo'&&!(document.body.classList.contains('mw-refuge')||document.body.classList.contains('mw-aquarium'));                       // none of this belongs to the normal morning
      $('pd-dock').hidden = !limbo; if(!limbo){$('drone-prompt').hidden=true;$('drone-toast').hidden=true;$('cam-tag').hidden=true;} drones.setEnemies(limbo && dronesBox.checked && (!document.body.classList.contains('mw-quiet') || document.body.classList.contains('mw-extras')));
      drones.update(active && limbo, dt, time); mission.update(active && limbo, dt, time); myc.update(active && limbo, dt, time);
    },
    applyCamera() { if((document.body.classList.contains('mw-refuge')||document.body.classList.contains('mw-aquarium')))drones.resetCamera();else drones.applyCamera(); },
    post,
    render(dt) { if((document.body.classList.contains('mw-refuge')||document.body.classList.contains('mw-aquarium'))){if(!post.renderToned(dt))renderer.render(scene,camera);}else if(!pixel.enabled&&post.ready)post.render(dt);else{post.film.step(dt);pixel.render();} },
  };
}
