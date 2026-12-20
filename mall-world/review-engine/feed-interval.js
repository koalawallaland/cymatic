// The Interval — fictional W4TCHERS telemetry outage, not a live Schumann measurement.
export const INTERVAL_SECONDS = 18;
export const INTERVAL_COPY = {
  start: 'The red lights go out. The Feed is missing a piece. You can still move.',
  end: 'The red lights return. The world never stopped.'
};

// The event is local to this play session. Time advances only during active gameplay;
// it cannot be consumed by a pause, a hidden tab or an alert. No player stat is modified.
export function createFeedInterval() {
  let state = 'waiting', remaining = 0;
  return {
    get state() { return state; },
    get remaining() { return remaining; },
    get offline() { return state === 'offline'; },
    update({ dt, active, limbo, nearLiveCamera, preview = false }) {
      if (!active || !limbo || preview) return null;
      if (state === 'waiting' && nearLiveCamera) {
        state = 'offline'; remaining = INTERVAL_SECONDS; return 'start';
      }
      if (state === 'offline') {
        remaining = Math.max(0, remaining - Math.max(0, Number.isFinite(dt) ? dt : 0));
        if (remaining === 0) { state = 'restored'; return 'end'; }
      }
      return null;
    }
  };
}

// Coordinates are world-space, camera range is the existing 14m tracking radius.
// Do not trigger indoors, in the separate lobby, or in a remote room.
export function onCameraBlock({ x, z }) {
  return x >= 849 && x <= 893 && z >= 5.5 && z <= 19.7;
}
