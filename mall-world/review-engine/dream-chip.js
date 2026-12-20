// The remembered world has a tune. An original five-step figure on thin square waves, built from the
// game's own four notes (220 / 277 / 330 / 415 Hz, two octaves up), with one voice held a semitone
// under so it never settles, and a slow bass that leans between two roots. It plays only while the
// 8-bit look is on, as loud as the look is strong, and goes through the morning's master gain so
// every silence in the story still silences it.
const FIG = [830.6, 554.4, 880, 659.3, 554.4];       // G#5 C#5 A5 E5 C#5: five steps, so it never lines up with a bar of four
const STEP = .34, UNDER = 523.3, BASS = [110, 103.8]; // C5 under the C#; A2 leaning to G#2

export function mountChip({ morning, modes, player }) {
  const S = morning.sound; let next = 0, n = 0, played = 0, timer = 0;
  const busy = () => { const b = document.getElementById('bloom'); return (b && !b.hidden) || !!document.querySelector('dialog[open]') || player.pos.x > 1000; };
  const tick = () => {
    const now = S.now, amt = document.body.classList.contains('pixel-dream') ? (modes.amount || 0) : 0;   // only while the picture really is 8-bit
    if (!now || amt < .05 || busy()) { next = 0; return; }
    if (next < now) { next = now + .05; n = 0; }
    while (next < now + .3) {
      const v = .02 * amt;
      S.musicTone("chip", FIG[n % 5], next, STEP * .9, v, 'square');
      if (n % 10 === 4) S.musicTone("chip", UNDER, next, STEP * 6, v * .6, 'square');
      if (n % 20 === 0) S.musicTone("chip", BASS[(n / 20) & 1], next, STEP * 18, v * 1.6, 'triangle');
      n++; played++; next += STEP;
    }
  };
  return { setMusicActive(on) { if (!!timer === on) return; clearInterval(timer); timer = 0; next = 0; S.stopMusic("chip"); if (on) { timer = setInterval(tick,110); tick(); } }, get played() { return played; }, get step() { return n; } };
}
