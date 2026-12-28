// flight222-gate.js: when may you board Flight 222? (KT, 27 Dec 2026: the scout's flight from the top of the mountain opens it.)
// Landing that flight opens it, however many lights you caught and even if you skipped it, so nobody gets stuck.
// Anyone who flew it before this existed (mw-coast-flown) is let through too. No page and no three.js in here, so a test can run it.
export const KEY = 'mw-flight222', FLOWN = 'mw-coast-flown', HOME = 'mw-reunited', PAGE = 'flight222.html', ROAD = 'coast-drive.html';
const store = () => { try { return globalThis.localStorage; } catch { return undefined; } };
const read = (k, s) => { try { return s?.getItem(k) ?? null; } catch { return null; } }, write = (k, s) => { try { s?.setItem(k, '1'); return !!s; } catch { return false; } };
export const isOpen = (s = store()) => read(KEY, s) === '1' || read(FLOWN, s) !== null;
export const unlock = (s = store()) => write(KEY, s);
export const reunited = (s = store()) => read(HOME, s) === '1';
export const reunite = (s = store()) => write(HOME, s);
