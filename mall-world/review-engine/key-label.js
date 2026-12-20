// key-label.js — keyboard letters belong on a keyboard. On touch, "Use computer · O" reads "Use computer" (release gate item 6).
const touch = typeof matchMedia === 'function' && (matchMedia('(pointer:coarse)').matches || (globalThis.navigator?.maxTouchPoints ?? 0) > 0);
export const stripKeys = text => text.replace(/ · [A-Z](?=<|$)/g, '');
export const keyLabel = text => touch ? stripKeys(text) : text;
