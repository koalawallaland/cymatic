// Keeps KT smooth without making her blurry for nothing. When frames come slowly, she is drawn a little
// softer as a test. If that speeds things up, the phone was struggling and she stays softer. If it doesn't,
// the browser is holding the page back (an iPhone in Low Power Mode draws about 30 a second whatever is on
// screen), so she goes back to sharp. Only really slow pages (24 a second or less) get half the drawings.
export const SMOOTH = 42, SLOW = 24;
export function createPace() {
  let sharp = 1, half = false, capped = false, test = null;
  return {
    get sharp() { return sharp; }, get half() { return half; },
    // fps: the last few seconds. Returns true when her sharpness changed.
    read(fps) {
      if (test) {
        const { was, fps: before } = test; test = null;
        if (before > SLOW && fps < before * 1.2) { sharp = was; capped = true; return true; }
      }
      if (fps > (capped ? SLOW : SMOOTH)) return false;
      if (sharp > .55) { test = { was: sharp, fps }; sharp = sharp > .8 ? .75 : .5; return true; }
      if (fps <= SLOW) half = true;
      return false;
    }
  };
}
