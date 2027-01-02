const $ = id => document.getElementById(id), hero = $('hero'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NOTES = {
  whole: '', tip: 'A gold line ends in a contact pad on the fingertip. Inside, a jointed metal finger bends with the resin.',
  threads: 'Threads branch, then meet and fuse again. Real mycelium builds its network the same way.',
  moss: 'Moss gathers at the cuff. Switch on the UV lamp to see its chlorophyll turn red.',
};
const press = (b, on) => b.setAttribute('aria-pressed', on);
try {
  const { mount } = await import('./hand.js?v=1');
  const hand = window.hand = await mount($('stage'), { still });
  hero.classList.add('ready'); $('panel').hidden = false; if (still) press($('motion'), false);
  const views = [...document.querySelectorAll('[data-view]')];
  for (const b of views) b.onclick = () => { for (const o of views) press(o, o === b); hand.view(b.dataset.view); $('detail').textContent = NOTES[b.dataset.view]; hero.classList.toggle('close', b.dataset.view !== 'whole'); };
  $('curl').oninput = e => { const v = +e.target.value; hand.set('curl', v / 100); e.target.setAttribute('aria-valuetext', v < 15 ? 'Open' : v < 45 ? 'Mostly open' : v < 80 ? 'Half closed' : 'Gathered'); };
  for (const k of ['uv', 'clear']) $(k).onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; press(e.currentTarget, on); hand.set(k, +on); };
  $('motion').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; press(e.currentTarget, on); hand.motion(on); };
} catch (err) { window.handFailed = true; console.warn('The 3D hand could not start, so the still picture stays.', err); $('stage').hidden = true; $('stage').style.display = 'none'; }

// Independent flat simulation survives a failed 3D renderer. No cameras or sensors.
const shadow=$('shadowShape'), shadowStatus=$('shadowStatus');
let shadowAnimation;
$('leaveShadow').onclick=()=>{
  shadowAnimation?.cancel(); shadow.setAttribute('opacity','1');
  if(still){shadowStatus.textContent='Shadow shown. Reduced motion is active; Reset clears it.';return;}
  shadowStatus.textContent='Simulated trace fading over 8 seconds.';
  shadowAnimation=shadow.animate([{opacity:1},{opacity:0}],{duration:8000,easing:'ease-out',fill:'forwards'});
  shadowAnimation.onfinish=()=>{shadow.setAttribute('opacity','0');shadowStatus.textContent='Trace faded. This is an illustrative model.';};
};
$('clearShadow').onclick=()=>{shadowAnimation?.cancel();shadow.setAttribute('opacity','0');shadowStatus.textContent='Simulated photochromic window · illustrative 8-second fade';};
