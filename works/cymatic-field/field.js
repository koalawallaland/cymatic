// Cymatic field: the instrument. Drag the rim, play the keys, press Play tone or sing; the plate draws the pitch.
// Patterns and pitch maths are in patterns.js. This file is the drawing, the sound and the hands.
import { LOW, HIGH, NAMES, VIEWS, clamp, place, pitchAt, modes, mesh, register, note, hzOf, height, loudness, pitchOf } from './patterns.js?v=1';

const calm = matchMedia('(prefers-reduced-motion:reduce)'), mix = (a, b, t) => a + (b - a) * t;
const START = 135, SWEEP = 270, R = 47.2;                                                    // the rim: three quarters of a turn, open at the bottom
const rim = (u, r = R) => { const a = (START + SWEEP * u) * Math.PI / 180; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; };
const AURA = [[255, 122, 200], [185, 166, 255], [111, 243, 255]];
const aura = u => { u = clamp(u, 0, 1) * 2; const i = Math.min(1, Math.floor(u)), k = u - i; return AURA[i].map((v, j) => Math.round(mix(v, AURA[i + 1][j], k))); };

const FRAG = `precision highp float;uniform vec2 S;uniform float V,T,C,G,K;uniform vec3 A,B;const float P=3.14159265;
float H(vec2 p,vec3 q){float m=q.x,n=q.y,r=length(p);
 if(V<1.5)return cos(m*P*p.x+T)*cos(n*P*p.y)-cos(n*P*p.x)*cos(m*P*p.y+T);
 if(V<2.5){float u=0.;for(int i=0;i<8;i++){if(float(i)>=q.z)break;float a=float(i)/q.z*P*2.;u+=sin(length(p-.6*vec2(cos(a),sin(a)))*(6.+m)*P-T);}return u/q.z;}
 if(V<3.5)return cos((4.+m*1.4)*r*P-T)*cos(m*atan(p.y,p.x));
 float g=2.+m*.5;return .6*sin(g*p.x*P+T)+.4*cos(g*p.y*P-T*.7)+.4*sin(g*(p.x+p.y)*P*.7+T*1.3)+.3*cos(g*r*P*2.-T);}
float F(vec2 p){return mix(H(p,A),H(p,B),K)*G;}
vec3 aura(float u){u=clamp(u,0.,1.);vec3 a=vec3(1.,.478,.784),b=vec3(.725,.651,1.),c=vec3(.435,.953,1.);return u<.5?mix(a,b,u*2.):mix(b,c,u*2.-1.);}
void main(){vec2 p=(gl_FragCoord.xy/S)*2.-1.;p.y=-p.y;float r=length(p);if(r>1.){gl_FragColor=vec4(0.);return;}
 float u=F(p),e=2.4/S.x;vec2 g=vec2(F(p+vec2(e,0.))-u,F(p+vec2(0.,e))-u)/e;
 float w=.5+.5*(p.x*.55+p.y*.83);vec3 h=aura(w),o=mix(vec3(.066,.043,.098),vec3(.035,.023,.058),r);
 if(V>3.5){float b=u*.5+.5;vec3 f=aura(abs(fract(b*.42+r*.12+T*.015)*2.-1.));vec3 q=normalize(vec3(-g*.13,1.));float s=pow(max(dot(q,normalize(vec3(-.5,-.6,.9))),0.),26.);
  o=mix(o,f*(.34+.62*q.z),.92)+s*.55;}
 else{float d=abs(u)/max(length(g),.6),line=exp(-pow(d*mix(26.,92.,C),1.35)),halo=exp(-u*u*mix(2.,11.,C));
  float k=V<1.5?.3:1.;o+=h*halo*.2*mix(1.6,1.,step(.9,k))+mix(h,vec3(1.,.95,1.),.5)*line*.95*k;o+=h*pow(abs(u),2.)*.055;
  vec3 q=normalize(vec3(-g*.06,1.));o+=pow(max(dot(q,normalize(vec3(-.45,-.65,.8))),0.),40.)*.1;}
 o*=1.-smoothstep(.93,1.,r)*.55;float edge=1.-smoothstep(1.-3./S.x*2.,1.,r);gl_FragColor=vec4(o*edge,edge);}`;

class CymaticField extends HTMLElement {
  els = {}; mode = 'dome'; freq = 220; coherence = .976; sensitivity = .006; phase = 0; level = 0; rms = 0; floor = .003;
  wasActive = false; micActive = false; tonePlaying = false; request = 0; octave = 3; pulse = 0; mixK = 1; grains = []; last = 0; seen = true;

