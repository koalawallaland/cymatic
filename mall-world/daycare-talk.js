// daycare-talk.js: the talking Sonny from Sonny's Room, Coco's own drawing brought to life, for calls and everything she says.
// She has one small canvas of her own that moves to wherever she's speaking, and it only draws while someone can see it.
import * as T from 'three';
import { createSonny } from '../sonny/sonny.js?v=3';
const MOOD = { help: 'Surprised', need: 'Listen', love: 'Shy', okay: 'Wink', go: 'Excited', wait: 'Surprised', safe: 'Giggle', ready: 'Excited' };
export async function createTalk() {
  const s = await createSonny(), scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 10), canvas = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true }); cam.position.set(0, 0, 3); scene.add(s.root); r.setPixelRatio(Math.min(devicePixelRatio, 2)); canvas.className = 'talk'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Sonny'); let t = 0, said = 0, size = '';
  const fit = (w, h) => { const k = w + 'x' + h; if (k !== size && w && h) { size = k; r.setSize(w, h, false); } const wide = w / h, half = .37; cam.left = -half * Math.max(1, wide); cam.right = -cam.left; cam.top = .815 + half / Math.min(1, wide); cam.bottom = .815 - half / Math.min(1, wide); cam.updateProjectionMatrix(); };
  const draw = dt => { t += dt; said = Math.max(0, said - dt); const on = said > 0, l = on ? Math.max(0, .35 + .45 * Math.sin(t * 17) + .25 * Math.sin(t * 29 + 1)) : 0; s.update(t, dt, [l, .5 + .5 * Math.sin(t * 7)], on); r.render(scene, cam); };
  return { canvas, say(id, seconds) { said = seconds; s.mood(MOOD[id] || 'Happy'); if (id === 'love' || id === 'safe') s.hop(); }, still(mood = 'Happy') { fit(360, 360); s.mood(mood); for (let i = 0; i < 12; i++) draw(1 / 30); const c = document.createElement('canvas'); c.width = c.height = 360; const g = c.getContext('2d'); g.fillStyle = '#ffd3e4'; g.fillRect(0, 0, 360, 360); g.drawImage(canvas, 0, 0, 360, 360); size = ''; return c.toDataURL('image/jpeg', .9); }, update(dt) { if (!canvas.isConnected || !canvas.clientWidth) return; fit(canvas.clientWidth, canvas.clientHeight); draw(dt); } };
}
