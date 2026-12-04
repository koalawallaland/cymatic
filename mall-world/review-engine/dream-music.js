// Exactly one soundtrack owns playback. Diegetic effects (bells, footsteps, earthquake) are not music.
export function chooseMusic({active,visible,dialog,radioPanel,phase,blast,playlist,radio,depth,pixel,refuge=false}) {
  if (!visible) return null;
  if (refuge) return !dialog&&active?'sanctuary':null;
  if (dialog || !active) return radioPanel && radio && phase === 'limbo' && !depth ? 'radio' : null;
  if (phase === 'event' && blast) return null;
  if (phase === 'limbo' && depth) return depth === 'cab' ? null : 'depth';
  if (phase === 'limbo' && radio) return 'radio';
  if (playlist && phase !== 'limbo') return 'playlist';
  return pixel ? 'chip' : null;
}
export function musicDirector(sources) {
  let current = null;
  return { get current(){return current;}, update(next) {
    if (current === next) return;
    if (current) sources[current](false);
    current = next;
    if (current) sources[current](true);
  }, silence(){this.update(null);} };
}
