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

export function createHaruTalk({ voice, onState, onText, onDraws }) {
  let ws = null, mic = null, node = null, src = null;
  const state = (s, extra) => onState?.(s, extra);
  function cleanup() {
    try { node?.disconnect(); src?.disconnect(); } catch {}
    mic?.getTracks().forEach(t => t.stop()); mic = node = src = null;
    voice.stop();
  }
  async function start(url) {
    if (ws) return;
    state('connecting');
    const ctx = voice.context; await ctx.resume();
    mic = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    if (ctx.sampleRate !== 48000) console.warn('AudioContext is', ctx.sampleRate, 'Hz; KT expects 48 kHz');
    if (!ctx._ktMic) { await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }))); ctx._ktMic = true; }
    src = ctx.createMediaStreamSource(mic); node = new AudioWorkletNode(ctx, 'kt-mic');
    const sink = ctx.createGain(); sink.gain.value = 0; src.connect(node).connect(sink).connect(ctx.destination);
    ws = new WebSocket(url); ws.binaryType = 'arraybuffer';
    let live = false;
    ws.onopen = () => ws.send(JSON.stringify({ type: 'start', consent: true }));
    node.port.onmessage = e => { if (live && ws?.readyState === 1) ws.send(e.data); };
    ws.onmessage = e => {
      if (typeof e.data !== 'string') {
        const i = new Int16Array(e.data), f = new Float32Array(i.length);
        for (let k = 0; k < i.length; k++) f[k] = i[k] / 32768;
        voice.pushPCM(f, 48000); return;
      }
      const m = JSON.parse(e.data);
      if (m.type === 'ready') { live = true; state('live', m); }
      else if (m.type === 'text') onText?.(m.text);
      else if (m.type === 'draws') onDraws?.(m);
      else if (m.type === 'busy') state('busy');
      else if (m.type === 'error') state('error', m);
      else if (m.type === 'end') state('ended', m);
    };
    ws.onclose = () => { ws = null; cleanup(); state('closed'); };
    ws.onerror = () => state('error', { message: "Couldn't reach KT right now." });
  }
  function stop() { try { ws?.close(); } catch {} ws = null; cleanup(); }
  return { start, stop, get active() { return !!ws; } };
}
