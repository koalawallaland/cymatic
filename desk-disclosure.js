/* The disclosure pop-up on the right monitor (KT, 2026-12-23): Demand Disclosure's videos, one after another, forever.
   TikTok's own embed player shows each video, so views and credit stay with him.
   To add a new video, put its TikTok id at the top of VIDEOS. */
(() => {
  // Newest first. The window opens on START, the reel KT sent.
  const VIDEOS = [
    '7722694579899632927', '7722621378947534110', '7722279926329560351', '7721919117921389855', '7721526897573776671',
    '7721147271374441759', '7720798089363197214', '7720427064150543647', '7720395880125304095', '7719686299485048095',
    '7719314226531011871', '7718943905722502413', '7718545353968078110', '7718201269982203167', '7717829880494165279',
    '7717459243074456863', '7717086452101762334', '7716708346115460382', '7716625183380868383', '7715940748239097118',
    '7715602683981270303', '7715231985450372382', '7714863325472984334', '7714456834714701070', '7714089749689994527',
    '7713745295489764622'
  ];
  const START = '7722279926329560351';
  const ORIGIN = 'https://www.tiktok.com';
  const FRAME_WIDTH = 325;

  const pop = document.querySelector('[data-disclosure]');
  if (!pop) return;
  const screen = pop.querySelector('.disclosure-screen');
  const open = pop.querySelector('[data-disclosure-open]');
  const close = pop.querySelector('[data-disclosure-close]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let at = Math.max(0, VIDEOS.indexOf(START));
  let frame = null, ready = false, big = false, shut = false, stale = false, inView = false, recordPlaying = false, failures = 0, watchdog = 0;

  const send = type => {
    if (frame && ready) frame.contentWindow.postMessage({type, 'x-tiktok-player': true}, ORIGIN);
  };
  const wanted = () => !shut && !document.hidden && inView && (big || !reduced.matches);
  const url = id => `${ORIGIN}/player/v1/${id}?autoplay=${wanted() ? 1 : 0}&rel=0&music_info=0&description=0`;

  function sync() {
    if (!frame || stale) { if (wanted()) load(); return; }
    send(big ? 'unMute' : 'mute');
    send(wanted() ? 'play' : 'pause');
  }
  function load() {
    ready = stale = false;
    if (!frame) {
      frame = document.createElement('iframe');
      frame.title = 'Demand Disclosure on TikTok, playing one video after another';
      frame.allow = 'autoplay; encrypted-media; fullscreen';
      frame.tabIndex = -1;
      frame.src = url(VIDEOS[at]);
      screen.append(frame);
      fit();
    } else {
      frame.contentWindow.location.replace(url(VIDEOS[at])); // keeps the Back button clean
    }
    clearTimeout(watchdog);
    watchdog = setTimeout(failed, 20000);
  }
  function next() {
    at = (at + 1) % VIDEOS.length;
    if (wanted()) load(); else stale = true; // loads when the window is next on show
  }
  function failed() {
    clearTimeout(watchdog);
    // A blocked or offline player leaves the plain link showing instead of retrying forever.
    if (++failures >= 4) { frame.remove(); frame = null; shut = true; pop.classList.add('is-offline'); return; }
    next();
  }
  function fit() {
    if (frame) frame.style.transform = `scale(${screen.clientWidth / FRAME_WIDTH})`;
  }

  addEventListener('message', e => {
    if (e.origin !== ORIGIN || !frame || e.source !== frame.contentWindow) return;
    let d = e.data;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return; } }
    if (!d || !d['x-tiktok-player']) return;
    if (d.type === 'onPlayerReady') { clearTimeout(watchdog); ready = true; sync(); }
    else if (d.type === 'onStateChange' && d.value === 1) failures = 0;
    else if (d.type === 'onStateChange' && d.value === 0 && ready) { ready = false; next(); }
    else if (d.type === 'onPlayerError') {
      if (d.value && d.value.errorCode === 3002) { send('mute'); send('play'); }
      else failed();
    }
  });

  const record = () => document.querySelector('.lofi-monitor');
  function setBig(on) {
    big = on;
    pop.classList.toggle('is-big', on);
    open.hidden = on;
    if (frame) frame.tabIndex = on ? 0 : -1;
    close.setAttribute('aria-label', on ? 'Shrink the disclosure window' : 'Close the disclosure window');
    if (on && recordPlaying) record()?.click(); // one sound at a time
    fit();
    sync();
    (on ? close : open).focus({preventScroll: true});
    if (on) pop.scrollIntoView({block: 'center', behavior: reduced.matches ? 'auto' : 'smooth'});
  }
  function setShut(on) {
    shut = on;
    pop.classList.toggle('is-shut', on);
    close.textContent = on ? '▴' : '×';
    close.setAttribute('aria-label', on ? 'Open the disclosure window' : 'Close the disclosure window');
    sync();
  }
  open.addEventListener('click', () => setBig(true));
  close.addEventListener('click', () => {
    if (pop.classList.contains('is-offline')) { pop.hidden = true; return; }
    if (big) setBig(false); else setShut(!shut);
  });
  // The desk starts the record player on a visitor's first click or key anywhere; this window's own controls shouldn't.
  pop.addEventListener('click', e => e.stopPropagation());
  pop.addEventListener('keydown', e => {
    if (e.key === 'Escape' && big) setBig(false);
    e.stopPropagation();
  });
  addEventListener('kwl-record-state', e => {
    // Only a record that starts now shrinks the window; one still winding down after setBig paused it doesn't.
    const was = recordPlaying;
    recordPlaying = !!e.detail.playing;
    if (recordPlaying && !was && big) setBig(false);
  });

  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  new ResizeObserver(fit).observe(screen);
  new IntersectionObserver(entries => { inView = entries[entries.length - 1].isIntersecting; sync(); }).observe(pop);
})();
