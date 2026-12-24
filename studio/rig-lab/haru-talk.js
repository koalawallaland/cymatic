// "Talk to KT": streams the visitor's microphone to KT's Haru bridge and plays KT's voice back.
// The bridge runs on KT's Mac (see haru-bridge/bridge.py); its public address lives in
// haru-endpoint.json, or ?haru=wss://… for testing. Audio is 48 kHz mono int16 both ways.
const WORKLET = `class Mic extends AudioWorkletProcessor{constructor(){super();this.b=new Int16Array(1920);this.n=0}
process(i){const c=i[0]&&i[0][0];if(c){for(let k=0;k<c.length;k++){const v=Math.max(-1,Math.min(1,c[k]));this.b[this.n++]=v*32767;
if(this.n===this.b.length){this.port.postMessage(this.b.buffer.slice(0));this.n=0}}}return true}}registerProcessor('kt-mic',Mic)`;

export async function haruEndpoint() {
  const q = new URLSearchParams(location.search).get('haru');
  if (q && /^wss?:\/\//.test(q)) return q;
  try {
    const r = await fetch(new URL('./haru-endpoint.json?v=' + Date.now(), import.meta.url), { cache: 'no-store' });
    const j = await r.json(); return j.url || '';
  } catch { return ''; }
}

// Is KT's Mac awake with the bridge running? (HTTP /health on the same host)
export async function haruOnline(url) {
  if (!url) return false;
  try {
    const h = url.replace(/^ws/, 'http').replace(/\/talk.*$/, '/health');
    const r = await fetch(h, { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    return r.ok;
  } catch { return false; }
}

// Who she's with and how many are waiting: {talking, testing, waiting, wait}. null when the bridge is older or away.
export async function haruLine(url) {
  try {
    const r = await fetch(url.replace(/^ws/, 'http').replace(/\/talk.*$/, '/line'), { cache: 'no-store', signal: AbortSignal.timeout(4000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

// "up to 4 minutes", from the longest wait in seconds
export const waitWords = s => s < 50 ? 'under a minute' : `up to ${Math.ceil(s / 60)} minute${s > 60 ? 's' : ''}`;

export function createHaruTalk({ voice, onState, onText, onDraws, onHold }) {
  let ws = null, mic = null, node = null, src = null, quiet = 0;
  const state = (s, extra) => onState?.(s, extra);
  let held=false,quietSeconds=0;
  function hold(value){
    held=value; quietSeconds=0;
    if(held)voice.stop();
    onHold?.(held)
  }
  function cleanup() {
    hold(false);
    clearInterval(quiet); quiet = 0;
    try { node?.disconnect(); src?.disconnect(); } catch {}
    mic?.getTracks().forEach(t => t.stop()); mic = node = src = null;
    voice.stop();
  }
  // library: Library mode. No microphone; the page streams silence and the visitor types instead.
  // play: the Mall World scene she is about to play, so Haru gets her play card (bridge 2026-12-18 or later; older ones ignore it).
  async function start(url, { library = false, play = '' } = {}) {
    if (ws) return;
    state('connecting');
    const ctx = voice.context; await ctx.resume();
    if (ctx.sampleRate !== 48000) console.warn('AudioContext is', ctx.sampleRate, 'Hz; KT expects 48 kHz');
    if (!library) {
      mic = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!ctx._ktMic) { await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }))); ctx._ktMic = true; }
      src = ctx.createMediaStreamSource(mic); node = new AudioWorkletNode(ctx, 'kt-mic');
      const sink = ctx.createGain(); sink.gain.value = 0; src.connect(node).connect(sink).connect(ctx.destination);
    }
    ws = new WebSocket(url); ws.binaryType = 'arraybuffer';
    let live = false, waiting = false;
    ws.onopen = () => ws.send(JSON.stringify({ type: 'start', consent: true, ...(play ? { mode: 'play', scene: play } : { queue: true }) }));
    if (node) node.port.onmessage = e => { if (live && ws?.readyState === 1) ws.send(e.data); };
    else {
      // Haru keeps time by the visitor's audio, so keep sending quiet 40 ms chunks in real time.
      const zero = new Int16Array(1920).buffer; let t0 = 0, sent = 0;
      quiet = setInterval(() => {
        if (!live || ws?.readyState !== 1) return;
        if (!t0) t0 = performance.now();
        const due = Math.floor((performance.now() - t0) / 40);
        for (let k = Math.max(sent, due - 10); k < due; k++) ws.send(zero);  // catch up, but never in a big burst
        sent = due;
      }, 20);
    }
    const socket=ws;
    ws.onmessage = e => {
      if(ws!==socket)return;
      if (typeof e.data !== 'string') {
        const i = new Int16Array(e.data), f = new Float32Array(i.length);
        for (let k = 0; k < i.length; k++) f[k] = i[k] / 32768;
        if(held&&!play){
          let power=0;for(const sample of f)power+=sample*sample;
          quietSeconds=power<.0001*f.length?quietSeconds+f.length/48000:0;
          if(quietSeconds>=.85)hold(false);
          return
        }
        voice.pushPCM(f, 48000); return;
      }
      const m = JSON.parse(e.data);
      if (m.type === 'queue') { waiting = true; state('queue', m); }
      else if (m.type === 'ready') { live = true; waiting = false; state('live', m); }
      else if (m.type === 'text' && !held) onText?.(m.text);
      else if (m.type === 'draws') onDraws?.(m);
      else if (m.type === 'busy') { waiting = false; state('busy'); }
      else if (m.type === 'error') { waiting = false; state('error', m); }
      else if (m.type === 'end') { waiting = false; state('ended', m); }
    };
    ws.onclose = () => { if(ws!==socket)return;ws = null; cleanup(); state('closed', { waiting }); };
    ws.onerror = () => state('error', { message: "Couldn't reach KT right now." });
  }
  function say(text) {
    const t = String(text || '').trim().slice(0, 280);
    if (!t || ws?.readyState !== 1) return false;
    hold(false);voice.stop();
    ws.send(JSON.stringify({ type: 'say', text: t })); return true;
  }
  function stop() { try { ws?.close(); } catch {} ws = null; cleanup(); }
  return { start, stop, say, interrupt:()=>hold(!held), get active() { return !!ws; } };
}
