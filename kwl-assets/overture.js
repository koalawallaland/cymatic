// Three shots, twelve seconds. The stills double as a manual edition.
const reel = document.querySelector('#overture');
const shots = [...reel.querySelectorAll('video')];
const caption = reel.querySelector('h2');
const play = reel.querySelector('[data-next]');
const sound = reel.querySelector('[data-sound]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let remaining, deadline, timer, audio, bus, frame, audible = false, playing;
function silence() {
  if (!bus) return;
  bus.gain.setTargetAtTime(0, audio.currentTime, .025);
  const old = bus;
  setTimeout(() => old.disconnect(), 200);
  bus = null;
}
function ring() {
  silence();
  if ((!playing && !reduced.matches) || !audible || !audio || frame === 2) return;
  bus = audio.createGain();
  bus.gain.value = .055;
  bus.connect(audio.destination);
  const t = audio.currentTime;
  [110,330,220,440].forEach((hz,i) => {
    const voice = audio.createOscillator(), env = audio.createGain();
    const at = t + i*.68;
    voice.frequency.value = hz * (frame ? 1 : 2);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(1,at+.045);
    env.gain.exponentialRampToValueAtTime(.001,at+2.6);
    voice.connect(env).connect(bus);
    voice.start(at); voice.stop(at+2.7);
  });
}
function stop() {
  clearTimeout(timer);
  shots.forEach(v=>v.pause());
  silence();
}
function schedule(ms) {
  deadline = performance.now() + ms;
  timer = setTimeout(()=>cut(frame+1),ms);
}
function cut(n) {
  stop();
  frame = n;
  reel.dataset.shot = n;
  shots.forEach((v,i)=>{
    v.hidden = i!==n;
    if (i===n && playing) {
      v.currentTime = 0;
      v.play().catch(()=>{}); // Keep the photographic poster on codec failure.
    }
  });
  caption.textContent = ['I put the coffee on.', 'The mall lights up.', 'After Closing'][n];
  reel.querySelector('nav').hidden = n!==2;
  play.textContent = n===2 ? 'Replay' : playing ? 'Pause' : 'Next';
  ring();
  if (playing && n<2) schedule(n ? 7500 : 4500);
}
document.querySelector('#watch').onclick = ()=>{
  reel.showModal();
  playing = !reduced.matches;
  cut(0);
};
play.onclick = ()=>{
  if (frame===2) { playing=!reduced.matches; cut(0); }
  else if (playing) {
    remaining = Math.max(0, deadline-performance.now());
    playing=false; stop(); play.textContent='Resume';
  } else if (play.textContent==='Resume') {
    playing=true; play.textContent='Pause';
    shots[frame].play().catch(()=>{});
    ring(); schedule(remaining);
  }
  else cut(frame+1);
};
sound.onclick = ()=>{
  audio ||= new AudioContext();
  audio.resume().catch(()=>{});
  audible=!audible;
  sound.setAttribute('aria-pressed',String(audible));
  sound.textContent=audible?'Sound on':'Sound off';
  ring();
};
if (!window.AudioContext) sound.hidden=true;
reel.onclose = () => {
  stop();
  audible=false;
  sound.textContent='Sound off';
  sound.setAttribute('aria-pressed','false');
};
reel.querySelector('[data-close]').onclick=()=>reel.close();
reel.querySelector('[data-skip]').onclick=()=>cut(2);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && reel.open) reel.close();
});