  connectedCallback() {
    for (const e of this.querySelectorAll('[data-el]')) this.els[e.dataset.el] = e;
    const E = this.els; this.mode = this.dataset.mode || 'dome'; this.from = this.to = modes(this.freq);
    this.line = E.over.getContext('2d'); this.startGL(); this.buildRim(); this.buildKeys(); this.buildThumbs();
    for (let i = 0; i < 5200; i++) this.grains.push(this.scatter({}));
    for (const b of this.querySelectorAll('[data-view]')) b.addEventListener('click', () => this.setView(b.dataset.view));
    E.freqSlider.addEventListener('input', e => this.tune(+e.target.value));
    E.cohSlider.addEventListener('input', e => { this.coherence = +e.target.value / 1e3; E.cohVal.textContent = Math.round(this.coherence * 100) + '%'; });
    E.sensSlider.addEventListener('input', e => { this.sensitivity = +e.target.value / 1e3; E.sensVal.textContent = e.target.value; });
    E.toneBtn.addEventListener('click', () => this.tonePlaying ? this.stopTone() : this.playTone());
    E.micBtn.addEventListener('click', () => this.toggleMic());
    E.save.addEventListener('click', () => this.savePicture());
    addEventListener('keytone', e => { if (!this.micActive) { this.tune(e.detail.freq); this.pulse = 1; } });   // the home page's keyboard
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.stopTone(); else if (this.ctxMic?.state === 'suspended') this.ctxMic.resume(); });
    new ResizeObserver(() => this.fit()).observe(E.plate); this.fit();
    new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; }, { rootMargin: '80px' }).observe(E.plate);
    const want = +new URLSearchParams(location.search).get('hz'); this.setView(this.mode); this.tune(want >= LOW && want <= HIGH ? want : this.freq, true);
    requestAnimationFrame(t => { this.last = t; this.frame(t); });
  }

  // ---- pitch
  tune(hz, jump = false) {
    this.freq = clamp(hz, LOW, HIGH); const E = this.els, n = modes(this.freq);
    if (n.m !== this.to.m || n.n !== this.to.n) { this.from = jump ? n : this.to; this.to = n; this.mixK = jump ? 1 : 0; for (const g of this.grains) g.kick = .6 + Math.random() * .8; }
    if (document.activeElement !== E.freqSlider || +E.freqSlider.value !== Math.round(this.freq)) E.freqSlider.value = Math.round(this.freq);
    if (this.osc) this.osc.frequency.setTargetAtTime(this.freq, this.ac.currentTime, .025);
    const k = note(this.freq), u = place(this.freq), c = k.cents;
    E.freqVal.textContent = Math.round(this.freq) + ' Hz'; E.noteLetter.textContent = k.name; E.noteOct.textContent = k.octave;
    E.noteSub.textContent = `${Math.round(this.freq)} Hz`; E.tune.textContent = Math.abs(c) <= 5 ? 'in tune' : c > 0 ? `${c} cents sharp` : `${-c} cents flat`;
    const [x, y] = rim(u); E.knob.setAttribute('transform', `translate(${x} ${y})`); E.arc.style.strokeDashoffset = 100 - u * 100; this.style.setProperty('--now', `rgb(${aura(u)})`);
    for (const b of E.keys.children) b.classList.toggle('on', +b.dataset.midi === k.midi && Math.abs(c) <= 20);
    this.readouts();
  }
  readouts() { const E = this.els, d = this.mode === 'dome', a = mesh(this.freq); E.regOut.textContent = register(this.freq); E.modeOut.textContent = d ? `${a.rings} × ${a.ribs}` : `${this.to.m} · ${this.to.n}`; E.symOut.textContent = d ? 5 + this.to.m : { chladni: 4, interference: this.to.sources, radial: this.to.m * 2 }[this.mode] ?? 'none'; }
  setView(v) { if (!VIEWS.includes(v)) return; this.mode = v; for (const b of this.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === v)); if (v === 'chladni') for (const g of this.grains) this.scatter(g); this.readouts(); }

  // ---- sound out
  async audio() { this.ac ??= new AudioContext(); if (this.ac.state === 'suspended') await this.ac.resume(); return this.ac; }
  async playTone() {
    if (this.micActive) this.stopMic(); const ac = await this.audio(); this.stopTone();
    this.osc = ac.createOscillator(); this.osc.type = 'triangle'; this.osc.frequency.value = this.freq; const g = this.gain = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.13, ac.currentTime, .05);
    this.osc.connect(g).connect(ac.destination); this.osc.start(); this.tonePlaying = true; this.els.toneBtn.setAttribute('aria-pressed', 'true'); this.els.toneTxt.textContent = 'Stop tone'; this.say('Playing. Drag the rim to bend it.', true);
  }
  stopTone() { if (!this.osc) return; const t = this.ac.currentTime; this.gain.gain.cancelScheduledValues(t); this.gain.gain.setTargetAtTime(0, t, .04); this.osc.stop(t + .3); this.osc = null; this.tonePlaying = false; this.els.toneBtn.setAttribute('aria-pressed', 'false'); this.els.toneTxt.textContent = 'Play tone'; this.say('Drag the rim, play the keys, or sing.'); }
  async pluck(hz = this.freq) { this.pulse = 1; if (this.micActive || this.tonePlaying) return; const ac = await this.audio(), o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .012); g.gain.exponentialRampToValueAtTime(.0006, t + 1.3); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.35); }

  // ---- sound in
  say(t, live = false) { this.els.status.textContent = t; this.els.status.classList.toggle('live', live); }
  stopMic() { this.request++; this.starting = this.micActive = false; this.stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); this.ctxMic?.close(); this.stream = this.ctxMic = this.ear = null; this.level = this.rms = 0; const E = this.els; E.micBtn.setAttribute('aria-pressed', 'false'); E.micTxt.textContent = 'Sing into it'; E.freqSlider.disabled = false; E.meterFill.style.width = '0'; E.lvlVal.textContent = 'mic off'; this.classList.remove('listening'); }
  async toggleMic() {
    if (this.micActive || this.starting) { this.stopMic(); this.say('Microphone off.'); return; }
    if (!navigator.mediaDevices?.getUserMedia) { this.say('This browser can’t open a microphone here. The rim and keys still work.'); return; }
    this.stopTone(); const id = ++this.request; this.starting = true; this.say('Waiting for the microphone…');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
      if (id !== this.request) { s.getTracks().forEach(t => t.stop()); return; }
      this.stream = s; this.ctxMic = new AudioContext(); if (this.ctxMic.state === 'suspended') await this.ctxMic.resume(); if (id !== this.request) return;
      this.ear = this.ctxMic.createAnalyser(); this.ear.fftSize = 2048; this.ear.smoothingTimeConstant = 0; this.heard = new Float32Array(2048); this.ctxMic.createMediaStreamSource(s).connect(this.ear);
      s.getAudioTracks().forEach(t => { t.onended = () => { this.stopMic(); this.say('The microphone stopped. Press Sing into it to start again.'); }; });
      this.floor = .02; this.wasActive = this.starting = false; this.micActive = true; const E = this.els; E.micBtn.setAttribute('aria-pressed', 'true'); E.micTxt.textContent = 'Stop listening'; E.freqSlider.disabled = true; this.classList.add('listening'); this.say('Listening. Hold one note.', true);
    } catch { if (id === this.request) { this.stopMic(); this.say('The microphone is blocked. Allow it in your browser’s settings for this site.'); } }
  }
  listen() {
    if (this.ctxMic?.state === 'suspended') this.ctxMic.resume(); this.ear.getFloatTimeDomainData(this.heard); const E = this.els; this.rms = loudness(this.heard); this.floor = mix(this.floor, this.rms, this.rms < this.floor ? .4 : 15e-5);
    const gate = this.floor * 2 + 6e-4, v = Math.min(1, Math.sqrt(Math.max(0, this.rms - gate) / (.1 / (this.sensitivity * 80 + .2)))); this.level = mix(this.level, v, v > this.level ? .6 : .15);
    const on = v > .02; E.meterFill.style.width = Math.min(100, this.rms / .15 * 100) + '%'; E.meterThresh.style.left = Math.min(100, gate / .15 * 100) + '%'; E.lvlVal.textContent = on ? 'hearing you' : 'quiet';
    if (on) { const hz = pitchOf(this.heard, this.ctxMic.sampleRate); if (hz > 55 && hz < 1700) this.tune(mix(this.freq, hz, .3)); } this.wasActive = on;
  }

  // ---- hands
  buildRim() {
    const E = this.els, NS = 'http://www.w3.org/2000/svg', el = (n, a, t) => { const o = document.createElementNS(NS, n); for (const k in a) o.setAttribute(k, a[k]); if (t) o.textContent = t; return o; };
    const path = r => { const [a, b] = rim(0, r), [c, d] = rim(1, r); return `M${a} ${b}A${r} ${r} 0 1 1 ${c} ${d}`; };
    E.track.setAttribute('d', path(R)); E.arc.setAttribute('d', path(R)); E.grab.setAttribute('d', path(R));
    for (let k = Math.ceil(note(LOW).midi); k <= note(HIGH).midi; k++) { const hz = hzOf(k); if (hz < LOW || hz > HIGH) continue; const u = place(hz), c = k % 12 === 0, sharp = NAMES[k % 12].length > 1, [a, b] = rim(u, R - 1.7), [x, y] = rim(u, R - (c ? 4 : sharp ? 2.3 : 2.9)); E.ticks.append(el('line', { x1: a, y1: b, x2: x, y2: y, class: c ? 'c' : '' })); if (c) { const [p, q] = rim(u, R - 6.2); E.ticks.append(el('text', { x: p, y: q }, 'C' + (k / 12 - 1))); } }
    const at = e => { const b = E.plate.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; let a = Math.atan2(y, x) * 180 / Math.PI - START; a = ((a % 360) + 360) % 360; return a > SWEEP ? (a > SWEEP + (360 - SWEEP) / 2 ? 0 : 1) : a / SWEEP; };
    let held = false; E.grab.addEventListener('pointerdown', e => { if (this.micActive) return; held = true; E.grab.setPointerCapture(e.pointerId); this.classList.add('turning'); this.tune(pitchAt(at(e))); if (!this.tonePlaying) { this.playTone(); this.lent = true; } });
    E.grab.addEventListener('pointermove', e => { if (!held) return; const u = at(e); if (Math.abs(u - place(this.freq)) > .5) return; this.tune(pitchAt(u)); });   // no jumping across the gap
    const up = () => { if (!held) return; held = false; this.classList.remove('turning'); if (this.lent) { this.lent = false; this.stopTone(); } }; E.grab.addEventListener('pointerup', up); E.grab.addEventListener('pointercancel', up);
    E.over.addEventListener('click', () => this.pluck());
  }
  buildKeys() {
    const E = this.els, lay = () => { E.keys.replaceChildren(); for (let i = 0; i <= 12; i++) { const k = 12 * (this.octave + 1) + i, n = NAMES[k % 12], b = document.createElement('button'); b.type = 'button'; b.dataset.midi = k; b.className = n.length > 1 ? 'sharp' : ''; b.setAttribute('aria-label', n + (Math.floor(k / 12) - 1)); if (n === 'C') b.textContent = n + (Math.floor(k / 12) - 1); b.addEventListener('pointerdown', e => { e.preventDefault(); this.key(k); }); b.addEventListener('click', e => { if (e.detail === 0) this.key(k); }); E.keys.append(b); } E.down.disabled = this.octave <= 3; E.up.disabled = this.octave >= 5; E.octave.textContent = `C${this.octave} to C${this.octave + 1}`; this.tune(this.freq); };
    this.els.keys.setAttribute('role', 'group'); E.down.onclick = () => { this.octave--; lay(); }; E.up.onclick = () => { this.octave++; lay(); }; lay();
    const map = 'awsedftgyhujk'; addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range') return; const i = map.indexOf(e.key.toLowerCase()); if (i >= 0) this.key(12 * (this.octave + 1) + i); });
  }
  key(k) { if (this.micActive) return; this.tune(hzOf(k)); this.pluck(); }

  // ---- drawing
  startGL() {
    const c = this.els.canvas, gl = c.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); this.gl = null;
    if (!gl) { this.flat = c.getContext('2d'); return; }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
    this.gl = gl; this.u = Object.fromEntries(['S', 'V', 'T', 'C', 'G', 'K', 'A', 'B'].map(n => [n, gl.getUniformLocation(p, n)]));
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); c.addEventListener('webglcontextrestored', () => { this.lost = false; this.startGL(); this.fit(); });
  }
  fit() { const w = this.els.canvas.clientWidth, d = Math.min(2, devicePixelRatio || 1), s = Math.max(200, Math.round(w * d)); if (!w) return; for (const c of [this.els.canvas, this.els.over]) if (c.width !== s) c.width = c.height = s; if (this.gl) this.gl.viewport(0, 0, s, s); this.size = s; }
  swing() { return this.micActive ? .45 + this.level * 1.4 : 1 + this.pulse * .35; }
  frame(t) {
    const dt = Math.min(.1, (t - this.last) / 1e3 || 0); this.last = t; if (this.micActive && this.ear) this.listen();
    const lively = this.micActive ? (.5 + this.level * 7) * (1 + this.freq / 800) : calm.matches ? 0 : this.mode === 'chladni' ? .05 + this.pulse * .3 : this.tonePlaying ? 1.5 + this.freq / 900 : .22 + this.pulse * 3;
    this.phase += dt * lively; this.pulse = Math.max(0, this.pulse - dt * 1.4); this.mixK = Math.min(1, this.mixK + dt * (calm.matches ? 99 : 4));
    if (this.seen && !document.hidden && this.size) this.draw(dt); requestAnimationFrame(t => this.frame(t));
  }
  draw(dt = 0) {
    const g = this.line; g.clearRect(0, 0, this.size, this.size);
    if (this.mode === 'dome') { this.blank(); this.drawDome(g); return; }
    if (this.gl && !this.lost) { const { gl, u } = this, v = m => [m.m, m.n, m.sources]; gl.uniform2f(u.S, this.size, this.size); gl.uniform1f(u.V, VIEWS.indexOf(this.mode)); gl.uniform1f(u.T, this.phase % (Math.PI * 200)); gl.uniform1f(u.C, (this.coherence - .2) / .8); gl.uniform1f(u.G, this.swing()); gl.uniform1f(u.K, this.mixK); gl.uniform3f(u.A, ...v(this.from)); gl.uniform3f(u.B, ...v(this.to)); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else if (this.flat) this.drawFlat();
    if (this.mode === 'chladni') this.drawSand(g, dt);
  }
  blank() { if (this.gl && !this.lost) { this.gl.clearColor(0, 0, 0, 0); this.gl.clear(this.gl.COLOR_BUFFER_BIT); } else this.flat?.clearRect(0, 0, this.size, this.size); }
  drawFlat(N = 220) {                                                                         // no WebGL: the same sums, fewer dots
    this.small ??= Object.assign(document.createElement('canvas'), { width: N, height: N }); paintPattern(this.small, this.mode, this.to, this.phase, this.coherence, this.swing()); const f = this.flat; f.clearRect(0, 0, this.size, this.size); f.drawImage(this.small, 0, 0, this.size, this.size);
  }
  scatter(g) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * .95; g.x = Math.cos(a) * r; g.y = Math.sin(a) * r; g.kick = 1; g.s = .5 + Math.random() * .9; return g; }
  drawSand(g, dt) {                                                                           // grains hop where the plate moves and rest where it doesn't
    const S = this.size, k = S / 760, go = Math.min(2, dt * 60) * this.swing(); g.fillStyle = '#ffeefa';
    for (const p of this.grains) { const u = Math.abs(height('chladni', p.x, p.y, this.to, this.phase)), hop = (Math.min(1, u) * .02 + p.kick * .012) * go; p.kick *= .93; p.x += (Math.random() - .5) * hop * 2; p.y += (Math.random() - .5) * hop * 2; if (p.x * p.x + p.y * p.y > .93) this.scatter(p); g.globalAlpha = u < .2 ? 1 : .4; const s = p.s * k * 2.3; g.fillRect((p.x + 1) / 2 * S, (p.y + 1) / 2 * S, s, s); }
    g.globalAlpha = 1;
  }
  drawDome(g) {                                                                               // a film of rings and ribs over a wet black dish
    const S = this.size, k = S / 512, { rings, ribs } = mesh(this.freq), t = this.phase, y = this.micActive ? .35 + this.level : .78 + this.pulse * .3, X = 256; g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, 7); g.clip(); g.scale(k, k);
    const bg = g.createRadialGradient(X, 250, 20, X, 256, 270); bg.addColorStop(0, '#2c1a44'); bg.addColorStop(.55, '#150d22'); bg.addColorStop(1, '#0a0612'); g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
    const fold = 5 + this.to.m, open = .62 + Math.min(1.1, y) * .5, top = 148 - open * 34, tall = 186 * open, wide = 146 + y * 26, wob = .05 + .07 * Math.min(1, y);
    const pts = []; for (let a = 0; a <= rings; a++) { const h = a / rings, r = (.2 + .8 * Math.sin(h * Math.PI * .84 + .08)) * wide, row = []; for (let b = 0; b <= ribs * 2; b++) { const q = b / (ribs * 2) * Math.PI * 2 + t * .18, w = r * (1 + wob * Math.sin(h * Math.PI) * Math.cos(fold * (q - t * .18) + Math.sin(t) * .6)); row.push([X + w * Math.cos(q), top + h * tall + w * .34 * Math.sin(q)]); } pts.push(row); }
    const base = top + tall + 26; g.save(); g.beginPath(); g.ellipse(X, base, 176, 46, 0, 0, 7); g.fillStyle = '#07040d'; g.fill(); g.strokeStyle = '#b9a6ff30'; g.stroke(); g.clip();
    for (let a = 1; a < 9; a++) { const q = (a / 9 + t * .03) % 1; g.beginPath(); g.ellipse(X, base, 176 * q, 46 * q, 0, 0, 7); g.strokeStyle = `rgba(${aura(q)},${.5 * (1 - q)})`; g.lineWidth = 1.2; g.stroke(); } g.restore();
    g.globalCompositeOperation = 'lighter'; g.lineWidth = .9; g.lineJoin = 'round';
    const cen = g.createRadialGradient(X, top + tall * .4, 4, X, top + tall * .5, 190); cen.addColorStop(0, 'rgba(255,150,215,.2)'); cen.addColorStop(1, 'rgba(110,120,255,0)'); g.fillStyle = cen; g.fillRect(0, 0, 512, 512);
    pts.forEach((row, a) => { g.strokeStyle = `rgba(${aura(a / rings)},.5)`; g.beginPath(); row.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); });
    for (let b = 0; b <= ribs * 2; b += 2) { g.strokeStyle = `rgba(${aura(.5 + .5 * Math.sin(b / ribs * Math.PI + t * .4))},.4)`; g.beginPath(); for (let a = 0; a <= rings; a++) g.lineTo(pts[a][b][0], pts[a][b][1]); g.stroke(); }
    const glow = g.createRadialGradient(X, top + 6, 1, X, top + 6, 70 * open); glow.addColorStop(0, 'rgba(255,245,252,.75)'); glow.addColorStop(1, 'rgba(255,200,235,0)'); g.fillStyle = glow; g.fillRect(0, 0, 512, 512); g.restore();
  }
  buildThumbs() { for (const c of this.querySelectorAll('canvas[data-thumb]')) { const v = c.dataset.thumb; c.width = c.height = 112; if (v === 'dome') { const keep = this.size; this.size = 112; this.drawDome(c.getContext('2d')); this.size = keep; } else paintPattern(c, v, { chladni: { m: 3, n: 5, sources: 4 }, interference: { m: 2, n: 3, sources: 6 }, radial: { m: 4, n: 5, sources: 4 }, fluid: { m: 2, n: 3, sources: 3 } }[v], .5, .9, 1); } }
  savePicture() { this.draw(); const c = document.createElement('canvas'); c.width = c.height = this.size; const g = c.getContext('2d'); g.drawImage(this.els.canvas, 0, 0); g.drawImage(this.els.over, 0, 0); c.toBlob(b => { const a = document.createElement('a'), u = URL.createObjectURL(b), n = note(this.freq); a.href = u; a.download = `cymatic-field-${this.mode}-${n.name.replace('♯', 'sharp')}${n.octave}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4e3); this.say('Picture saved.'); }); }
}
function paintPattern(c, view, q, t, coherence, gain) {
  const N = c.width, g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data; let i = 0; const sharp = mix(4, 34, coherence);
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++, i += 4) { const x = b / N * 2 - 1, y = a / N * 2 - 1, r = Math.hypot(x, y); if (r > 1) continue; const u = height(view, x, y, q, t) * gain, h = aura(view === 'fluid' ? u * .5 + .5 : .5 + .5 * (x * .55 + y * .83)), l = view === 'fluid' ? .85 : Math.exp(-u * u * sharp) * .95 + Math.abs(u) * .08; d[i] = 15 + h[0] * l; d[i + 1] = 9 + h[1] * l; d[i + 2] = 22 + h[2] * l; d[i + 3] = r > .985 ? 120 : 255; } g.putImageData(im, 0, 0);
}
customElements.get('cymatic-field') || customElements.define('cymatic-field', CymaticField);
