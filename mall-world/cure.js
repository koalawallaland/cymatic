// cure.js: the cure, in lines found around Mall World (KT, 25 Dec 2026: "pieces more of the cure together and talks about the mill").
// The cure is to remember: KT, 26 Dec 2026, thinks she heard that in someone's GATE video (not found yet; credit her when it is). It isn't a medicine. Each level that holds a line adds it here, so they add up wherever you go first.
// STORY. The five lines are Claude's placeholders for KT and Astra [ph].
export const KEY = 'mw-cure';
export const LINES = [
  { id: 'tone', en: 'Listen for the tone in between.', zh: '仔細聽中間的那個音。' },
  { id: 'drawing', en: 'Draw it before it fades.', zh: '趁還記得，把它畫下來。' },
  { id: 'mill', en: 'Follow the water.', zh: '跟著水走。' },
  { id: 'hum', en: 'Find the others.', zh: '找到其他人。' },
  { id: 'creek', en: 'Remember it together.', zh: '一起把它想起來。' },   // at the Old Mill
];
export const found = store => { try { const v = JSON.parse(store?.getItem?.(KEY) || '[]'); return Array.isArray(v) ? LINES.map(l => l.id).filter(i => v.includes(i)) : []; } catch { return []; } };
export function add(store, id) { const had = found(store); if (!LINES.some(l => l.id === id) || had.includes(id)) return false; try { store?.setItem?.(KEY, JSON.stringify([...had, id])); } catch {} return true; }
export const list = (store, zh, fresh) => { const have = found(store); return LINES.map(l => `<li class="${have.includes(l.id) ? 'on' : ''}${l.id === fresh ? ' new' : ''}">${have.includes(l.id) ? l[zh ? 'zh' : 'en'] : `<span role="img" aria-label="${zh ? '還沒找到' : 'not found yet'}"></span>`}</li>`).join(''); };
